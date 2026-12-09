/**
 * Content Script for Gym Equipment Sites
 * Extracts product info and injects "Check Fit" button
 */

// Site-specific selectors for product data extraction
const SITE_SELECTORS = {
  'roguefitness.com': {
    name: 'h1.product-title, h1.product-name, .product-title',
    price: '.price__current, .product-price, [data-price]',
    image: '.product-image img, .product-gallery img',
    specs: '.product-specs, .product-details, .spec-table'
  },
  'titan.fitness': {
    name: 'h1.product-title, h1.product_name, .product-title',
    price: '.price, .product-price, .price-current',
    image: '.product-image img, .gallery-image img',
    specs: '.product-specs, .specs-table, .product-details'
  },
  'repfitness.com': {
    name: 'h1.product-title, .product-name',
    price: '.price, .product-price, .current-price',
    image: '.product-image img, .product-gallery img',
    specs: '.product-specs, .specs, .product-details'
  },
  'prxperformance.com': {
    name: 'h1.product-title, h1.product-name',
    price: '.price, .product-price, .price__current',
    image: '.product-image img, .product-gallery img',
    specs: '.product-specs, .spec-table, .product-details'
  },
  'sorinex.com': {
    name: 'h1.product-title, h1.product-name',
    price: '.price, .product-price, .price-current',
    image: '.product-image img, .product-gallery img',
    specs: '.product-specs, .specs, .product-details'
  },
  'lifefitness.com': {
    name: 'h1.product-title, .product-name',
    price: '.price, .product-price, .price-current',
    image: '.product-image img, .product-gallery img',
    specs: '.product-specs, .specs, .product-details'
  }
};

// Detect current site
function getSiteConfig() {
  const hostname = window.location.hostname.replace('www.', '');
  return SITE_SELECTORS[hostname] || null;
}

// Extract product data from page
function extractProductData() {
  const config = getSiteConfig();
  if (!config) return null;

  const nameEl = document.querySelector(config.name);
  const priceEl = document.querySelector(config.price);
  const imageEl = document.querySelector(config.image);
  const specsEl = document.querySelector(config.specs);

  return {
    name: nameEl?.textContent?.trim() || '',
    price: priceEl?.textContent?.trim() || '',
    image: imageEl?.src || '',
    specs: specsEl?.textContent?.trim() || '',
    url: window.location.href,
    site: window.location.hostname
  };
}

// Create and inject "Check Fit" button
function injectCheckFitButton(productData) {
  // Remove existing button if any
  const existing = document.getElementById('gym-fit-check-btn');
  if (existing) existing.remove();

  const button = document.createElement('button');
  button.id = 'gym-fit-check-btn';
  button.className = 'gym-fit-btn';
  button.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
    </svg>
    <span>Check Fit</span>
  `;
  button.setAttribute('data-product', JSON.stringify(productData));

  // Style the button
  Object.assign(button.style, {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    zIndex: '2147483647',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 20px',
    background: '#1a1a2e',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontFamily: 'Inter, -apple-system, sans-serif',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
    transition: 'all 0.2s ease'
  });

  // Hover effect
  button.addEventListener('mouseenter', () => {
    button.style.background = '#2d2d4a';
    button.style.transform = 'translateY(-2px)';
    button.style.boxShadow = '0 15px 35px rgba(0,0,0,0.3)';
  });
  button.addEventListener('mouseleave', () => {
    button.style.background = '#1a1a2e';
    button.style.transform = 'translateY(0)';
    button.style.boxShadow = '0 10px 25px rgba(0,0,0,0.2)';
  });

  // Click handler - open extension popup or new tab
  button.addEventListener('click', () => {
    const product = JSON.parse(button.dataset.product);
    chrome.runtime.sendMessage({ type: 'OPEN_CALCULATOR', product }, (response) => {
      if (chrome.runtime.lastError) {
        // Fallback: open calculator in new tab with product data
        const url = chrome.runtime.getURL('popup.html') + '?product=' + encodeURIComponent(JSON.stringify(product));
        window.open(url, '_blank');
      }
    });
  });

  document.body.appendChild(button);

  // Animate in
  requestAnimationFrame(() => {
    button.style.opacity = '1';
    button.style.transform = 'translateY(0)';
  });
}

// Initialize
function init() {
  const config = getSiteConfig();
  if (!config) return;

  // Wait for page to fully load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
    return;
  }

  // Try to extract product data
  const productData = extractProductData();
  if (productData && productData.name) {
    injectCheckFitButton(productData);
  }
}

// Listen for messages from background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'EXTRACT_PRODUCT') {
    const productData = extractProductData();
    sendResponse(productData);
  }
});

// Run init
init();

// Also handle SPA navigation (MutationObserver)
let lastUrl = location.href;
new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    setTimeout(init, 1000); // Wait for SPA to render
  }
}).observe(document, { subtree: true, childList: true });