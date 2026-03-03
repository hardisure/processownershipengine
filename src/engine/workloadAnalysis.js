/**
 * Module 3 Engine — Workload Analysis
 * 
 * Level 1 (Relative Load): Load Index = Σ (Structural Weight × Volume Category)
 * Level 2 (Absolute Load): Load Hours = Σ (Standard Time × Volume per Month)
 * Gini Coefficient for distribution fairness
 */

/**
 * Calculate workload for all Subdits
 * @param {Array} ownership - Process ownership records
 * @param {Array} workloadData - Per-L3 workload data
 * @param {Array} orgStructure - Organization structure
 * @returns {Object} Workload analysis results
 */
export function analyzeWorkload(ownership, workloadData, orgStructure) {
    const accountableOwnership = ownership.filter(o => o.accountable);
    const workloadMap = {};
    workloadData.forEach(w => { workloadMap[w.l3Id] = w; });

    // Group by Subdit
    const subditL3Map = {};
    accountableOwnership.forEach(o => {
        if (!subditL3Map[o.subdit]) subditL3Map[o.subdit] = [];
        subditL3Map[o.subdit].push(o.l3Id);
    });

    // Get direktorat mapping
    const subditDirMap = {};
    orgStructure.forEach(o => {
        subditDirMap[o.subdit] = o.direktorat;
    });

    const results = Object.entries(subditL3Map).map(([subdit, l3Ids]) => {
        const workloads = l3Ids.map(id => workloadMap[id]).filter(Boolean);

        // Level 1: Load Index = Σ (Structural Weight × Volume Category)
        const loadIndex = workloads.reduce((sum, w) =>
            sum + (w.structuralWeight * w.volumeCategory), 0);

        // Level 2: Load Hours = Σ (Standard Time × Volume per Month)
        const loadHours = workloads.reduce((sum, w) =>
            sum + (w.standardTimeHours * w.volumePerMonth), 0);

        // Process-level detail
        const processDetails = workloads.map(w => ({
            l3Id: w.l3Id,
            loadContribution: w.structuralWeight * w.volumeCategory,
            hoursContribution: w.standardTimeHours * w.volumePerMonth,
            structuralWeight: w.structuralWeight,
            volumeCategory: w.volumeCategory
        }));

        return {
            subdit,
            direktorat: subditDirMap[subdit] || '',
            l3Count: l3Ids.length,
            loadIndex,
            loadHours: Math.round(loadHours * 10) / 10,
            processDetails
        };
    });

    // Sort by Load Index
    results.sort((a, b) => b.loadIndex - a.loadIndex);

    // Calculate Gini Coefficient
    const loadIndices = results.map(r => r.loadIndex);
    const gini = calculateGini(loadIndices);

    // Calculate overall stats
    const totalLoad = loadIndices.reduce((a, b) => a + b, 0);
    const avgLoad = loadIndices.length > 0 ? totalLoad / loadIndices.length : 0;
    const maxLoad = Math.max(...loadIndices, 0);
    const minLoad = Math.min(...loadIndices, 0);

    // Heatmap data per Direktorat
    const direktoratHeatmap = {};
    results.forEach(r => {
        if (!direktoratHeatmap[r.direktorat]) direktoratHeatmap[r.direktorat] = [];
        direktoratHeatmap[r.direktorat].push({
            subdit: r.subdit,
            loadIndex: r.loadIndex,
            loadHours: r.loadHours,
            intensity: maxLoad > 0 ? r.loadIndex / maxLoad : 0
        });
    });

    // Imbalance detection
    const imbalanceThreshold = avgLoad * 1.5;
    const overloaded = results.filter(r => r.loadIndex > imbalanceThreshold);
    const underloaded = results.filter(r => r.loadIndex < avgLoad * 0.5);

    return {
        results,
        gini: Math.round(gini * 1000) / 1000,
        totalLoad,
        avgLoad: Math.round(avgLoad * 10) / 10,
        maxLoad,
        minLoad,
        direktoratHeatmap,
        overloaded,
        underloaded,
        imbalanceDetected: overloaded.length > 0 || underloaded.length > 0
    };
}

/**
 * Calculate Gini Coefficient
 * Formula: G = (Σ|xi - xj|) / (2 * n² * mean)
 * Range: 0 (perfect equality) to 1 (maximum inequality)
 */
export function calculateGini(values) {
    if (values.length <= 1) return 0;

    const n = values.length;
    const mean = values.reduce((a, b) => a + b, 0) / n;
    if (mean === 0) return 0;

    // Sort ascending
    const sorted = [...values].sort((a, b) => a - b);

    let sumNumerator = 0;
    for (let i = 0; i < n; i++) {
        sumNumerator += (2 * (i + 1) - n - 1) * sorted[i];
    }

    return sumNumerator / (n * n * mean);
}

/**
 * Get intensity level for heatmap coloring (1-7)
 */
export function getHeatLevel(value, max) {
    if (max === 0) return 1;
    const ratio = value / max;
    if (ratio <= 0.15) return 1;
    if (ratio <= 0.3) return 2;
    if (ratio <= 0.45) return 3;
    if (ratio <= 0.6) return 4;
    if (ratio <= 0.75) return 5;
    if (ratio <= 0.9) return 6;
    return 7;
}
