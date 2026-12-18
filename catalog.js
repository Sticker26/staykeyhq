(() => {
  const DEFAULT_STRIPE = {
    "turnover-cleaner-system": "https://buy.stripe.com/bJe5kFcfUgWL38C1hu9EI00",
    "complete-host-bundle": "https://buy.stripe.com/8x27sNgwadKz7oSf8k9EI01"
  };

  function isPreviewMode(paramSpec) {
    const search = window.location.search || "";
    if (!paramSpec) return false;
    const parts = paramSpec.split("=");
    const key = parts[0];
    const expected = parts.length > 1 ? parts[1] : "true";
    const params = new URLSearchParams(search);
    return params.get(key) === expected;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function wireCoreButtons(productsById) {
    const kit = productsById["turnover-cleaner-system"];
    const bundle = productsById["complete-host-bundle"];

    const kitLink = (kit && kit.stripe_payment_link) || DEFAULT_STRIPE["turnover-cleaner-system"];
    const bundleLink = (bundle && bundle.stripe_payment_link) || DEFAULT_STRIPE["complete-host-bundle"];

    ["navBuy25", "heroBuy25", "previewBuy25", "cardBuy25"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.tagName === "A") {
        el.href = kitLink;
      } else {
        el.dataset.stripeUrl = kitLink;
      }
    });

    ["navBuy79", "heroBuy79", "cardBuy79"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.tagName === "A") {
        el.href = bundleLink;
      } else {
        el.dataset.stripeUrl = bundleLink;
      }
    });

    // Expose resolved links globally for any inline handlers on niche pages
    window.TURNOVER_PRESS_LINKS = { kit: kitLink, bundle: bundleLink };
  }

  function renderAddons(data, preview) {
    const section = document.getElementById("addons-section");
    const grid = document.getElementById("addons-grid");
    const banner = document.getElementById("addons-preview-banner");
    if (!section || !grid) return;

    const addons = (data.products || [])
      .filter((p) => p.category === "addon")
      .filter((p) => (preview ? true : p.status === "live"))
      .sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));

    if (addons.length === 0) {
      section.classList.add("hidden");
      return;
    }

    section.classList.remove("hidden");
    if (banner) {
      if (preview) {
        banner.classList.remove("hidden");
      } else {
        banner.classList.add("hidden");
      }
    }

    grid.innerHTML = addons.map((p) => {
      const isDraft = p.status !== "live";
      const hasLink = Boolean(p.stripe_payment_link && p.stripe_payment_link.trim());
      const priceText = typeof p.price_usd === "number" ? `$${p.price_usd}` : "Price TBD";
      const count = Array.isArray(p.includes) ? p.includes.length : 0;
      const includeLabel = count === 1 ? "1 included file" : `${count} included files`;

      const badgeHtml = isDraft
        ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide bg-amber-100 text-amber-800 border border-amber-300">Draft</span>`
        : `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide bg-[#E4ECE8] text-[#1B3B36]">${escapeHtml(p.badge || "Add-On")}</span>`;

      const ctaHtml = hasLink && !isDraft
        ? `<a href="${escapeHtml(p.stripe_payment_link)}" class="mt-6 inline-flex items-center justify-center w-full py-3 px-4 rounded-xl bg-[#C86D44] text-white font-bold text-sm hover:bg-[#b25c36] transition">Add to Setup — ${escapeHtml(priceText)}</a>`
        : hasLink && isDraft
        ? `<a href="${escapeHtml(p.stripe_payment_link)}" class="mt-6 inline-flex items-center justify-center w-full py-3 px-4 rounded-xl border-2 border-dashed border-[#1B3B36]/50 text-[#1B3B36] font-semibold text-sm hover:bg-[#E4ECE8] transition">Test Link (Draft) — ${escapeHtml(priceText)}</a>`
        : `<span class="mt-6 inline-flex items-center justify-center w-full py-3 px-4 rounded-xl bg-[#E4ECE8]/70 text-[#1B3B36]/60 font-semibold text-sm border border-[#D6D1C9] cursor-not-allowed">Coming Soon · Add Stripe Link</span>`;

      return `
        <article class="bg-white rounded-2xl border ${isDraft ? "border-dashed border-amber-400" : "border-[#D6D1C9]"} p-6 flex flex-col justify-between shadow-sm">
          <div>
            <div class="flex items-center justify-between gap-2 mb-3">
              ${badgeHtml}
              <span class="font-mono-brand text-xs text-[#1E2422]/60">${escapeHtml(includeLabel)}</span>
            </div>
            <h3 class="text-lg font-bold text-[#1B3B36]">${escapeHtml(p.title)}</h3>
            <p class="text-xs font-medium text-[#C86D44] mt-1">${escapeHtml(p.subtitle)}</p>
            <p class="mt-3 text-sm text-[#1E2422]/75 leading-relaxed">${escapeHtml(p.description)}</p>
            <div class="mt-4 flex items-baseline gap-2">
              <span class="font-mono-brand text-2xl font-semibold text-[#1B3B36]">${escapeHtml(priceText)}</span>
              <span class="text-xs text-[#1E2422]/60">one-time</span>
            </div>
          </div>
          ${ctaHtml}
        </article>
      `;
    }).join("");
  }

  async function init() {
    try {
      const res = await fetch("/products.json", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const preview = isPreviewMode(data.preview_query_param || "preview=true");

      const productsById = {};
      (data.products || []).forEach((p) => {
        productsById[p.id] = p;
      });

      wireCoreButtons(productsById);
      renderAddons(data, preview);
    } catch (err) {
      // Fail gracefully without breaking static checkout links
      console.warn("Turnover Press catalog loader:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
