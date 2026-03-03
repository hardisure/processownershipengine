/**
 * Module 1 Engine — Process-Based Job Analysis
 * 
 * Theory: APQC PCF mandates "1 L3 = 1 Accountable" as governance imperative.
 * ACI measures accountability concentration to prevent administrative burden.
 */

/**
 * Run all Module 1 analyses
 * @param {Array} processes - Process registry
 * @param {Array} ownership - Process ownership records
 * @param {Array} orgStructure - Organization structure
 * @returns {Object} Complete analysis results
 */
export function analyzeProcessOwnership(processes, ownership, orgStructure) {
    const totalL3 = processes.length;
    const allSubdits = [...new Set(orgStructure.map(o => o.subdit))];

    // Build accountability map: l3Id -> list of accountable subdits
    const accountabilityMap = {};
    ownership.forEach(o => {
        if (o.accountable) {
            if (!accountabilityMap[o.l3Id]) accountabilityMap[o.l3Id] = [];
            accountabilityMap[o.l3Id].push(o.subdit);
        }
    });

    // Detect issues
    const orphanProcesses = processes.filter(p => !accountabilityMap[p.id] || accountabilityMap[p.id].length === 0);
    const duplicateAccountable = processes.filter(p => accountabilityMap[p.id] && accountabilityMap[p.id].length > 1);
    const coveredProcesses = processes.filter(p => accountabilityMap[p.id] && accountabilityMap[p.id].length === 1);

    // Coverage
    const coveragePercent = totalL3 > 0 ? (coveredProcesses.length / totalL3) * 100 : 0;

    // Distribution per Subdit
    const distributionMap = {};
    allSubdits.forEach(s => { distributionMap[s] = 0; });
    ownership.forEach(o => {
        if (o.accountable && distributionMap[o.subdit] !== undefined) {
            distributionMap[o.subdit]++;
        }
    });

    const distribution = allSubdits.map(subdit => ({
        subdit,
        l3Count: distributionMap[subdit] || 0,
        percentage: totalL3 > 0 ? ((distributionMap[subdit] || 0) / totalL3) * 100 : 0
    })).sort((a, b) => b.l3Count - a.l3Count);

    // ACI (Accountability Concentration Index) - max share of any single subdit
    const maxL3Count = Math.max(...distribution.map(d => d.l3Count), 0);
    const aci = totalL3 > 0 ? (maxL3Count / totalL3) * 100 : 0;
    const aciSubdit = distribution.find(d => d.l3Count === maxL3Count)?.subdit || '';

    // ACI threshold
    let aciStatus = 'green';
    if (aci > 25) aciStatus = 'red';
    else if (aci >= 20) aciStatus = 'yellow';

    // Per-Direktorat aggregation
    const direktoratMap = {};
    orgStructure.forEach(o => {
        if (!direktoratMap[o.direktorat]) direktoratMap[o.direktorat] = new Set();
        direktoratMap[o.direktorat].add(o.subdit);
    });

    const direktoratDistribution = Object.entries(direktoratMap).map(([direktorat, subdits]) => {
        const l3Count = [...subdits].reduce((sum, s) => sum + (distributionMap[s] || 0), 0);
        return {
            direktorat,
            subdits: [...subdits],
            l3Count,
            percentage: totalL3 > 0 ? (l3Count / totalL3) * 100 : 0
        };
    }).sort((a, b) => b.l3Count - a.l3Count);

    return {
        totalL3,
        coveredCount: coveredProcesses.length,
        coveragePercent: Math.round(coveragePercent * 10) / 10,
        orphanProcesses,
        orphanCount: orphanProcesses.length,
        duplicateAccountable,
        duplicateCount: duplicateAccountable.length,
        distribution,
        direktoratDistribution,
        aci: Math.round(aci * 10) / 10,
        aciSubdit,
        aciStatus,
        accountabilityMap
    };
}

/**
 * Get validation alerts for the dashboard
 */
export function getValidationAlerts(analysis) {
    const alerts = [];

    if (analysis.orphanCount > 0) {
        alerts.push({
            type: 'error',
            icon: '⚠️',
            message: `${analysis.orphanCount} orphan process(es) detected — no Accountable assigned`,
            details: analysis.orphanProcesses.map(p => `${p.id}: ${p.l3}`)
        });
    }

    if (analysis.duplicateCount > 0) {
        alerts.push({
            type: 'warning',
            icon: '⚡',
            message: `${analysis.duplicateCount} process(es) with duplicate Accountable — only 1 A per L3 allowed`,
            details: analysis.duplicateAccountable.map(p => `${p.id}: ${p.l3}`)
        });
    }

    if (analysis.aciStatus === 'red') {
        alerts.push({
            type: 'error',
            icon: '🔴',
            message: `ACI is ${analysis.aci}% (>${25}%) — accountability bottleneck at ${analysis.aciSubdit}`
        });
    } else if (analysis.aciStatus === 'yellow') {
        alerts.push({
            type: 'warning',
            icon: '🟡',
            message: `ACI is ${analysis.aci}% (20-25%) — nearing bottleneck threshold at ${analysis.aciSubdit}`
        });
    }

    if (analysis.coveragePercent === 100 && analysis.duplicateCount === 0) {
        alerts.push({
            type: 'success',
            icon: '✅',
            message: 'All L3 processes have exactly 1 Accountable — governance structure is valid'
        });
    }

    return alerts;
}
