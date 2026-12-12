(function () {
  const ctx = (window.location.pathname + " " + document.title).toLowerCase();
  let productKey = "business_ai";
  if (/gym|fit|calorie|macro|workout/.test(ctx)) {
    productKey = "fitness";
  } else if (/open.?source|docusign|security|vibecode|speed.?to.?lead|invoice|sop|missed.?call|geo|aeo/.test(ctx)) {
    productKey = "open_source_playbook";
  }

  const roiHooks = {
    fitness: "Saves $400+ in wrong-sized rack mistakes & 6+ hours of video research.",
    business_ai: "Close just ONE $1,500+ client using our copy-paste SOW for a 75x return.",
    open_source_playbook: "Eliminate $500+/mo in recurring SaaS seat fees on Day 1."
  };

  fetch("../monetization_config.json")
    .then(r => r.json())
    .then(cfg => {
      const item = (cfg.products && cfg.products[productKey]) || cfg.products.business_ai;
      if (!item) return;

      const box = document.createElement("div");
      box.style.cssText = "margin-top:24px;padding:20px;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc;text-align:left;font-family:system-ui,sans-serif;";
      box.innerHTML = `
        <div style="text-align:center;font-weight:800;font-size:1.1rem;color:#0f172a;margin-bottom:4px;">Unlock: ${item.title}</div>
        <div style="text-align:center;font-size:0.88rem;color:#16a34a;font-weight:600;margin-bottom:14px;">${roiHooks[productKey] || roiHooks.business_ai}</div>

        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:14px;margin-bottom:16px;font-size:0.86rem;color:#334155;">
          <div style="font-weight:700;color:#0f172a;margin-bottom:8px;">Why Buy This Instead of Searching YouTube for Free?</div>
          <div style="margin-bottom:5px;">&#10060; <strong>Free YouTube Videos:</strong> 5+ hours of sponsor fluff, fragmented tips, and a blank screen when you start.</div>
          <div>&#9989; <strong>This Pro ZIP Bundle:</strong> Instant <strong>Visual HTML User Guide</strong>, ready-to-edit <strong>CSV/Excel trackers</strong>, and <strong>copy-paste templates</strong> you deploy in 5 minutes.</div>
        </div>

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
        <div style="text-align:center;margin-top:14px;font-size:0.78rem;color:#64748b;">
          <a href="../terms.html" style="color:#64748b;">Terms</a> &bull;
          <a href="../privacy.html" style="color:#64748b;">Privacy</a> &bull;
          <a href="../refund.html" style="color:#64748b;">Refund Policy</a> &bull;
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
