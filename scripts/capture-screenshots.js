"use strict";

const { chromium } = require("playwright-core");
const fs = require("fs");
const path = require("path");

const BASE = process.env.BASE_URL || "http://127.0.0.1:4173";
const OUT = "/opt/cursor/artifacts";

async function shot(page, name) {
  const file = path.join(OUT, name);
  await page.screenshot({ path: file, fullPage: false });
  console.log("saved", file);
}

async function openSection(page, selector, offset = 84) {
  await page.evaluate(
    ({ sel, offset }) => {
      document.documentElement.style.scrollBehavior = "auto";
      const el = document.querySelector(sel);
      const top = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo(0, Math.max(0, top));
    },
    { sel: selector, offset }
  );
  await page.waitForTimeout(200);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox", "--disable-gpu"],
  });

  // OG card
  const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await og.goto(`${BASE}/og-card.html`, { waitUntil: "networkidle" });
  await og.screenshot({ path: path.join("/workspace/public/assets", "og.png") });
  await og.close();

  const desktop = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  await desktop.goto(BASE, { waitUntil: "networkidle" });
  await desktop.waitForSelector("#hero-title");
  await shot(desktop, "vibemarq_desktop_1440_hero.png");

  await openSection(desktop, "#browse", 72);
  await shot(desktop, "vibemarq_desktop_1440_browse.png");

  await desktop.locator('[data-id="invoice-pilot"]').click();
  await desktop.waitForSelector("#modal-title");
  await shot(desktop, "vibemarq_desktop_1440_modal.png");
  await desktop.locator(".modal-close").click();

  await desktop.locator('[data-pricing="small_fee"]').click();
  await desktop.locator("#search").fill("invoice");
  const filtered = await desktop.locator(".app-card").count();
  if (filtered !== 1) throw new Error(`Expected 1 filtered card, got ${filtered}`);
  await desktop.locator("#search").fill("");
  await desktop.locator('[data-pricing="all"]').click();
  await desktop.locator('[data-category="All"]').click();

  await openSection(desktop, "#calculator", 88);
  await desktop.locator("#calc-users").fill("80");
  await desktop.locator("#calc-users").dispatchEvent("input");
  const payout = await desktop.locator("#calc-payout").textContent();
  if (!payout.includes("340")) throw new Error(`Unexpected payout ${payout}`);
  await shot(desktop, "vibemarq_desktop_1440_calculator.png");

  await openSection(desktop, "#submit");
  await shot(desktop, "vibemarq_desktop_1440_form.png");

  await desktop.locator("#tab-waitlist").click();
  await desktop.locator('#form-waitlist input[name="email"]').fill(`preview-${Date.now()}@example.com`);
  await desktop.locator('#form-waitlist input[value="Discover apps"]').check();
  await desktop.locator('#form-waitlist button[type="submit"]').click();
  await desktop.waitForFunction(() =>
    document.getElementById("status-waitlist").textContent.includes("early-access")
  );
  await openSection(desktop, "#submit");
  await shot(desktop, "vibemarq_desktop_1440_form_success.png");
  await desktop.close();

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  await mobile.goto(BASE, { waitUntil: "networkidle" });
  await mobile.waitForSelector("#hero-title");
  await shot(mobile, "vibemarq_mobile_390_hero.png");

  await openSection(mobile, "#browse", 72);
  await shot(mobile, "vibemarq_mobile_390_browse.png");

  await mobile.locator('[data-id="ad-slot"]').click();
  await mobile.waitForSelector("#modal-title");
  await shot(mobile, "vibemarq_mobile_390_modal.png");
  await mobile.locator(".modal-close").click({ force: true });

  await openSection(mobile, "#calculator", 80);
  await shot(mobile, "vibemarq_mobile_390_calculator.png");

  await openSection(mobile, "#submit");
  await shot(mobile, "vibemarq_mobile_390_form.png");
  await mobile.close();

  await browser.close();
  console.log("capture complete");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
