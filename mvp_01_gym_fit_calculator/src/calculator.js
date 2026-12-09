/**
 * Home Gym Fit Calculator - Core Logic
 * Determines if equipment fits in a given space with proper clearances
 * All measurements in inches
 */

class GymFitCalculator {
  constructor(equipmentData) {
    this.equipment = equipmentData;
    this.results = [];
  }

  /**
   * Calculate if a rack fits in the given space
   * @param {Object} space - User's space dimensions
   * @param {Object} rack - Rack equipment object
   * @returns {Object} Fit result with details
   */
  checkRackFit(space, rack) {
    const result = {
      equipmentId: rack.id,
      equipmentName: `${rack.brand} ${rack.model}`,
      equipmentType: 'rack',
      fits: false,
      score: 0,
      issues: [],
      warnings: [],
      clearances: {},
      requiredSpace: {},
      affiliateUrl: rack.affiliate_url || rack.url
    };

    // Calculate required space with clearances
    const reqWidth = rack.dimensions.footprint_width +
      (rack.required_clearances.sides * 2);
    const reqDepth = rack.dimensions.footprint_depth +
      rack.required_clearances.front +
      rack.required_clearances.back;
    const reqHeight = rack.dimensions.height +
      rack.required_clearances.above_rack;

    result.requiredSpace = {
      width: reqWidth,
      depth: reqDepth,
      height: reqHeight,
      footprintWidth: rack.dimensions.footprint_width,
      footprintDepth: rack.dimensions.footprint_depth
    };

    result.clearances = { ...rack.required_clearances };

    // Check width
    if (space.width >= reqWidth) {
      result.score += 30;
    } else {
      result.issues.push(`Width: Need ${reqWidth}" (rack ${rack.dimensions.footprint_width}" + ${rack.required_clearances.sides * 2}" clearances), have ${space.width}"`);
    }

    // Check depth
    if (space.depth >= reqDepth) {
      result.score += 30;
    } else {
      result.issues.push(`Depth: Need ${reqDepth}" (rack ${rack.dimensions.footprint_depth}" + ${rack.required_clearances.front}" front + ${rack.required_clearances.back}" back), have ${space.depth}"`);
    }

    // Check height
    if (space.ceilingHeight >= reqHeight) {
      result.score += 25;
    } else {
      result.issues.push(`Height: Need ${reqHeight}" (rack ${rack.dimensions.height}" + ${rack.required_clearances.above_rack}" above), have ${space.ceilingHeight}" ceiling`);
    }

    // Check for pull-up bar clearance
    if (space.ceilingHeight >= this.equipment.ceilingHeight.minimumForPullups) {
      result.score += 10;
    } else if (rack.dimensions.height > space.ceilingHeight - 6) {
      result.warnings.push(`Pull-ups may be tight: ceiling ${space.ceilingHeight}" vs recommended ${this.equipment.ceilingHeight.minimumForPullups}" minimum`);
    }

    // Check for overhead press clearance
    if (space.ceilingHeight >= this.equipment.ceilingHeight.minimumForOverheadPress) {
      result.score += 5;
    } else {
      result.warnings.push(`Overhead press may be limited: ceiling ${space.ceilingHeight}" vs recommended ${this.equipment.ceilingHeight.minimumForOverheadPress}"`);
    }

    // Determine overall fit
    result.fits = result.issues.length === 0;

    // Bonus scoring for good fit
    if (result.fits) {
      const widthMargin = space.width - reqWidth;
      const depthMargin = space.depth - reqDepth;
      const heightMargin = space.ceilingHeight - reqHeight;

      if (widthMargin >= 24) result.score += 10;
      else if (widthMargin >= 12) result.score += 5;

      if (depthMargin >= 24) result.score += 10;
      else if (depthMargin >= 12) result.score += 5;

      if (heightMargin >= 12) result.score += 5;
    }

    return result;
  }

  /**
   * Check if a bench fits (inside rack or standalone)
   * @param {Object} space - User's space
   * @param {Object} bench - Bench equipment object
   * @param {Object} rackResult - Optional rack fit result for inside-rack check
   * @returns {Object} Fit result
   */
  checkBenchFit(space, bench, rackResult = null) {
    const result = {
      equipmentId: bench.id,
      equipmentName: `${bench.brand} ${bench.model}`,
      equipmentType: 'bench',
      fits: false,
      score: 0,
      issues: [],
      warnings: [],
      placement: rackResult ? 'inside_rack' : 'standalone',
      affiliateUrl: bench.affiliate_url || bench.url
    };

    // If placing inside rack, check rack interior dimensions
    if (rackResult && rackResult.fits) {
      const rack = this.equipment.racks.find(r => r.id === rackResult.equipmentId);
      if (rack) {
        // Interior width between uprights (approx upright_size * 2 = 6" less than footprint)
        const interiorWidth = rack.dimensions.footprint_width - 6; // 3x3 uprights
        const interiorDepth = rack.dimensions.footprint_depth - 4; // J-cup clearance

        if (bench.dimensions.length <= interiorDepth && bench.dimensions.width <= interiorWidth) {
          result.fits = true;
          result.score = 80;
          result.placement = 'inside_rack';
        } else {
          result.issues.push(`Bench ${bench.dimensions.length}"L x ${bench.dimensions.width}"W doesn't fit inside rack interior (~${interiorDepth}"D x ${interiorWidth}"W)`);
          result.placement = 'outside_rack';
        }
      }
    }

    // Standalone check
    if (!result.fits || result.placement === 'outside_rack') {
      result.placement = 'standalone';
      const reqWidth = bench.dimensions.width + 24; // 12" each side for dumbbell work
      const reqDepth = bench.dimensions.length + 12; // 12" at head/foot

      if (space.width >= reqWidth && space.depth >= reqDepth) {
        result.fits = true;
        result.score = 70;
      } else {
        result.issues.push(`Standalone: Need ${reqWidth}"W x ${reqDepth}"D, have ${space.width}"W x ${space.depth}"D`);
      }
    }

    return result;
  }

  /**
   * Check flooring requirements
   * @param {Object} space - User's space
   * @param {Object} rackResult - Rack fit result for footprint
   * @returns {Object} Flooring recommendations
   */
  checkFlooring(space, rackResult) {
    const results = [];
    const rackFootprint = rackResult ? {
      width: rackResult.requiredSpace.footprintWidth,
      depth: rackResult.requiredSpace.footprintDepth
    } : { width: 0, depth: 0 };

    // Calculate area to cover (rack footprint + 2ft border)
    const coverWidth = Math.max(space.width, rackFootprint.width + 48);
    const coverDepth = Math.max(space.depth, rackFootprint.depth + 48);
    const totalSqFt = (coverWidth * coverDepth) / 144;

    // Rogue rubber tiles (24x24")
    const tileArea = 4; // sq ft per tile
    const tilesNeeded = Math.ceil(totalSqFt / tileArea);
    const tileCost = tilesNeeded * this.equipment.flooring[0].price_per_tile_usd;

    results.push({
      id: 'rogue_tiles',
      name: 'Rogue Rubber Gym Tiles 3/4"',
      type: 'interlocking_tile',
      tilesNeeded,
      coverageSqFt: tilesNeeded * tileArea,
      totalCost: tileCost,
      pros: ['Precise fit, easy to replace single tiles', 'Non-porous, easy to clean', 'Made in USA'],
      cons: ['Higher cost per sq ft', 'More tiles to install'],
      affiliateUrl: this.equipment.flooring[0].affiliate_url
    });

    // Horse stall mats (48x72")
    const matArea = 24; // sq ft per mat
    const matsNeeded = Math.ceil(totalSqFt / matArea);
    const matCost = matsNeeded * this.equipment.flooring[1].price_per_mat_usd;

    results.push({
      id: 'stall_mats',
      name: 'Horse Stall Mats 3/4" (4x6 ft)',
      type: 'roll_mat',
      matsNeeded,
      coverageSqFt: matsNeeded * matArea,
      totalCost: matCost,
      pros: ['~70% cheaper per sq ft', 'Fewer pieces to install', 'Same 3/4" protection'],
      cons: ['Heavy (95 lbs each) - needs 2 people', 'May have odor initially', 'Texture less consistent'],
      affiliateUrl: this.equipment.flooring[1].affiliate_url
    });

    // Platform option if doing Olympic lifting
    results.push({
      id: 'oly_platform',
      name: 'Rogue Olympic Lifting Platform 8x8',
      type: 'platform',
      needed: true,
      totalCost: this.equipment.flooring[2].price_usd,
      pros: ['Meets IWF specs', 'Protects floor and barbell', 'Dedicated lifting zone'],
      cons: ['Expensive', 'Fixed 8x8 size'],
      affiliateUrl: this.equipment.flooring[2].affiliate_url
    });

    return {
      totalAreaSqFt: Math.round(totalSqFt),
      recommendations: results
    };
  }

  /**
   * Find compatible accessories for a rack
   * @param {string} rackId - Rack equipment ID
   * @returns {Array} Compatible accessories
   */
  getCompatibleAccessories(rackId) {
    const rack = this.equipment.racks.find(r => r.id === rackId);
    if (!rack || !rack.compatible_accessories) return [];

    return rack.compatible_accessories.map(accessoryId => {
      const accessory = this.equipment.accessories.find(a => a.id === accessoryId);
      return accessory ? {
        id: accessory.id,
        name: `${accessory.brand} ${accessory.model}`,
        price: accessory.price_usd,
        affiliateUrl: accessory.affiliate_url
      } : null;
    }).filter(Boolean);
  }

  /**
   * Find compatible benches for a rack
   * @param {string} rackId - Rack equipment ID
   * @returns {Array} Compatible benches
   */
  getCompatibleBenches(rackId) {
    const rack = this.equipment.racks.find(r => r.id === rackId);
    if (!rack) return [];

    return this.equipment.benches.map(bench => {
      const interiorWidth = rack.dimensions.footprint_width - 6;
      const interiorDepth = rack.dimensions.footprint_depth - 4;
      const fitsInside = bench.dimensions.length <= interiorDepth &&
                         bench.dimensions.width <= interiorWidth;

      return {
        id: bench.id,
        name: `${bench.brand} ${bench.model}`,
        type: bench.type,
        price: bench.price_usd,
        fitsInside,
        affiliateUrl: bench.affiliate_url
      };
    });
  }

  /**
   * Find compatible barbells and plates
   * @returns {Object} Barbell and plate options
   */
  getBarbellAndPlateOptions() {
    return {
      barbells: this.equipment.barbells.map(b => ({
        id: b.id,
        name: `${b.brand} ${b.model}`,
        type: b.type,
        price: b.price_usd,
        tensileStrength: b.tensile_strength_psi,
        affiliateUrl: b.affiliate_url
      })),
      plates: this.equipment.plates.map(p => ({
        id: p.id,
        name: `${p.brand} ${p.model}`,
        type: p.type,
        priceSample: p.price_per_pair_usd || p.price_per_lb_usd,
        affiliateUrl: p.affiliate_url
      }))
    };
  }

  /**
   * Run complete analysis for a user's space
   * @param {Object} space - User space dimensions
   * @returns {Object} Complete analysis results
   */
  analyze(space) {
    // Validate input
    if (!space.width || !space.depth || !space.ceilingHeight) {
      throw new Error('Space must have width, depth, and ceilingHeight in inches');
    }

    // Check all racks
    const rackResults = this.equipment.racks.map(rack =>
      this.checkRackFit(space, rack)
    ).sort((a, b) => b.score - a.score);

    // For top 3 racks, check benches, flooring, accessories
    const topRacks = rackResults.slice(0, 3);
    const detailedResults = topRacks.map(rackResult => {
      const benchResults = this.equipment.benches.map(bench =>
        this.checkBenchFit(space, bench, rackResult)
      ).sort((a, b) => b.score - a.score);

      const flooring = this.checkFlooring(space, rackResult);
      const accessories = this.getCompatibleAccessories(rackResult.equipmentId);
      const benches = this.getCompatibleBenches(rackResult.equipmentId);
      const barbellPlates = this.getBarbellAndPlateOptions();

      return {
        rack: rackResult,
        benches: benchResults,
        flooring,
        accessories,
        benchOptions: benches,
        barbellPlates
      };
    });

    return {
      space,
      timestamp: new Date().toISOString(),
      rackResults,
      detailedResults,
      summary: {
        totalRacksChecked: this.equipment.racks.length,
        racksThatFit: rackResults.filter(r => r.fits).length,
        bestRack: rackResults[0] || null,
        bestScore: rackResults[0]?.score || 0
      }
    };
  }
}

// Export for both Node and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GymFitCalculator };
}