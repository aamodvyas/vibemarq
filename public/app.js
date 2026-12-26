const TAKE_RATE = 0.15;

const CATEGORIES = ["All", "Productivity", "Micro-SaaS", "Creator Tools", "Study & AI", "Games"];
const PRICING = [
  { id: "all", label: "All prices" },
  { id: "free", label: "Free" },
  { id: "small_fee", label: "Small Fee" },
  { id: "buy_outright", label: "Buy Outright" },
];

const LISTINGS = [
  {
    id: "ad-slot",
    promoted: true,
    name: "Featured Ad Slot",
    mark: "AD",
    category: "Micro-SaaS",
    pricing: "promoted",
    priceLabel: "Promoted",
    tool: "Sponsor",
    tagline: "Example of a paid homepage or category placement. Always labeled Promoted.",
    stack: ["Labeled ad", "Homepage", "Category feed"],
    preview: "A sponsor card sits above organic example listings, with a Promoted badge and a short pitch.",
    split: "Ad slots are paid placements. They are separate from the 15% sales commission.",
  },
  {
    id: "lumen-notes",
    name: "Lumen Notes",
    mark: "LN",
    category: "Productivity",
    pricing: "free",
    priceLabel: "Free",
    tool: "Lovable",
    tagline: "A quiet notes board for people who built the app in a weekend.",
    stack: ["Lovable", "Supabase", "Vercel"],
    preview: "Example preview: inbox, tags, and a share link. Not a live product.",
    split: "Free listing. Discovery only. No usage fee in this example.",
  },
  {
    id: "invoice-pilot",
    name: "Invoice Pilot",
    mark: "IP",
    category: "Micro-SaaS",
    pricing: "small_fee",
    priceLabel: "$6/mo",
    tool: "Cursor",
    tagline: "Tiny invoicing for solo operators who need a paid seat, not a suite.",
    stack: ["Cursor", "Stripe", "Postgres"],
    preview: "Example preview: draft invoice, client list, and a $6 monthly access gate.",
    split: "Example split: user pays $6. Builder keeps $5.10. VibeMarq commission $0.90.",
  },
  {
    id: "thumbkit",
    name: "ThumbKit",
    mark: "TK",
    category: "Creator Tools",
    pricing: "buy_outright",
    priceLabel: "$29 once",
    tool: "Bolt",
    tagline: "A thumbnail kit sold as a one-time template, not a subscription.",
    stack: ["Bolt", "Cloudflare", "Lemon Squeezy"],
    preview: "Example preview: template gallery and a one-time $29 buy button.",
    split: "Example split: buyer pays $29. Builder keeps $24.65. VibeMarq commission $4.35.",
  },
  {
    id: "quizforge",
    name: "QuizForge",
    mark: "QF",
    category: "Study & AI",
    pricing: "small_fee",
    priceLabel: "$3/mo",
    tool: "v0",
    tagline: "Turn class notes into short quizzes, priced as a small monthly fee.",
    stack: ["v0", "Next.js", "OpenAI"],
    preview: "Example preview: upload notes, generate a quiz, unlock with a $3 plan.",
    split: "Example split: user pays $3. Builder keeps $2.55. VibeMarq commission $0.45.",
  },
  {
    id: "orbit-dash",
    name: "Orbit Dash",
    mark: "OD",
    category: "Games",
    pricing: "free",
    priceLabel: "Free",
    tool: "Replit",
    tagline: "A browser dash game listed free so people can try it from a bio link.",
    stack: ["Replit", "Canvas", "Netlify"],
    preview: "Example preview: start screen, score, and a free play button.",
    split: "Free listing. Optional later: paid cosmetics or a one-time unlock.",
  },
  {
    id: "habit-loom",
    name: "Habit Loom",
    mark: "HL",
    category: "Productivity",
    pricing: "small_fee",
    priceLabel: "$4/mo",
    tool: "Lovable",
    tagline: "Habit tracking with a small access fee instead of a heavy SaaS plan.",
    stack: ["Lovable", "Auth", "SQLite"],
    preview: "Example preview: weekly streaks and a $4 monthly unlock.",
    split: "Example split: user pays $4. Builder keeps $3.40. VibeMarq commission $0.60.",
  },
  {
    id: "clip-queue",
    name: "Clip Queue",
    mark: "CQ",
    category: "Creator Tools",
    pricing: "free",
    priceLabel: "Free",
    tool: "Cursor",
    tagline: "A free queue for short clips, listed so creators can try the workflow.",
    stack: ["Cursor", "ffmpeg", "Railway"],
    preview: "Example preview: upload queue and export presets.",
    split: "Free listing in this showcase.",
  },
  {
    id: "deal-desk",
    name: "Deal Desk",
    mark: "DD",
    category: "Micro-SaaS",
    pricing: "buy_outright",
    priceLabel: "$49 once",
    tool: "Bolt",
    tagline: "A one-time internal tool template a buyer can take and run.",
    stack: ["Bolt", "Airtable", "Stripe"],
    preview: "Example preview: pipeline board and a $49 buy-outright price.",
    split: "Example split: buyer pays $49. Builder keeps $41.65. VibeMarq commission $7.35.",
  },
];

const state = {
  category: "All",
  pricing: "all",
  query: "",
};

const grid = document.getElementById("app-grid");
const resultsMeta = document.getElementById("results-meta");
const modal = document.getElementById("app-modal");
const modalBody = document.getElementById("modal-body");

function money(n) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

function renderFilters() {
  const cat = document.getElementById("category-filters");
  const price = document.getElementById("pricing-filters");
  cat.innerHTML = CATEGORIES.map(
    (item) =>
      `<button class="chip${state.category === item ? " is-active" : ""}" type="button" data-category="${item}">${item}</button>`
  ).join("");
  price.innerHTML = PRICING.map(
    (item) =>
      `<button class="chip${state.pricing === item.id ? " is-active" : ""}" type="button" data-pricing="${item.id}">${item.label}</button>`
  ).join("");
}

function matches(listing) {
  const q = state.query.trim().toLowerCase();
  const hay = `${listing.name} ${listing.tagline} ${listing.category} ${listing.tool}`.toLowerCase();
  const catOk = state.category === "All" || listing.category === state.category;
  const priceOk =
    state.pricing === "all" ||
    listing.pricing === state.pricing ||
    (listing.promoted && state.pricing === "all");
  const promotedVisible =
    listing.promoted &&
    (state.pricing === "all" || state.pricing === "promoted") &&
    (state.category === "All" || listing.category === state.category);
  if (listing.promoted) {
    return promotedVisible && (!q || hay.includes(q) || "promoted featured ad".includes(q));
  }
  return catOk && priceOk && (!q || hay.includes(q));
}

function renderGrid() {
  const items = LISTINGS.filter(matches);
  resultsMeta.textContent = `${items.length} Launch Showcase / Example Listing${items.length === 1 ? "" : "s"}`;
  if (!items.length) {
    grid.innerHTML = `<p class="section-lead">No example listings match those filters.</p>`;
    return;
  }
  grid.innerHTML = items
    .map(
      (listing) => `
      <button class="app-card${listing.promoted ? " promoted" : ""}" type="button" data-id="${listing.id}">
        <div class="card-top">
          <span class="app-mark">${listing.mark}</span>
          <span class="badge-row">
            <span class="badge">${listing.promoted ? "Promoted / Ad" : "Example listing"}</span>
            <span class="badge">${listing.priceLabel}</span>
          </span>
        </div>
        <h3>${listing.name}</h3>
        <p>${listing.tagline}</p>
        <div class="card-foot">
          <span>${listing.category}</span>
          <span>${listing.tool}</span>
        </div>
      </button>`
    )
    .join("");
}

function openModal(id) {
  const listing = LISTINGS.find((item) => item.id === id);
  if (!listing) return;
  modalBody.innerHTML = `
    <p class="eyebrow">${listing.promoted ? "Promoted / Featured Ad Slot" : "Launch Showcase / Example Listing"}</p>
    <h2 id="modal-title">${listing.name}</h2>
    <p class="section-lead">${listing.tagline}</p>
    <div class="modal-meta">
      <span class="badge">${listing.category}</span>
      <span class="badge">${listing.priceLabel}</span>
      <span class="badge">${listing.tool}</span>
    </div>
    <div class="preview" aria-hidden="true">
      <div class="preview-bar"><span></span><span></span><span></span></div>
      <strong>Demo preview</strong>
      <p>${listing.preview}</p>
    </div>
    <p><strong>Stack:</strong> ${listing.stack.join(" · ")}</p>
    <p><strong>Pricing:</strong> ${listing.priceLabel}</p>
    <div class="split-badge">${listing.split}</div>
  `;
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-close").focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
}

function setupBrowse() {
  renderFilters();
  renderGrid();
  document.getElementById("category-filters").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-category]");
    if (!btn) return;
    state.category = btn.dataset.category;
    renderFilters();
    renderGrid();
  });
  document.getElementById("pricing-filters").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-pricing]");
    if (!btn) return;
    state.pricing = btn.dataset.pricing;
    renderFilters();
    renderGrid();
  });
  document.getElementById("search").addEventListener("input", (event) => {
    state.query = event.target.value;
    renderGrid();
  });
  grid.addEventListener("click", (event) => {
    const card = event.target.closest("[data-id]");
    if (card) openModal(card.dataset.id);
  });
  modal.addEventListener("click", (event) => {
    if (event.target.matches("[data-close-modal]")) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });
}

function setupNav() {
  const toggle = document.querySelector(".nav-toggle");
  const mobile = document.getElementById("mobile-nav");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    mobile.hidden = open;
  });
  mobile.addEventListener("click", (event) => {
    if (event.target.matches("a")) {
      mobile.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    }
  });
}

function setupTabs() {
  const tabs = [...document.querySelectorAll(".tab")];
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((item) => {
        const selected = item === tab;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-selected", String(selected));
        document.getElementById(item.getAttribute("aria-controls")).hidden = !selected;
      });
    });
  });
}

function setupCalculator() {
  const price = document.getElementById("calc-price");
  const users = document.getElementById("calc-users");
  const priceLabel = document.getElementById("price-label");
  const usersLabel = document.getElementById("users-label");
  const priceReadout = document.getElementById("price-readout");
  const usersReadout = document.getElementById("users-readout");

  function model() {
    return document.querySelector('input[name="calc-model"]:checked').value;
  }

  function update() {
    const monthly = model() === "monthly";
    price.min = monthly ? 1 : 9;
    price.max = monthly ? 9 : 199;
    if (monthly && Number(price.value) > 9) price.value = 5;
    if (!monthly && Number(price.value) < 9) price.value = 29;
    priceLabel.textContent = monthly ? "Monthly fee" : "One-time price";
    usersLabel.textContent = monthly ? "Paying users" : "Buyers this month";
    const unit = Number(price.value);
    const count = Number(users.value);
    const gross = unit * count;
    const cut = gross * TAKE_RATE;
    const payout = gross - cut;
    priceReadout.textContent = money(unit);
    usersReadout.textContent = String(count);
    document.getElementById("calc-gross").textContent = money(gross);
    document.getElementById("calc-cut").textContent = money(cut);
    document.getElementById("calc-payout").textContent = money(payout);
  }

  document.querySelectorAll('input[name="calc-model"]').forEach((input) => {
    input.addEventListener("change", update);
  });
  price.addEventListener("input", update);
  users.addEventListener("input", update);
  update();
}

function setStatus(id, message, ok) {
  const el = document.getElementById(id);
  el.textContent = message;
  el.className = `form-status ${ok ? "ok" : "bad"}`;
}

function clearFieldErrors(form) {
  form.querySelectorAll(".field-error").forEach((node) => node.remove());
}

function showFieldErrors(form, fields) {
  Object.entries(fields || {}).forEach(([name, message]) => {
    const field = form.querySelector(`[name="${name}"]`);
    if (!field) return;
    const note = document.createElement("span");
    note.className = "field-error";
    note.textContent = message;
    field.closest("label, fieldset")?.appendChild(note);
  });
}

async function postForm(payload) {
  const res = await fetch("/api/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({ ok: false, error: "Unexpected response." }));
  return { res, data };
}

function setupForms() {
  const pricingModel = document.getElementById("pricing-model");
  const priceField = document.getElementById("price-field");
  const appPrice = document.getElementById("app-price");

  function syncPrice() {
    const free = pricingModel.value === "free";
    priceField.hidden = free;
    appPrice.required = !free && pricingModel.value !== "";
    if (pricingModel.value === "small_fee") {
      appPrice.min = 1;
      appPrice.max = 9;
      appPrice.placeholder = "1–9";
    } else if (pricingModel.value === "buy_outright") {
      appPrice.min = 1;
      appPrice.max = 9999;
      appPrice.placeholder = "29";
    }
  }
  pricingModel.addEventListener("change", syncPrice);
  syncPrice();

  document.getElementById("form-app").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    clearFieldErrors(form);
    const body = Object.fromEntries(new FormData(form).entries());
    const { data } = await postForm({ kind: "app", ...body });
    if (data.ok) {
      form.reset();
      syncPrice();
      setStatus("status-app", data.message, true);
    } else {
      showFieldErrors(form, data.fields);
      setStatus("status-app", data.error || "Could not submit.", false);
    }
  });

  document.getElementById("form-sponsor").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    clearFieldErrors(form);
    const body = Object.fromEntries(new FormData(form).entries());
    const { data } = await postForm({ kind: "sponsor", ...body });
    if (data.ok) {
      form.reset();
      setStatus("status-sponsor", data.message, true);
    } else {
      showFieldErrors(form, data.fields);
      setStatus("status-sponsor", data.error || "Could not submit.", false);
    }
  });

  document.getElementById("form-waitlist").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    clearFieldErrors(form);
    const email = form.email.value;
    const interests = [...form.querySelectorAll('input[name="interests"]:checked')].map((el) => el.value);
    const { data } = await postForm({ kind: "waitlist", email, interests });
    if (data.ok) {
      form.reset();
      setStatus("status-waitlist", data.message, true);
    } else {
      showFieldErrors(form, data.fields);
      setStatus("status-waitlist", data.error || "Could not submit.", false);
    }
  });
}

setupNav();
setupBrowse();
setupTabs();
setupCalculator();
setupForms();
