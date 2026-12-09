/**
 * Chrome Extension Popup Logic
 * Quick fit check for gym equipment
 */

// DOM Elements
const elements = {
  // Space inputs
  width: document.getElementById('space-width'),
  depth: document.getElementById('space-depth'),
  height: document.getElementById('space-height'),

  // Product display
  productSection: document.getElementById('product-section'),
  productImage: document.getElementById('product-image'),
  productName: document.getElementById('product-name'),
  productPrice: document.getElementById('product-price'),
  productSite: document.getElementById('product-site'),

  // Buttons
  btnCheckFit: document.getElementById('btn-check-fit'),
  btnOpenFull: document.getElementById('btn-open-full'),
  btnSaveSpace: document.getElementById('btn-save-space'),
  btnViewDetails: document.getElementById('btn-view-details'),
  btnBuyLink: document.getElementById('btn-buy-link'),
  btnClose: document.getElementById('btn-close'),

  // Loading & Results
  loading: document.getElementById('loading'),
  resultSection: document.getElementById('result-section'),
  resultCard: document.getElementById('result-card'),
  resultName: document.getElementById('result-name'),
  resultBadge: document.getElementById('result-badge'),
  resultFootprint: document.getElementById('result-footprint'),
  resultRequired: document.getElementById('result-required'),
  resultClearance: document.getElementById('result-clearance'),
  resultScore: document.getElementById('result-score'),
  resultIssues: document.getElementById('result-issues')
};

// State
let currentProduct = null;
let equipmentData = null;
let userSpace = { width: 240, depth: 240, ceilingHeight: 96 };

// Initialize
async function init() {
  // Load equipment data
  try {
    const response = await fetch(chrome.runtime.getURL('../data/equipment_specs.json'));
    equipmentData = await response.json();
  } catch (e) {
    console.error('Failed to load equipment data:', e);
  }

  // Load saved space
  chrome.storage.sync.get(['gymSpace'], (result) => {
    if (result.gymSpace) {
      userSpace = result.gymSpace;
      elements.width.value = userSpace.width;
      elements.depth.value = userSpace.depth;
      elements.height.value = userSpace.ceilingHeight;
    }
  });

  // Check for product from URL params (context menu click)
  const urlParams = new URLSearchParams(window.location.search);
  const productParam = urlParams.get('product');
  if (productParam) {
    try {
      currentProduct = JSON.parse(decodeURIComponent(productParam));
      showProduct(currentProduct);
    } catch (e) {
      console.error('Failed to parse product param:', e);
    }
  }

  // Also check for message from background
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'OPEN_CALCULATOR' && message.product) {
      currentProduct = message.product;
      showProduct(currentProduct);
    }
  });

  // Bind events
  bindEvents();
}

function bindEvents() {
  // Check fit button
  elements.btnCheckFit.addEventListener('click', checkFit);

  // Open full calculator
  elements.btnOpenFull.addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://yourusername.github.io/gym-fit-calculator/' });
    window.close();
  });

  // Save space as default
  elements.btnSaveSpace.addEventListener('click', (e) => {
    e.preventDefault();
    saveSpace();
  });

  // View details
  elements.btnViewDetails.addEventListener('click', () => {
    if (currentProduct) {
      chrome.tabs.create({
        url: 'https://yourusername.github.io/gym-fit-calculator/?product=' + encodeURIComponent(JSON.stringify(currentProduct))
      });
    } else {
      chrome.tabs.create({ url: 'https://yourusername.github.io/gym-fit-calculator/' });
    }
    window.close();
  });

  // Close button
  elements.btnClose.addEventListener('click', () => window.close());

  // Space input changes
  [elements.width, elements.depth, elements.height].forEach(input => {
    input.addEventListener('change', saveSpace);
  });
}

function showProduct(product) {
  currentProduct = product;
  elements.productSection.classList.add('visible');
  elements.productName.textContent = product.name || 'Unknown Product';
  elements.productPrice.textContent = product.price || '$0';
  elements.productSite.textContent = product.site || 'Unknown site';

  if (product.image) {
    elements.productImage.innerHTML = `<img src="${product.image}" alt="${product.name}" loading="lazy">`;
  }
}

function saveSpace() {
  const space = {
    width: parseInt(elements.width.value) || 240,
    depth: parseInt(elements.depth.value) || 240,
    ceilingHeight: parseInt(elements.height.value) || 96
  };
  userSpace = space;
  chrome.storage.sync.set({ gymSpace: space });
}

function checkFit() {
  if (!equipmentData) {
    alert('Equipment data not loaded. Please try again.');
    return;
  }

  // Validate space
  const space = {
    width: parseInt(elements.width.value),
    depth: parseInt(elements.depth.value),
    ceilingHeight: parseInt(elements.height.value)
  };

  if (!space.width || !space.depth || !space.ceilingHeight) {
    alert('Please enter all space dimensions');
    return;
  }

  if (space.width < 40 || space.depth < 40 || space.ceilingHeight < 72) {
    alert('Dimensions too small. Minimum: 40"W x 40"D x 72"H');
    return;
  }

  userSpace = space;
  saveSpace();

  // Show loading
  elements.loading.classList.add('visible');
  elements.btnCheckFit.disabled = true;
  elements.resultSection.classList.remove('visible');

  // Run check after brief delay for UX
  setTimeout(() => {
    const result = runFitCheck(space);
    displayResult(result);

    elements.loading.classList.remove('visible');
    elements.btnCheckFit.disabled = false;
    elements.resultSection.classList.add('visible');
  }, 300);
}

function runFitCheck(space) {
  // Simple calculator logic (mirroring main calculator)
  const results = [];

  for (const rack of equipmentData.racks) {
    const reqWidth = rack.dimensions.footprint_width + (rack.required_clearances.sides * 2);
    const reqDepth = rack.dimensions.footprint_depth + rack.required_clearances.front + rack.required_clearances.back;
    const reqHeight = rack.dimensions.height + rack.required_clearances.above_rack;

    const fits = space.width >= reqWidth && space.depth >= reqDepth && space.ceilingHeight >= reqHeight;

    let score = 0;
    const issues = [];

    if (space.width >= reqWidth) score += 30; else issues.push(`Width: need ${reqWidth}"`);
    if (space.depth >= reqDepth) score += 30; else issues.push(`Depth: need ${reqDepth}"`);
    if (space.ceilingHeight >= reqHeight) score += 25; else issues.push(`Height: need ${reqHeight}"`);
    if (space.ceilingHeight >= equipmentData.ceilingHeight.minimumForPullups) score += 10;
    if (space.ceilingHeight >= equipmentData.ceilingHeight.minimumForOverheadPress) score += 5;

    if (fits) {
      const wMargin = space.width - reqWidth;
      const dMargin = space.depth - reqDepth;
      const hMargin = space.ceilingHeight - reqHeight;
      if (wMargin >= 24) score += 10; else if (wMargin >= 12) score += 5;
      if (dMargin >= 24) score += 10; else if (dMargin >= 12) score += 5;
      if (hMargin >= 12) score += 5;
    }

    results.push({
      ...rack,
      requiredSpace: { width: reqWidth, depth: reqDepth, height: reqHeight },
      fits,
      score,
      issues
    });
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score);

  return {
    space,
    results,
    best: results[0]
  };
}

function displayResult(result) {
  const best = result.best;

  if (!best) {
    elements.resultCard.className = 'result-card no-fit';
    elements.resultName.textContent = 'No rack data available';
    elements.resultBadge.textContent = 'ERROR';
    elements.resultBadge.className = 'result-badge fail';
    return;
  }

  // Update card
  elements.resultCard.className = `result-card ${best.fits ? 'fits' : 'no-fit'}`;
  elements.resultName.textContent = `${best.brand} ${best.model}`;
  elements.resultBadge.textContent = best.fits ? 'FITS ✓' : 'NO FIT ✗';
  elements.resultBadge.className = `result-badge ${best.fits ? 'pass' : 'fail'}`;

  elements.resultFootprint.textContent = `${best.dimensions.footprint_width}"W × ${best.dimensions.footprint_depth}"D`;
  elements.resultRequired.textContent = `${best.requiredSpace.width}"W × ${best.requiredSpace.depth}"D`;

  const clearanceW = result.space.width - best.requiredSpace.width;
  const clearanceD = result.space.depth - best.requiredSpace.depth;
  elements.resultClearance.textContent = `${clearanceW}"W × ${clearanceD}"D`;

  elements.resultScore.textContent = `${best.score}/100`;

  // Issues
  if (best.issues.length > 0) {
    elements.resultIssues.style.display = 'block';
    elements.resultIssues.innerHTML = '<strong>Issues:</strong><ul>' + best.issues.map(i => `<li>${i}</li>`).join('') + '</ul>';
  } else {
    elements.resultIssues.style.display = 'none';
  }

  // Buy link
  elements.btnBuyLink.href = best.affiliateUrl || best.url || '#';

  // View details link
  elements.btnViewDetails.onclick = () => {
    chrome.tabs.create({ url: 'https://yourusername.github.io/gym-fit-calculator/' });
    window.close();
  };
}

// Initialize when DOM ready
document.addEventListener('DOMContentLoaded', init);