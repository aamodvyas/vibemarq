"use strict";

const express = require("express");
const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 4173;
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, "vibemarq.db");

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL CHECK (kind IN ('app', 'sponsor', 'waitlist')),
    email TEXT NOT NULL,
    dedupe_key TEXT NOT NULL,
    payload TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (kind, dedupe_key)
  );
  CREATE INDEX IF NOT EXISTS idx_submissions_kind_created
    ON submissions (kind, created_at);
`);

const insertSubmission = db.prepare(`
  INSERT INTO submissions (kind, email, dedupe_key, payload)
  VALUES (@kind, @email, @dedupe_key, @payload)
`);

const findSubmission = db.prepare(`
  SELECT id, kind, email, created_at
  FROM submissions
  WHERE kind = ? AND dedupe_key = ?
`);

const countByKind = db.prepare(`
  SELECT kind, COUNT(*) AS n FROM submissions GROUP BY kind
`);

const CATEGORIES = new Set([
  "Productivity",
  "Micro-SaaS",
  "Creator Tools",
  "Study & AI",
  "Games",
]);
const PRICING_MODELS = new Set(["free", "small_fee", "buy_outright"]);
const BUILD_TOOLS = new Set([
  "Lovable",
  "Cursor",
  "Bolt",
  "v0",
  "Replit",
  "Other",
]);
const PLACEMENTS = new Set([
  "Homepage featured",
  "Category feed",
  "Launch campaign",
  "Not sure yet",
]);
const BUDGETS = new Set([
  "Under $250",
  "$250–$1,000",
  "$1,000–$5,000",
  "$5,000+",
  "Exploring",
]);
const INTERESTS = new Set([
  "Discover apps",
  "Publish my app",
  "Sponsor / advertise",
  "Buy templates",
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const hits = new Map();

function clientIp(req) {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function rateLimit(req, res, next) {
  const ip = clientIp(req);
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const rec = hits.get(ip) || { count: 0, start: now };
  if (now - rec.start > windowMs) {
    rec.count = 0;
    rec.start = now;
  }
  rec.count += 1;
  hits.set(ip, rec);
  if (rec.count > 20) {
    return res.status(429).json({
      ok: false,
      error: "Too many submissions from this network. Try again in a few minutes.",
    });
  }
  next();
}

function cleanText(value, max) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function cleanEmail(value) {
  return cleanText(value, 160).toLowerCase();
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function parsePrice(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return NaN;
  return Math.round(n * 100) / 100;
}

function validateApp(body) {
  const errors = {};
  const appName = cleanText(body.appName, 80);
  const liveUrl = cleanText(body.liveUrl, 300);
  const category = cleanText(body.category, 40);
  const pricingModel = cleanText(body.pricingModel, 20);
  const buildTool = cleanText(body.buildTool, 20);
  const email = cleanEmail(body.email);
  const price = parsePrice(body.price);

  if (appName.length < 2) errors.appName = "Enter the app name.";
  if (!isHttpUrl(liveUrl)) errors.liveUrl = "Enter a live URL starting with http:// or https://.";
  if (!CATEGORIES.has(category)) errors.category = "Choose a category.";
  if (!PRICING_MODELS.has(pricingModel)) errors.pricingModel = "Choose a pricing model.";
  if (!BUILD_TOOLS.has(buildTool)) errors.buildTool = "Choose the tool you built with.";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email.";

  if (pricingModel === "free") {
    // Price is ignored for free apps.
  } else if (pricingModel === "small_fee") {
    if (!Number.isFinite(price) || price < 1 || price > 9) {
      errors.price = "Small-fee apps should be priced between $1 and $9.";
    }
  } else if (pricingModel === "buy_outright") {
    if (!Number.isFinite(price) || price < 1 || price > 9999) {
      errors.price = "Enter a one-time price between $1 and $9,999.";
    }
  }

  return {
    errors,
    payload: {
      appName,
      liveUrl,
      category,
      pricingModel,
      price: pricingModel === "free" ? 0 : price,
      buildTool,
      email,
    },
    email,
    dedupeKey: liveUrl.replace(/\/+$/, "").toLowerCase(),
  };
}

function validateSponsor(body) {
  const errors = {};
  const brandName = cleanText(body.brandName, 80);
  const placement = cleanText(body.placement, 40);
  const budget = cleanText(body.budget, 40);
  const email = cleanEmail(body.email);
  const notes = cleanText(body.notes, 500);

  if (brandName.length < 2) errors.brandName = "Enter the brand or app name.";
  if (!PLACEMENTS.has(placement)) errors.placement = "Choose a placement.";
  if (!BUDGETS.has(budget)) errors.budget = "Choose a budget range.";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email.";

  return {
    errors,
    payload: { brandName, placement, budget, email, notes },
    email,
    dedupeKey: `${email}::${brandName.toLowerCase()}`,
  };
}

function validateWaitlist(body) {
  const errors = {};
  const email = cleanEmail(body.email);
  const rawInterests = Array.isArray(body.interests) ? body.interests : [];
  const interests = [...new Set(rawInterests.map((item) => cleanText(item, 40)))].filter(
    (item) => INTERESTS.has(item)
  );

  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email.";
  if (interests.length === 0) errors.interests = "Pick at least one interest.";

  return {
    errors,
    payload: { email, interests },
    email,
    dedupeKey: email,
  };
}

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(ROOT, "public"), { extensions: ["html"] }));

app.get("/api/health", (_req, res) => {
  const counts = Object.fromEntries(
    countByKind.all().map((row) => [row.kind, row.n])
  );
  res.json({
    ok: true,
    storage: "sqlite",
    submissions: {
      app: counts.app || 0,
      sponsor: counts.sponsor || 0,
      waitlist: counts.waitlist || 0,
    },
  });
});

app.post("/api/submit", rateLimit, (req, res) => {
  const kind = cleanText(req.body && req.body.kind, 20);
  let parsed;

  if (kind === "app") parsed = validateApp(req.body || {});
  else if (kind === "sponsor") parsed = validateSponsor(req.body || {});
  else if (kind === "waitlist") parsed = validateWaitlist(req.body || {});
  else {
    return res.status(400).json({ ok: false, error: "Unknown form type." });
  }

  if (Object.keys(parsed.errors).length) {
    return res.status(400).json({
      ok: false,
      error: "Please fix the highlighted fields.",
      fields: parsed.errors,
    });
  }

  const existing = findSubmission.get(kind, parsed.dedupeKey);
  if (existing) {
    const duplicateMessage =
      kind === "waitlist"
        ? "This email is already on the early-access list."
        : kind === "app"
          ? "This live URL is already submitted."
          : "This brand and email are already on file for sponsorship.";
    return res.status(409).json({
      ok: false,
      duplicate: true,
      error: duplicateMessage,
    });
  }

  try {
    const result = insertSubmission.run({
      kind,
      email: parsed.email,
      dedupe_key: parsed.dedupeKey,
      payload: JSON.stringify(parsed.payload),
    });
    return res.status(201).json({
      ok: true,
      id: result.lastInsertRowid,
      kind,
      message:
        kind === "app"
          ? "App submitted. We will review the listing and follow up by email."
          : kind === "sponsor"
            ? "Sponsor request received. We will reply with placement options."
            : "You are on the early-access list.",
    });
  } catch (err) {
    if (String(err && err.message).includes("UNIQUE")) {
      return res.status(409).json({
        ok: false,
        duplicate: true,
        error: "This submission is already on file.",
      });
    }
    console.error("submit_failed", err && err.message);
    return res.status(500).json({
      ok: false,
      error: "Could not save this submission. Try again.",
    });
  }
});

app.use((err, _req, res, _next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ ok: false, error: "Send valid JSON." });
  }
  console.error("unhandled", err && err.message);
  res.status(500).json({ ok: false, error: "Unexpected server error." });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`VibeMarq listening on http://127.0.0.1:${PORT}`);
  console.log(`SQLite database: ${DB_PATH}`);
});
