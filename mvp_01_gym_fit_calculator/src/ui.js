/**
 * Home Gym Fit Calculator - UI Logic
 * Handles user interaction, form validation, and results display
 */

class GymFitUI {
  constructor(calculator) {
    this.calculator = calculator;
    this.currentResults = null;
    this.init();
  }

  init() {
    this.bindEvents();
    this.setDefaultValues();
  }

  bindEvents() {
    // Form submission
    document.getElementById('space-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.runAnalysis();
    });

    // Unit toggle
    document.getElementById('unit-toggle').addEventListener('change', (e) => {
      this.toggleUnits(e.target.checked);
    });

    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.switchTab(e.target.dataset.tab);
      });
    });

    // Print/export buttons
    document.getElementById('btn-print').addEventListener('click', () => window.print());
    document.getElementById('btn-share').addEventListener('click', () => this.shareResults());
    document.getElementById('btn-save').addEventListener('click', () => this.saveResults());

    // Collapsible sections
    document.addEventListener('click', (e) => {
      if (e.target.closest('.collapsible-header')) {
        this.toggleCollapsible(e.target.closest('.collapsible-header'));
      }
    });
  }

  setDefaultValues() {
    // Common garage/basement defaults
    document.getElementById('width').value = 240; // 20 ft
    document.getElementById('depth').value = 240; // 20 ft
    document.getElementById('ceiling-height').value = 96; // 8 ft
  }

  toggleUnits(useMetric) {
    const inputs = ['width', 'depth', 'ceiling-height'];
    const labels = {
      width: useMetric ? 'Width (cm)' : 'Width (inches)',
      depth: useMetric ? 'Depth (cm)' : 'Depth (inches)',
      'ceiling-height': useMetric ? 'Ceiling Height (cm)' : 'Ceiling Height (inches)'
    };

    inputs.forEach(id => {
      const input = document.getElementById(id);
      const label = document.querySelector(`label[for="${id}"]`);
      if (label) label.textContent = labels[id];

      if (useMetric) {
        // Convert to cm
        input.value = Math.round(input.value * 2.54);
        input.step = 1;
        input.min = 100;
      } else {
        // Convert to inches
        input.value = Math.round(input.value / 2.54);
        input.step = 1;
        input.min = 40;
      }
    });
  }

  getSpaceFromForm() {
    const useMetric = document.getElementById('unit-toggle').checked;
    const width = parseFloat(document.getElementById('width').value);
    const depth = parseFloat(document.getElementById('depth').value);
    const ceilingHeight = parseFloat(document.getElementById('ceiling-height').value);

    if (useMetric) {
      return {
        width: Math.round(width / 2.54),
        depth: Math.round(depth / 2.54),
        ceilingHeight: Math.round(ceilingHeight / 2.54)
      };
    }

    return { width, depth, ceilingHeight };
  }

  validateSpace(space) {
    const errors = [];
    if (!space.width || space.width < 40) errors.push('Width must be at least 40 inches');
    if (!space.depth || space.depth < 40) errors.push('Depth must be at least 40 inches');
    if (!space.ceilingHeight || space.ceilingHeight < 72) errors.push('Ceiling height must be at least 72 inches (6 ft)');
    if (space.width > 600 || space.depth > 600) errors.push('Dimensions seem too large - please check');
    return errors;
  }

  async runAnalysis() {
    const space = this.getSpaceFromForm();
    const errors = this.validateSpace(space);

    if (errors.length > 0) {
      this.showError(errors.join('<br>'));
      return;
    }

    this.showLoading(true);

    try {
      // Small delay for UX
      await new Promise(r => setTimeout(r, 300));

      this.currentResults = this.calculator.analyze(space);
      this.displayResults(this.currentResults);
      this.showLoading(false);
      this.showResultsSection();
    } catch (error) {
      this.showError('Analysis failed: ' + error.message);
      this.showLoading(false);
    }
  }

  showLoading(show) {
    document.getElementById('loading').style.display = show ? 'flex' : 'none';
    document.getElementById('btn-analyze').disabled = show;
  }

  showError(message) {
    const errorEl = document.getElementById('error-message');
    errorEl.innerHTML = message;
    errorEl.style.display = 'block';
    setTimeout(() => { errorEl.style.display = 'none'; }, 8000);
  }

  showResultsSection() {
    document.getElementById('results-section').style.display = 'block';
    document.getElementById('results-section').scrollIntoView({ behavior: 'smooth' });
  }

  displayResults(results) {
    this.renderSummary(results.summary);
    this.renderRackResults(results.rackResults);
    this.renderDetailedResults(results.detailedResults);
  }

  renderSummary(summary) {
    const el = document.getElementById('summary-cards');
    const fitsCount = summary.racksThatFit;
    const totalCount = summary.totalRacksChecked;

    el.innerHTML = `
      <div class="summary-card ${fitsCount > 0 ? 'success' : 'warning'}">
        <div class="summary-value">${fitsCount}/${totalCount}</div>
        <div class="summary-label">Racks Fit Your Space</div>
      </div>
      <div class="summary-card">
        <div class="summary-value">${summary.bestScore || 0}</div>
        <div class="summary-label">Best Fit Score</div>
      </div>
      <div class="summary-card">
        <div class="summary-value">${summary.bestRack ? summary.bestRack.equipmentName : 'None'}</div>
        <div class="summary-label">Top Recommendation</div>
      </div>
    `;
  }

  renderRackResults(rackResults) {
    const container = document.getElementById('rack-results');

    if (rackResults.length === 0) {
      container.innerHTML = '<p class="no-results">No rack data available</p>';
      return;
    }

    container.innerHTML = rackResults.map((rack, index) => `
      <div class="result-card rack-card ${rack.fits ? 'fits' : 'no-fit'}" data-rack-id="${rack.equipmentId}">
        <div class="result-header">
          <div class="result-title">
            <span class="rank-badge">#${index + 1}</span>
            <h3>${rack.equipmentName}</h3>
          </div>
          <div class="result-score ${rack.fits ? 'score-pass' : 'score-fail'}">
            ${rack.fits ? '✓ FITS' : '✗ NO FIT'} • Score: ${rack.score}/100
          </div>
        </div>

        <div class="result-specs">
          <div class="spec-row">
            <span class="spec-label">Rack Footprint:</span>
            <span class="spec-value">${rack.requiredSpace.footprintWidth}"W × ${rack.requiredSpace.footprintDepth}"D × ${rack.dimensions.height}"H</span>
          </div>
          <div class="spec-row">
            <span class="spec-label">Required Space (with clearances):</span>
            <span class="spec-value">${rack.requiredSpace.width}"W × ${rack.requiredSpace.depth}"D × ${rack.requiredSpace.height}"H</span>
          </div>
          <div class="spec-row">
            <span class="spec-label">Weight Capacity:</span>
            <span class="spec-value">${rack.details?.weight_capacity_lbs || 'N/A'} lbs</span>
          </div>
          <div class="spec-row">
            <span class="spec-label">Price:</span>
            <span class="spec-value price">$${rack.details?.price_usd || 'N/A'}</span>
          </div>
        </div>

        ${rack.issues.length > 0 ? `
          <div class="issues-list">
            <strong>Issues:</strong>
            <ul>${rack.issues.map(i => `<li>${i}</li>`).join('')}</ul>
          </div>
        ` : ''}

        ${rack.warnings.length > 0 ? `
          <div class="warnings-list">
            <strong>Notes:</strong>
            <ul>${rack.warnings.map(w => `<li>${w}</li>`).join('')}</ul>
          </div>
        ` : ''}

        <div class="result-actions">
          <button class="btn btn-primary btn-view-details" data-rack-id="${rack.equipmentId}">
            View Full Build →
          </button>
          <a href="${rack.affiliateUrl}" target="_blank" rel="noopener" class="btn btn-outline">
            Check Price
          </a>
        </div>
      </div>
    `).join('');

    // Bind view details buttons
    container.querySelectorAll('.btn-view-details').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const rackId = e.target.dataset.rackId;
        this.showDetailedView(rackId);
      });
    });
  }

  renderDetailedResults(detailedResults) {
    const container = document.getElementById('detailed-results');
    container.innerHTML = detailedResults.map((detail, index) => `
      <div class="detail-section" id="detail-${detail.rack.equipmentId}" style="display: ${index === 0 ? 'block' : 'none'};">
        ${this.renderRackDetail(detail)}
        ${this.renderBenchDetail(detail)}
        ${this.renderFlooringDetail(detail)}
        ${this.renderAccessoriesDetail(detail)}
        ${this.renderBarbellPlatesDetail(detail)}
        ${this.renderTotalCostDetail(detail)}
      </div>
    `).join('');
  }

  renderRackDetail(detail) {
    const rack = detail.rack;
    return `
      <div class="collapsible">
        <div class="collapsible-header">
          <h3>🏗️ Rack: ${rack.equipmentName}</h3>
          <span class="collapsible-icon">▼</span>
        </div>
        <div class="collapsible-content">
          <div class="detail-grid">
            <div class="detail-item">
              <label>Type</label>
              <value>${rack.details?.type || 'Full Rack'}</value>
            </div>
            <div class="detail-item">
              <label>Upright Size</label>
              <value>${rack.details?.upright_size || '3x3"'} (${rack.details?.steel_gauge || '11'}-gauge)</value>
            </div>
            <div class="detail-item">
              <label>Hole Spacing</label>
              <value>${rack.details?.hole_spacing || 1}" (${rack.details?.hole_diameter || 0.625}" diameter)</value>
            </div>
            <div class="detail-item">
              <label>Weight Capacity</label>
              <value>${rack.details?.weight_capacity_lbs || 'N/A'} lbs</value>
            </div>
            <div class="detail-item">
              <label>Rack Weight</label>
              <value>${rack.details?.weight_lbs || 'N/A'} lbs</value>
            </div>
            <div class="detail-item">
              <label>Colors Available</label>
              <value>${rack.details?.colors?.join(', ') || 'N/A'}</value>
            </div>
            <div class="detail-item full-width">
              <label>Features</label>
              <value><ul>${rack.details?.features?.map(f => `<li>${f}</li>`).join('') || 'N/A'}</ul></value>
            </div>
          </div>

          <h4>Required Clearances</h4>
          <div class="clearance-grid">
            <div class="clearance-item">
              <label>Front (working space)</label>
              <value>${rack.clearances.front}"</value>
            </div>
            <div class="clearance-item">
              <label>Back (wall clearance)</label>
              <value>${rack.clearances.back}"</value>
            </div>
            <div class="clearance-item">
              <label>Sides (each side)</label>
              <value>${rack.clearances.sides}"</value>
            </div>
            <div class="clearance-item">
              <label>Above Rack</label>
              <value>${rack.clearances.above_rack}"</value>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  renderBenchDetail(detail) {
    const benches = detail.benches;
    const topBench = benches[0];

    return `
      <div class="collapsible">
        <div class="collapsible-header">
          <h3>🪑 Recommended Bench: ${topBench?.equipmentName || 'None fit'}</h3>
          <span class="collapsible-icon">▼</span>
        </div>
        <div class="collapsible-content">
          ${topBench ? `
            <div class="detail-grid">
              <div class="detail-item">
                <label>Placement</label>
                <value>${topBench.placement === 'inside_rack' ? '✓ Fits Inside Rack' : 'Outside Rack (standalone)'}</value>
              </div>
              <div class="detail-item">
                <label>Type</label>
                <value>${topBench.details?.type || 'Adjustable'}</value>
              </div>
              <div class="detail-item">
                <label>Dimensions</label>
                <value>${topBench.details?.dimensions?.length || 'N/A}"L × ${topBench.details?.dimensions?.width || 'N/A}"W × ${topBench.details?.dimensions?.height || 'N/A}"H</value>
              </div>
              <div class="detail-item">
                <label>Adjustments</label>
                <value>${topBench.details?.adjustments?.join(', ') || 'N/A'}°</value>
              </div>
              <div class="detail-item">
                <label>Weight Capacity</label>
                <value>${topBench.details?.weight_capacity_lbs || 'N/A'} lbs</value>
              </div>
              <div class="detail-item">
                <label>Price</label>
                <value class="price">$${topBench.details?.price_usd || 'N/A'}</value>
              </div>
            </div>
          ` : '<p class="no-results">No bench fits inside this rack. Consider a standalone bench.</p>'}

          <h4>All Bench Options</h4>
          <div class="bench-options-grid">
            ${detail.benchOptions.map(bench => `
              <div class="bench-option-card ${bench.fitsInside ? 'fits-inside' : 'standalone-only'}">
                <div class="bench-option-header">
                  <strong>${bench.name}</strong>
                  <span class="badge ${bench.fitsInside ? 'badge-success' : 'badge-warning'}">
                    ${bench.fitsInside ? 'Fits Inside' : 'Standalone Only'}
                  </span>
                </div>
                <div class="bench-option-price">$${bench.price}</div>
                <div class="bench-option-type">${bench.type}</div>
                <a href="${bench.affiliateUrl}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">View</a>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  renderFlooringDetail(detail) {
    const flooring = detail.flooring;

    return `
      <div class="collapsible">
        <div class="collapsible-header">
          <h3>🏃 Flooring Recommendations (${flooring.totalAreaSqFt} sq ft coverage)</h3>
          <span class="collapsible-icon">▼</span>
        </div>
        <div class="collapsible-content">
          <div class="flooring-options">
            ${flooring.recommendations.map(opt => `
              <div class="flooring-card">
                <div class="flooring-header">
                  <h4>${opt.name}</h4>
                  <div class="flooring-cost">$${opt.totalCost.toLocaleString()}</div>
                </div>
                <div class="flooring-specs">
                  ${opt.tilesNeeded ? `<div>Tiles needed: ${opt.tilesNeeded}</div>` : ''}
                  ${opt.matsNeeded ? `<div>Mats needed: ${opt.matsNeeded}</div>` : ''}
                  <div>Coverage: ${opt.coverageSqFt} sq ft</div>
                </div>
                <div class="pros-cons">
                  <div class="pros">
                    <strong>Pros:</strong>
                    <ul>${opt.pros.map(p => `<li>${p}</li>`).join('')}</ul>
                  </div>
                  <div class="cons">
                    <strong>Cons:</strong>
                    <ul>${opt.cons.map(c => `<li>${c}</li>`).join('')}</ul>
                  </div>
                </div>
                <a href="${opt.affiliateUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Buy Now</a>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  renderAccessoriesDetail(detail) {
    const accessories = detail.accessories;

    if (accessories.length === 0) {
      return `
        <div class="collapsible">
          <div class="collapsible-header">
            <h3>🔧 Compatible Accessories</h3>
            <span class="collapsible-icon">▼</span>
          </div>
          <div class="collapsible-content">
            <p>No specific accessories listed for this rack.</p>
          </div>
        </div>
      `;
    }

    return `
      <div class="collapsible">
        <div class="collapsible-header">
          <h3>🔧 Compatible Accessories</h3>
          <span class="collapsible-icon">▼</span>
        </div>
        <div class="collapsible-content">
          <div class="accessories-grid">
            ${accessories.map(acc => `
              <div class="accessory-card">
                <div class="accessory-name">${acc.name}</div>
                <div class="accessory-price">$${acc.price}</div>
                <a href="${acc.affiliateUrl}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">View</a>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  renderBarbellPlatesDetail(detail) {
    const bp = detail.barbellPlates;

    return `
      <div class="collapsible">
        <div class="collapsible-header">
          <h3>🏋️ Barbell & Plate Options</h3>
          <span class="collapsible-icon">▼</span>
        </div>
        <div class="collapsible-content">
          <h4>Barbells</h4>
          <div class="barbell-grid">
            ${bp.barbells.map(b => `
              <div class="barbell-card">
                <div class="barbell-name">${b.name}</div>
                <div class="barbell-specs">
                  ${b.type} • ${b.tensileStrength?.toLocaleString()} PSI
                </div>
                <div class="barbell-price">$${b.price}</div>
                <a href="${b.affiliateUrl}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">View</a>
              </div>
            `).join('')}
          </div>

          <h4>Plates</h4>
          <div class="plates-grid">
            ${bp.plates.map(p => `
              <div class="plate-card">
                <div class="plate-name">${p.name}</div>
                <div class="plate-type">${p.type}</div>
                <div class="plate-price">$${typeof p.priceSample === 'object' ? JSON.stringify(p.priceSample) : p.priceSample}</div>
                <a href="${p.affiliateUrl}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">View</a>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  renderTotalCostDetail(detail) {
    const rack = detail.rack;
    const topBench = detail.benches[0];
    const flooring = detail.flooring.recommendations[0]; // Cheapest option
    const accessories = detail.accessories;

    const rackPrice = rack.details?.price_usd || 0;
    const benchPrice = topBench?.details?.price_usd || 0;
    const floorPrice = flooring?.totalCost || 0;
    const accessoryPrice = accessories.reduce((sum, a) => sum + a.price, 0);
    const total = rackPrice + benchPrice + floorPrice + accessoryPrice;

    return `
      <div class="collapsible">
        <div class="collapsible-header total-cost-header">
          <h3>💰 Estimated Total Build Cost</h3>
          <span class="collapsible-icon">▼</span>
        </div>
        <div class="collapsible-content">
          <div class="cost-breakdown">
            <div class="cost-row">
              <span>Rack: ${rack.equipmentName}</span>
              <span class="cost-value">$${rackPrice}</span>
            </div>
            <div class="cost-row">
              <span>Bench: ${topBench?.equipmentName || 'Not included'}</span>
              <span class="cost-value">$${benchPrice}</span>
            </div>
            <div class="cost-row">
              <span>Flooring: ${flooring?.name || 'Not included'}</span>
              <span class="cost-value">$${floorPrice}</span>
            </div>
            <div class="cost-row">
              <span>Accessories (${accessories.length} items)</span>
              <span class="cost-value">$${accessoryPrice}</span>
            </div>
            <div class="cost-row total-row">
              <span>Estimated Total</span>
              <span class="cost-value total-value">$${total.toLocaleString()}</span>
            </div>
          </div>
          <p class="cost-disclaimer">
            * Prices are approximate and may vary. Barbell and plates not included in total.
            <br>Shipping, tax, and installation not included.
          </p>
        </div>
      </div>
    `;
  }

  showDetailedView(rackId) {
    // Hide all detail sections
    document.querySelectorAll('.detail-section').forEach(el => {
      el.style.display = 'none';
    });

    // Show selected
    const target = document.getElementById(`detail-${rackId}`);
    if (target) {
      target.style.display = 'block';
      target.scrollIntoView({ behavior: 'smooth' });
    }

    // Switch to details tab
    this.switchTab('details');
  }

  switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Update tab panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.style.display = panel.id === `tab-${tabName}` ? 'block' : 'none';
    });
  }

  toggleCollapsible(header) {
    const content = header.nextElementSibling;
    const icon = header.querySelector('.collapsible-icon');
    const isOpen = content.style.display !== 'none';

    content.style.display = isOpen ? 'none' : 'block';
    icon.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
  }

  shareResults() {
    if (!this.currentResults) return;

    const space = this.currentResults.space;
    const bestRack = this.currentResults.summary.bestRack;

    const text = `Home Gym Fit Check Results:
Space: ${space.width}"W × ${space.depth}"D × ${space.ceilingHeight}"H
Best Rack: ${bestRack?.equipmentName || 'None fit'}
Score: ${bestRack?.score || 0}/100

Try it: [your-domain]/gym-fit-calculator`;

    if (navigator.share) {
      navigator.share({ title: 'Home Gym Fit Calculator Results', text });
    } else {
      navigator.clipboard.writeText(text).then(() => {
        alert('Results copied to clipboard!');
      });
    }
  }

  saveResults() {
    if (!this.currentResults) return;

    const data = JSON.stringify(this.currentResults, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `gym-fit-results-${Date.now()}.json`;
    a.click();

    URL.revokeObjectURL(url);
  }
}

// Initialize when DOM ready
document.addEventListener('DOMContentLoaded', () => {
  // Load equipment data first
  fetch('data/equipment_specs.json')
    .then(res => res.json())
    .then(data => {
      window.calculator = new GymFitCalculator(data);
      window.ui = new GymFitUI(window.calculator);
    })
    .catch(err => {
      console.error('Failed to load equipment data:', err);
      document.getElementById('error-message').innerHTML = 'Failed to load equipment database. Please refresh.';
      document.getElementById('error-message').style.display = 'block';
    });
});