(function () {
  const ctx = (window.location.pathname + " " + document.title).toLowerCase();
  let productKey = "business_ai";
  if (/gym|fit|calorie|macro|workout/.test(ctx)) {
    productKey = "fitness";
  } else if (/open.?source|docusign|security|vibecode|speed.?to.?lead|invoice|sop|missed.?call|geo|aeo/.test(ctx)) {
    productKey = "open_source_playbook";
  }

  fetch("../monetization_config.json")
    .then(r => r.json())
    .then(cfg => {
      const item = (cfg.products && cfg.products[productKey]) || cfg.products.business_ai;
      if (!item) return;

      const box = document.createElement("div");
      box.style.cssText = "margin-top:24px;padding:18px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;text-align:center;font-family:system-ui,sans-serif;";
      box.innerHTML = `
        <div style="font-weight:700;font-size:1.05rem;color:#0f172a;margin-bottom:6px;">Unlock: ${item.title}</div>
        <div style="font-size:0.9rem;color:#475569;margin-bottom:14px;">Instant digital download • Choose your preferred payment method:</div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <a href="${item.dodo_checkout_url}" target="_blank" rel="noopener"
             style="padding:12px 18px;background:#16a34a;color:#fff;text-decoration:none;border-radius:7px;font-weight:700;font-size:0.95rem;">
             Global Card / PayPal (${item.usd_price} USD) &rarr;
          </a>
          <a href="${item.razorpay_checkout_url}" target="_blank" rel="noopener"
             style="padding:12px 18px;background:#2563eb;color:#fff;text-decoration:none;border-radius:7px;font-weight:700;font-size:0.95rem;">
             India UPI / RuPay / Cards (${item.inr_price} INR) &rarr;
          </a>
        </div>
        <div style="margin-top:14px;font-size:0.78rem;color:#64748b;">
          <a href="../terms.html" style="color:#64748b;">Terms</a> •
          <a href="../privacy.html" style="color:#64748b;">Privacy</a> •
          <a href="../refund.html" style="color:#64748b;">Refund Policy</a> •
          <a href="../contact.html" style="color:#64748b;">Contact</a>
        </div>
      `;

      const oldCta = document.getElementById("cta-link");
      if (oldCta) {
        oldCta.replaceWith(box);
      } else {
        (document.querySelector(".card") || document.body).appendChild(box);
      }
    })
    .catch(() => {});
})();
