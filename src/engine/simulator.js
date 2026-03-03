/**
 * Module 4 Engine — Organizational Design Simulator
 * 
 * Clones current state, applies mutations, recalculates all metrics,
 * and computes deltas for before/after comparison.
 */

import { analyzeProcessOwnership } from './processAnalysis.js';
import { evaluateJobs } from './jobEvaluation.js';
import { analyzeWorkload } from './workloadAnalysis.js';

/**
 * Create a deep clone of the current data state
 */
export function cloneState(ownership, orgStructure) {
    return {
        ownership: JSON.parse(JSON.stringify(ownership)),
        orgStructure: JSON.parse(JSON.stringify(orgStructure))
    };
}

/**
 * Move L3 process from one Subdit to another
 */
export function moveProcess(ownership, l3Id, fromSubdit, toSubdit) {
    return ownership.map(o => {
        if (o.l3Id === l3Id && o.subdit === fromSubdit && o.accountable) {
            return { ...o, subdit: toSubdit };
        }
        return o;
    });
}

/**
 * Move multiple L3 processes
 */
export function moveProcesses(ownership, moves) {
    let result = [...ownership];
    moves.forEach(({ l3Id, fromSubdit, toSubdit }) => {
        result = moveProcess(result, l3Id, fromSubdit, toSubdit);
    });
    return result;
}

/**
 * Split a Subdit into two, distributing L3 processes
 * @param {Array} ownership
 * @param {Array} orgStructure
 * @param {string} sourceSubdit
 * @param {string} newSubditName
 * @param {Array} l3IdsToMove - L3 IDs to move to the new subdit
 * @param {string} newJabatan
 */
export function splitSubdit(ownership, orgStructure, sourceSubdit, newSubditName, l3IdsToMove, newJabatan = '') {
    // Find source org unit
    const sourceOrg = orgStructure.find(o => o.subdit === sourceSubdit);
    if (!sourceOrg) return { ownership, orgStructure };

    // Add new org unit
    const newOrg = {
        direktorat: sourceOrg.direktorat,
        subdit: newSubditName,
        jabatan: newJabatan || `Kepala ${newSubditName}`
    };
    const newOrgStructure = [...orgStructure, newOrg];

    // Move specified L3s to new subdit
    const newOwnership = ownership.map(o => {
        if (l3IdsToMove.includes(o.l3Id) && o.subdit === sourceSubdit) {
            return { ...o, subdit: newSubditName };
        }
        return o;
    });

    return { ownership: newOwnership, orgStructure: newOrgStructure };
}

/**
 * Merge two Subdits into one
 */
export function mergeSubdits(ownership, orgStructure, subditToKeep, subditToRemove) {
    // Move all L3s from removed subdit to kept subdit
    const newOwnership = ownership.map(o => {
        if (o.subdit === subditToRemove) {
            return { ...o, subdit: subditToKeep };
        }
        return o;
    });

    // Remove org unit
    const newOrgStructure = orgStructure.filter(o => o.subdit !== subditToRemove);

    return { ownership: newOwnership, orgStructure: newOrgStructure };
}

/**
 * Add a new empty Subdit
 */
export function addSubdit(orgStructure, direktorat, subditName, jabatan) {
    return [...orgStructure, {
        direktorat,
        subdit: subditName,
        jabatan: jabatan || `Kepala ${subditName}`
    }];
}

/**
 * Remove an empty Subdit (only if no L3 processes assigned)
 */
export function removeSubdit(ownership, orgStructure, subditName) {
    const hasProcesses = ownership.some(o => o.subdit === subditName && o.accountable);
    if (hasProcesses) return { ownership, orgStructure, error: 'Cannot remove Subdit with assigned processes' };

    return {
        ownership,
        orgStructure: orgStructure.filter(o => o.subdit !== subditName),
        error: null
    };
}

/**
 * Calculate full metrics for a given state
 */
export function calculateMetrics(processes, ownership, orgStructure, scoring, workloadData, weights) {
    const processAnalysis = analyzeProcessOwnership(processes, ownership, orgStructure);
    const jobEvaluation = evaluateJobs(ownership, scoring, weights, orgStructure);
    const workload = analyzeWorkload(ownership, workloadData, orgStructure);

    return { processAnalysis, jobEvaluation, workload };
}

/**
 * Compare before and after metrics
 */
export function compareMetrics(before, after) {
    const delta = (newVal, oldVal) => {
        if (oldVal === 0) return newVal > 0 ? 100 : 0;
        return Math.round(((newVal - oldVal) / oldVal) * 100 * 10) / 10;
    };

    // ACI comparison
    const aciDelta = delta(after.processAnalysis.aci, before.processAnalysis.aci);

    // Gini comparison
    const giniDelta = delta(after.workload.gini, before.workload.gini);

    // Per-subdit job size changes
    const beforeJobMap = {};
    before.jobEvaluation.forEach(j => { beforeJobMap[j.subdit] = j; });
    const afterJobMap = {};
    after.jobEvaluation.forEach(j => { afterJobMap[j.subdit] = j; });

    const allSubdits = new Set([
        ...Object.keys(beforeJobMap),
        ...Object.keys(afterJobMap)
    ]);

    const subditChanges = [...allSubdits].map(subdit => {
        const bj = beforeJobMap[subdit];
        const aj = afterJobMap[subdit];

        return {
            subdit,
            isNew: !bj,
            isRemoved: !aj,
            jobSizeBefore: bj?.jobSizeIndex || 0,
            jobSizeAfter: aj?.jobSizeIndex || 0,
            jobSizeDelta: delta(aj?.jobSizeIndex || 0, bj?.jobSizeIndex || 0),
            l3Before: bj?.l3Count || 0,
            l3After: aj?.l3Count || 0,
            loadBefore: 0,
            loadAfter: 0
        };
    });

    // Add workload data
    const beforeLoadMap = {};
    before.workload.results.forEach(w => { beforeLoadMap[w.subdit] = w; });
    const afterLoadMap = {};
    after.workload.results.forEach(w => { afterLoadMap[w.subdit] = w; });

    subditChanges.forEach(sc => {
        sc.loadBefore = beforeLoadMap[sc.subdit]?.loadIndex || 0;
        sc.loadAfter = afterLoadMap[sc.subdit]?.loadIndex || 0;
        sc.loadDelta = delta(sc.loadAfter, sc.loadBefore);
    });

    // Risk flags
    const risks = [];
    if (after.processAnalysis.aci > 25 && before.processAnalysis.aci <= 25) {
        risks.push({
            type: 'error',
            message: `New ACI bottleneck created: ${after.processAnalysis.aci}% at ${after.processAnalysis.aciSubdit}`
        });
    }
    if (after.processAnalysis.orphanCount > before.processAnalysis.orphanCount) {
        risks.push({
            type: 'error',
            message: `New orphan processes created: ${after.processAnalysis.orphanCount - before.processAnalysis.orphanCount} additional`
        });
    }
    if (after.workload.gini > before.workload.gini + 0.05) {
        risks.push({
            type: 'warning',
            message: `Workload inequality increased: Gini ${before.workload.gini} → ${after.workload.gini}`
        });
    }

    // Check for overloaded subdits
    subditChanges.forEach(sc => {
        if (sc.loadDelta > 50 && !sc.isNew) {
            risks.push({
                type: 'warning',
                message: `${sc.subdit} workload increased by ${sc.loadDelta}%`
            });
        }
    });

    return {
        aciDelta,
        giniDelta,
        aciBefore: before.processAnalysis.aci,
        aciAfter: after.processAnalysis.aci,
        giniBefore: before.workload.gini,
        giniAfter: after.workload.gini,
        orphansBefore: before.processAnalysis.orphanCount,
        orphansAfter: after.processAnalysis.orphanCount,
        subditChanges,
        risks
    };
}
