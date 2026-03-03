/**
 * Module 2 Engine — Job Evaluation v2.0 (Intensity-Normalized Multiplicative Causal Model)
 * 
 * PHILOSOPHICAL DECLARATION:
 * "Job Size adalah ukuran eksposur sistemik dan kapasitas transformasional
 *  yang diemban oleh suatu peran terhadap kelangsungan dan nilai organisasi."
 * 
 * Job Size BUKAN ukuran posisi struktural, BUKAN ukuran jumlah bawahan,
 * dan BUKAN ukuran volume kerja operasional.
 * 
 * MODEL v2.0: Intensity-Normalized Multiplicative Causal (BUKAN Aditif, BUKAN Σ-Dominant)
 *
 *   PARADIGM SHIFT (v1 → v2):
 *   Model v1 menggunakan penjumlahan (Σ) per L3 → jumlah proses mendominasi skor.
 *   Model v2 menggunakan rata-rata (AVG) per L3 + bonus skala terkendali (√n, log₂).
 *   Ini memisahkan KUALITAS (intensitas proses) dari KUANTITAS (volume proses).
 *
 *   Stage 1 — Capital Formation:  KH = AVG(Domain × RegI × Spec)
 *   Stage 2 — Cognitive Transform: PS = AVG(Cmplx) × AVG(Interdep) × √n → PS_eff = PS × √(KH_norm)
 *   Stage 3 — Risk Exposure:      AC = AVG(FtA × Strat × Risk × SysExp) × log₂(n+1)
 *   Stage 4 — Systemic Impact:    JobSize = KH^α × PS_eff^β × AC^γ
 * 
 * CONSTRAINTS:
 *   - NO additive (KH + PS + AC) model
 *   - NO volume-dominant aggregation Σ(...) — PERMANENTLY DEPRECATED
 *   - NO sore-thumbing or forced pyramid
 *   - NO political correction (specialist > manager is valid)
 *   - Calibration ONLY via outlier detection + statistical sanity check
 */

/**
 * Calculate Job Evaluation for all Subdits using Multiplicative Causal Model
 * @param {Array} ownership - Process ownership records
 * @param {Array} scoring - Per-L3 scoring data
 * @param {Object} exponents - { alpha, beta, gamma } for KH^α × PS^β × AC^γ
 * @param {Array} orgStructure - Organization structure
 * @returns {Array} Job evaluation results per Subdit
 */
export function evaluateJobs(ownership, scoring, exponents, orgStructure) {
    const accountableOwnership = ownership.filter(o => o.accountable);
    const scoringMap = {};
    scoring.forEach(s => { scoringMap[s.l3Id] = s; });

    // Backward compatibility: convert legacy weights to exponents
    const exp = normalizeExponents(exponents);

    // Group L3 by Subdit
    const subditL3Map = {};
    accountableOwnership.forEach(o => {
        if (!subditL3Map[o.subdit]) subditL3Map[o.subdit] = [];
        subditL3Map[o.subdit].push(o.l3Id);
    });

    // Get direktorat for each subdit
    const subditDirMap = {};
    orgStructure.forEach(o => {
        subditDirMap[o.subdit] = o.direktorat;
    });

    // === STAGE 1: Calculate raw KH for all subdits first (needed for normalization) ===
    const rawData = {};
    Object.entries(subditL3Map).forEach(([subdit, l3Ids]) => {
        const scores = l3Ids.map(id => scoringMap[id]).filter(Boolean);
        rawData[subdit] = {
            l3Ids,
            scores,
            khRaw: calculateKnowHow(scores),
            psRaw: calculateProblemSolvingRaw(scores),
            acRaw: calculateAccountability(scores)
        };
    });

    // Get max KH for normalization across all subdits
    const allKH = Object.values(rawData).map(d => d.khRaw);
    const maxKH = Math.max(...allKH, 1);

    // === STAGE 2-4: Calculate effective scores and final Job Size Index ===
    const results = Object.entries(rawData).map(([subdit, data]) => {
        if (data.scores.length === 0) {
            return createEmptyResult(subdit, subditDirMap[subdit], data.l3Ids.length);
        }

        const kh = data.khRaw;

        // Stage 2: Cognitive Transformation — PS_effective = PS_raw × √(KH/KH_max)
        const khNormalized = maxKH > 0 ? kh / maxKH : 0;
        const psEffective = data.psRaw * Math.sqrt(khNormalized);

        // Stage 3: Delegated Risk Exposure (already computed with Agency Theory)
        const ac = data.acRaw;

        // Stage 4: Systemic Impact Index = KH^α × PS_eff^β × AC^γ
        const jobSizeIndex = calculateSystemicImpact(kh, psEffective, ac, exp);

        // Job Profile (diagnostic only, NOT for political correction)
        const profile = determineJobProfile(psEffective, ac);

        return {
            subdit,
            direktorat: subditDirMap[subdit] || '',
            l3Count: data.l3Ids.length,
            knowHowScore: round(kh),
            problemSolvingRaw: round(data.psRaw),
            problemSolvingEffective: round(psEffective),
            accountabilityScore: round(ac),
            jobSizeIndex: round(jobSizeIndex),
            profile,
            khNormalized: round(khNormalized, 4),
            scores: {
                raw: { knowHow: kh, problemSolvingRaw: data.psRaw, problemSolvingEffective: psEffective, accountability: ac },
                normalized: normalizeScores(kh, psEffective, ac)
            },
            stageBreakdown: {
                stage1_capitalFormation: round(kh),
                stage2_cognitiveTransformation: round(psEffective),
                stage2_sqrtModifier: round(Math.sqrt(khNormalized), 4),
                stage3_delegatedRiskExposure: round(ac),
                stage4_systemicImpact: round(jobSizeIndex)
            }
        };
    });

    // Sort by Job Size Index descending — NO sore-thumbing
    results.sort((a, b) => b.jobSizeIndex - a.jobSizeIndex);
    results.forEach((r, i) => { r.rank = i + 1; });

    return results;
}


// ============================================================
// STAGE 1 — Capital Formation (Know-How)
// ============================================================
/**
 * KH represents accumulated human capital depth, NOT volume.
 *   - Technical knowledge (specializationLevel)
 *   - Integrating/managerial knowledge (domainCount)
 *   - Human relations capability (regulatoryIntensity)
 * 
 * v2.0: KH = AVG(domainCount × regulatoryIntensity × specializationLevel)
 *       = Σ(Domain_i × RegI_i × Spec_i) / n
 * 
 * RATIONALE: Mengukur kedalaman modal manusia rata-rata,
 *            bukan total akumulasi volume proses.
 * 
 * DEPRECATED: KH = Σ(...) — causes volume bias
 */
function calculateKnowHow(scores) {
    if (scores.length === 0) return 0;
    const total = scores.reduce((sum, s) =>
        sum + ((s.domainCount || 1) * (s.regulatoryIntensity || 1) * (s.specializationLevel || 1)), 0);
    return total / scores.length;
}


// ============================================================
// STAGE 2 — Cognitive Transformation (Problem Solving)
// ============================================================
/**
 * v2.0: PS_raw = AVG(complexityScore) × AVG(interdependencyCount) × √n
 * 
 * PS is NOT independent. "You think with what you know."
 * PS_effective = PS_raw × √(KH_normalized)
 * Applied in evaluateJobs() after cross-subdit KH normalization.
 * 
 * RATIONALE:
 *   Intensitas kognitif (AVG complexity × AVG interdep) = faktor utama.
 *   √n = bonus skala terkendali — jumlah proses TIDAK tumbuh linear.
 *   Contoh: 4 proses → bonus 2×, 16 proses → bonus 4× (bukan 4× vs 16×)
 * 
 * DEPRECATED: PS = AVG(Cmplx) × Σ(Interdep) — Σ causes volume bias
 */
function calculateProblemSolvingRaw(scores) {
    if (scores.length === 0) return 0;
    const n = scores.length;
    const avgComplexity = scores.reduce((sum, s) => sum + (s.complexityScore || 1), 0) / n;
    const avgInterdependency = scores.reduce((sum, s) => sum + (s.interdependencyCount || 0), 0) / n;
    return avgComplexity * avgInterdependency * Math.sqrt(n);
}


// ============================================================
// STAGE 3 — Delegated Risk Exposure (Accountability)
// ============================================================
/**
 * v2.0: AC = AVG(FtA × Strat × Risk × SysExp) × log₂(n+1)
 *       = [Σ(FtA_i × Strat_i × Risk_i × SysExp_i) / n] × log₂(n+1)
 * 
 * freedomToAct = Agency Theory multiplier (without FtA, no delegated agency)
 * SystemicExposure = MAX(financialSens, regulatoryExp_norm, reputationalRisk_norm, esgImpact_norm)
 * 
 * RATIONALE:
 *   AVG(...) = intensitas rata-rata delegasi risiko (inti perhitungan).
 *   log₂(n+1) = penguatan eksposur logaritmik dari jumlah proses.
 *   Contoh: 3 proses → bonus 2×, 7 proses → bonus 3×, 15 proses → bonus 4×
 *   Ini mencegah dominasi volume sambil mengakui bahwa mengelola lebih banyak
 *   proses does increase systemic exposure, just not linearly.
 * 
 * DEPRECATED: AC = Σ(FtA × ...) — causes volume bias & multicollinearity
 */
function calculateAccountability(scores) {
    if (scores.length === 0) return 0;
    const n = scores.length;

    const totalPerProcess = scores.reduce((sum, s) => {
        const fta = s.freedomToAct || 3; // default moderate
        const stratImpact = s.strategicImpact || 1;
        const riskExp = s.riskExposure || 1;

        // Systemic Exposure Scale (4 dimensions, normalized to 0-1)
        const financialSens = s.financialSensitivity || 0.5;
        const regulatoryExp = ((s.regulatoryExposure || s.regulatoryIntensity || 1) - 1) / 4;
        const reputationalRisk = ((s.reputationalRisk || 1) - 1) / 4;
        const esgImpact = ((s.esgImpact || 1) - 1) / 4;

        // MAX aggregation prevents under-valuation of roles like DPO, AI Architect, ESG Director
        const systemicExposure = Math.max(financialSens, regulatoryExp, reputationalRisk, esgImpact);

        return sum + (fta * stratImpact * riskExp * systemicExposure);
    }, 0);

    const avgPerProcess = totalPerProcess / n;
    return avgPerProcess * Math.log2(n + 1);
}


// ============================================================
// STAGE 4 — Systemic Impact Index (Final Calculation)
// ============================================================
/**
 * JobSize = KH^α × PS_effective^β × AC^γ
 * 
 * α, β, γ ∈ [0.3, 0.4] — controls sensitivity, prevents score explosion
 * 
 * Logic:
 *   Without KH → PS is meaningless
 *   Without PS → KH is passive
 *   Without AC → no organizational impact
 */
function calculateSystemicImpact(kh, psEff, ac, exp) {
    // Guard: if any factor is 0, the entire product collapses (by design)
    if (kh <= 0 || psEff <= 0 || ac <= 0) return 0;

    return Math.pow(kh, exp.alpha) *
        Math.pow(psEff, exp.beta) *
        Math.pow(ac, exp.gamma);
}


// ============================================================
// Job Profile — DIAGNOSTIC ONLY (not for political correction)
// ============================================================
/**
 * Profile indicates direction of competence, NOT hierarchy position.
 * If Down Profile extreme on governance role → re-evaluate Systemic Exposure, NOT lower PS.
 */
function determineJobProfile(psEffective, ac) {
    if (psEffective <= 0 && ac <= 0) return 'N/A';
    const ratio = psEffective > 0 ? ac / psEffective : 1;
    if (ratio > 1.15) return 'Up (Action-Oriented)';
    if (ratio < 0.85) return 'Down (Thinking-Oriented)';
    return 'Level (Balanced)';
}


// ============================================================
// ROBUSTNESS TESTS (4 mandatory before finalization)
// ============================================================

/**
 * 1. Sensitivity Test — Ranking stability when α, β, γ change ±10%
 */
export function sensitivityTest(ownership, scoring, exponents, orgStructure) {
    const exp = normalizeExponents(exponents);
    const baseResults = evaluateJobs(ownership, scoring, exp, orgStructure);
    const baseRanking = baseResults.map(r => r.subdit);

    const variations = [
        { alpha: exp.alpha * 1.1, beta: exp.beta, gamma: exp.gamma },
        { alpha: exp.alpha * 0.9, beta: exp.beta, gamma: exp.gamma },
        { alpha: exp.alpha, beta: exp.beta * 1.1, gamma: exp.gamma },
        { alpha: exp.alpha, beta: exp.beta * 0.9, gamma: exp.gamma },
        { alpha: exp.alpha, beta: exp.beta, gamma: exp.gamma * 1.1 },
        { alpha: exp.alpha, beta: exp.beta, gamma: exp.gamma * 0.9 },
    ];

    const results = variations.map((varExp, i) => {
        const varResults = evaluateJobs(ownership, scoring, varExp, orgStructure);
        const varRanking = varResults.map(r => r.subdit);
        const rankChanges = baseRanking.reduce((count, subdit, idx) => {
            const newIdx = varRanking.indexOf(subdit);
            return count + Math.abs(idx - newIdx);
        }, 0);
        const maxChanges = baseRanking.length * (baseRanking.length - 1) / 2;
        const stability = 1 - (rankChanges / (maxChanges || 1));

        const paramNames = ['α+10%', 'α-10%', 'β+10%', 'β-10%', 'γ+10%', 'γ-10%'];
        return {
            variation: paramNames[i],
            exponents: varExp,
            rankChanges,
            stability: round(stability * 100, 1),
            status: stability >= 0.8 ? 'PASS' : stability >= 0.6 ? 'WARNING' : 'FAIL'
        };
    });

    const avgStability = results.reduce((s, r) => s + r.stability, 0) / results.length;
    return {
        results,
        avgStability: round(avgStability, 1),
        overallStatus: avgStability >= 80 ? 'PASS' : avgStability >= 60 ? 'WARNING' : 'FAIL'
    };
}

/**
 * 2. Extreme Scenario Simulation — Stress test for rare/high specialization roles
 */
export function extremeScenarioTest(ownership, scoring, exponents, orgStructure) {
    const exp = normalizeExponents(exponents);
    const baseResults = evaluateJobs(ownership, scoring, exp, orgStructure);

    // Find extreme subdits
    const maxJobSize = Math.max(...baseResults.map(r => r.jobSizeIndex), 1);
    const minJobSize = Math.min(...baseResults.filter(r => r.jobSizeIndex > 0).map(r => r.jobSizeIndex), 0);
    const range = maxJobSize - minJobSize;

    const extremeSubdits = baseResults.filter(r => {
        const zScore = range > 0 ? (r.jobSizeIndex - (maxJobSize + minJobSize) / 2) / (range / 2) : 0;
        return Math.abs(zScore) > 1.5;
    });

    // Check for score explosion
    const explosionCheck = baseResults.some(r => r.jobSizeIndex > maxJobSize * 5);

    return {
        extremeSubdits: extremeSubdits.map(r => ({
            subdit: r.subdit,
            jobSize: r.jobSizeIndex,
            zScore: round(range > 0 ? (r.jobSizeIndex - (maxJobSize + minJobSize) / 2) / (range / 2) : 0, 2)
        })),
        maxMinRatio: round(minJobSize > 0 ? maxJobSize / minJobSize : maxJobSize, 2),
        explosionDetected: explosionCheck,
        status: !explosionCheck && (minJobSize > 0 ? maxJobSize / minJobSize : maxJobSize) < 100 ? 'PASS' : 'WARNING'
    };
}

/**
 * 3. Correlation / Multicollinearity Test
 * Ensures Risk Exposure doesn't duplicate Specialization
 */
export function correlationTest(ownership, scoring, exponents, orgStructure) {
    const results = evaluateJobs(ownership, scoring, exponents, orgStructure);
    if (results.length < 3) return { correlations: [], status: 'INSUFFICIENT_DATA' };

    const khs = results.map(r => r.knowHowScore);
    const pss = results.map(r => r.problemSolvingEffective);
    const acs = results.map(r => r.accountabilityScore);

    const corr_kh_ps = pearsonCorrelation(khs, pss);
    const corr_kh_ac = pearsonCorrelation(khs, acs);
    const corr_ps_ac = pearsonCorrelation(pss, acs);

    const correlations = [
        { pair: 'KH ↔ PS_eff', value: round(corr_kh_ps, 3), note: 'Expected moderate (PS depends on KH via √)' },
        { pair: 'KH ↔ AC', value: round(corr_kh_ac, 3), note: 'Should be low-moderate (independent constructs)' },
        { pair: 'PS_eff ↔ AC', value: round(corr_ps_ac, 3), note: 'Should be low-moderate' }
    ];

    const maxCorr = Math.max(Math.abs(corr_kh_ac), Math.abs(corr_ps_ac));
    return {
        correlations,
        multicollinearityRisk: maxCorr > 0.85 ? 'HIGH' : maxCorr > 0.7 ? 'MODERATE' : 'LOW',
        status: maxCorr <= 0.85 ? 'PASS' : 'WARNING'
    };
}

/**
 * 4. Distribution Analysis — Log-normality check
 */
export function distributionTest(ownership, scoring, exponents, orgStructure) {
    const results = evaluateJobs(ownership, scoring, exponents, orgStructure);
    const indices = results.filter(r => r.jobSizeIndex > 0).map(r => r.jobSizeIndex);
    if (indices.length < 3) return { status: 'INSUFFICIENT_DATA' };

    const logIndices = indices.map(v => Math.log(v));
    const mean = logIndices.reduce((a, b) => a + b) / logIndices.length;
    const variance = logIndices.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / logIndices.length;
    const stdDev = Math.sqrt(variance);

    // Jarque-Bera approximation
    const n = logIndices.length;
    const skewness = logIndices.reduce((s, v) => s + Math.pow((v - mean) / stdDev, 3), 0) / n;
    const kurtosis = logIndices.reduce((s, v) => s + Math.pow((v - mean) / stdDev, 4), 0) / n - 3;
    const jb = n / 6 * (Math.pow(skewness, 2) + Math.pow(kurtosis, 2) / 4);

    return {
        sampleSize: n,
        logMean: round(mean, 3),
        logStdDev: round(stdDev, 3),
        skewness: round(skewness, 3),
        kurtosis: round(kurtosis, 3),
        jarqueBera: round(jb, 3),
        isLogNormal: jb < 5.99, // p > 0.05 at df=2
        status: jb < 5.99 ? 'PASS' : 'WARNING',
        interpretation: jb < 5.99
            ? 'Distribusi Job Size mendekati log-normal — model stabil'
            : 'Distribusi menyimpang dari log-normal — perlu review exponent'
    };
}


// ============================================================
// UTILITY FUNCTIONS
// ============================================================

function normalizeExponents(input) {
    // Backward compatibility: convert old weights format to exponents
    if (input && input.knowHow !== undefined) {
        return {
            alpha: input.knowHow > 0 && input.knowHow <= 1 ? 0.35 : (input.alpha || 0.35),
            beta: input.problemSolving > 0 && input.problemSolving <= 1 ? 0.35 : (input.beta || 0.35),
            gamma: input.accountability > 0 && input.accountability <= 1 ? 0.30 : (input.gamma || 0.30)
        };
    }
    return {
        alpha: input?.alpha || 0.35,
        beta: input?.beta || 0.35,
        gamma: input?.gamma || 0.30
    };
}

function normalizeScores(kh, ps, ac) {
    const max = Math.max(kh, ps, ac, 1);
    return {
        knowHow: Math.round((kh / max) * 100),
        problemSolving: Math.round((ps / max) * 100),
        accountability: Math.round((ac / max) * 100)
    };
}

function createEmptyResult(subdit, direktorat, l3Count) {
    return {
        subdit,
        direktorat: direktorat || '',
        l3Count,
        knowHowScore: 0,
        problemSolvingRaw: 0,
        problemSolvingEffective: 0,
        accountabilityScore: 0,
        jobSizeIndex: 0,
        profile: 'N/A',
        khNormalized: 0,
        scores: { raw: {}, normalized: {} },
        stageBreakdown: {}
    };
}

function round(val, decimals = 2) {
    const factor = Math.pow(10, decimals);
    return Math.round(val * factor) / factor;
}

function pearsonCorrelation(x, y) {
    const n = x.length;
    if (n <= 1) return 0;
    const meanX = x.reduce((a, b) => a + b) / n;
    const meanY = y.reduce((a, b) => a + b) / n;
    let num = 0, denX = 0, denY = 0;
    for (let i = 0; i < n; i++) {
        const dx = x[i] - meanX;
        const dy = y[i] - meanY;
        num += dx * dy;
        denX += dx * dx;
        denY += dy * dy;
    }
    const den = Math.sqrt(denX * denY);
    return den === 0 ? 0 : num / den;
}

/**
 * Normalize across all subdits for radar comparison
 */
export function normalizeAcrossSubdits(results) {
    if (results.length === 0) return results;
    const maxKH = Math.max(...results.map(r => r.knowHowScore), 1);
    const maxPS = Math.max(...results.map(r => r.problemSolvingEffective), 1);
    const maxAC = Math.max(...results.map(r => r.accountabilityScore), 1);

    return results.map(r => ({
        ...r,
        normalizedScores: {
            knowHow: Math.round((r.knowHowScore / maxKH) * 100),
            problemSolving: Math.round((r.problemSolvingEffective / maxPS) * 100),
            accountability: Math.round((r.accountabilityScore / maxAC) * 100)
        }
    }));
}

/**
 * Get summary statistics
 */
export function getJobEvalSummary(results) {
    if (results.length === 0) return { avg: 0, max: 0, min: 0, range: 0, stdDev: 0 };
    const indices = results.map(r => r.jobSizeIndex);
    const avg = indices.reduce((a, b) => a + b) / indices.length;
    const max = Math.max(...indices);
    const min = Math.min(...indices);
    const variance = indices.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / indices.length;
    return {
        avg: round(avg),
        max: round(max),
        min: round(min),
        range: round(max - min),
        stdDev: round(Math.sqrt(variance))
    };
}
