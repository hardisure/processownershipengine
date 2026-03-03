/**
 * Overview Module — Decision Cockpit Dashboard
 * Risk-governance oriented dashboard for Direksi
 * 
 * Features:
 * 1. KPI split: Governance Risk Indicators + Structural Metrics
 * 2. ACI Gauge with threshold zones & delta
 * 3. Enhanced Scatter Plot (mean lines, outlier, quadrant summary)
 * 4. Normalized Heatmap (Capacity Utilization %)
 * 5. Weighted L3 Distribution overlay
 * 6. Structural Risk Summary panel
 * 7. Snapshot Comparison (current vs previous)
 * 8. Executive Mode toggle
 * 9. Standardized risk colors
 * 10. Risk Severity Index per subdit
 */

import Chart from 'chart.js/auto';
import { el, formatPercent, formatNumber, getACIColor, getGiniLabel } from '../utils/helpers.js';
import { save, load, KEYS } from '../data/store.js';

let gaugeChart = null;
let scatterChart = null;
let distChart = null;
let isExecutiveMode = false;

export function renderOverview(container, { processAnalysis, jobEvaluation, workloadAnalysis }) {
    container.innerHTML = '';

    // --- Load previous snapshot for delta ---
    const prevSnapshot = load(KEYS.SNAPSHOT);

    // --- Save current snapshot for future comparison ---
    const currentSnapshot = {
        aci: processAnalysis.aci,
        gini: workloadAnalysis.gini,
        orphans: processAnalysis.orphanCount,
        maxLoad: workloadAnalysis.maxLoad,
        avgJobSize: jobEvaluation.length > 0 ? jobEvaluation.reduce((s, j) => s + j.jobSizeIndex, 0) / jobEvaluation.length : 0,
        timestamp: new Date().toISOString()
    };
    save(KEYS.SNAPSHOT, currentSnapshot);

    // --- Computed Values ---
    const aciColor = getACIColor(processAnalysis.aci);
    const giniInfo = getGiniLabel(workloadAnalysis.gini);
    const avgJobSize = currentSnapshot.avgJobSize;

    // Risk Severity per subdit
    const riskSeverityData = computeRiskSeverity(jobEvaluation, workloadAnalysis);

    // ============================================
    // HEADER + Executive Mode Toggle
    // ============================================
    const headerRow = el('div', { className: 'module-header', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' } });
    headerRow.appendChild(el('div', {}, [
        el('h2', { textContent: '📊 Decision Cockpit' }),
        el('p', { className: 'module-desc', textContent: 'Risk governance dashboard — prioritas indikator risiko dan konteks threshold untuk pengambilan keputusan Direksi.' })
    ]));

    const execBtn = el('button', {
        className: `btn ${isExecutiveMode ? 'btn-primary' : 'btn-outline'} btn-sm`,
        innerHTML: `🎯 ${isExecutiveMode ? 'Detail Mode' : 'Executive Mode'}`,
        onClick: () => {
            isExecutiveMode = !isExecutiveMode;
            renderOverview(container, { processAnalysis, jobEvaluation, workloadAnalysis });
        }
    });
    headerRow.appendChild(execBtn);
    container.appendChild(headerRow);

    // ============================================
    // 7. SNAPSHOT COMPARISON BANNER
    // ============================================
    if (prevSnapshot && prevSnapshot.timestamp) {
        renderSnapshotBanner(container, currentSnapshot, prevSnapshot);
    }

    // ============================================
    // 8. EXECUTIVE MODE — simplified 5 indicators + summary
    // ============================================
    if (isExecutiveMode) {
        renderExecutiveMode(container, processAnalysis, jobEvaluation, workloadAnalysis, riskSeverityData, prevSnapshot);
        return; // Skip detail charts
    }

    // ============================================
    // 1. KPI METRICS — Split into 2 categories
    // ============================================

    // Section A: Governance Risk Indicators
    container.appendChild(el('div', {
        className: 'risk-section-label',
        innerHTML: '🛡️ <strong>Governance Risk Indicators</strong> <span class="text-muted" style="font-weight:400;font-size:0.7rem">— Requires attention if not green</span>'
    }));

    const riskGrid = el('div', { className: 'metrics-grid metrics-risk' });
    riskGrid.innerHTML = `
    <div class="metric-card ${processAnalysis.orphanCount > 0 ? 'critical' : 'green'}">
      <div class="metric-label">Orphan Processes</div>
      <div class="metric-value">${processAnalysis.orphanCount}</div>
      <div class="metric-sub">${processAnalysis.orphanCount === 0 ? '✅ Semua ter-assign' : '⚠️ Butuh penanganan segera'}</div>
      ${renderDelta(processAnalysis.orphanCount, prevSnapshot?.orphans, true)}
    </div>
    <div class="metric-card ${aciColor === 'red' ? 'critical' : aciColor}">
      <div class="metric-label">ACI (Concentration)</div>
      <div class="metric-value">${formatPercent(processAnalysis.aci)}</div>
      <div class="metric-sub">${processAnalysis.aciSubdit}</div>
      ${renderDelta(processAnalysis.aci, prevSnapshot?.aci, true)}
    </div>
    <div class="metric-card ${giniInfo.color === 'red' ? 'critical' : giniInfo.color}">
      <div class="metric-label">Workload Gini</div>
      <div class="metric-value">${workloadAnalysis.gini.toFixed(3)}</div>
      <div class="metric-sub">${giniInfo.label}</div>
      ${renderDelta(workloadAnalysis.gini, prevSnapshot?.gini, true, 3)}
    </div>
  `;
    container.appendChild(riskGrid);

    // Section B: Structural Metrics
    container.appendChild(el('div', {
        className: 'risk-section-label structural',
        innerHTML: '📐 <strong>Structural Metrics</strong> <span class="text-muted" style="font-weight:400;font-size:0.7rem">— Informational</span>'
    }));

    const structGrid = el('div', { className: 'metrics-grid' });
    structGrid.innerHTML = `
    <div class="metric-card teal">
      <div class="metric-label">L3 Coverage</div>
      <div class="metric-value">${formatPercent(processAnalysis.coveragePercent)}</div>
      <div class="metric-sub">${processAnalysis.coveredCount} / ${processAnalysis.totalL3} processes</div>
    </div>
    <div class="metric-card purple">
      <div class="metric-label">Avg Job Size</div>
      <div class="metric-value">${formatNumber(avgJobSize, 1)}</div>
      <div class="metric-sub">${jobEvaluation.length} positions evaluated</div>
    </div>
    <div class="metric-card blue">
      <div class="metric-label">Total Subdits</div>
      <div class="metric-value">${processAnalysis.distribution.length}</div>
      <div class="metric-sub">${processAnalysis.direktoratDistribution.length} Direktorats</div>
    </div>
  `;
    container.appendChild(structGrid);

    // ============================================
    // 6. STRUCTURAL RISK SUMMARY PANEL
    // ============================================
    renderRiskSummaryPanel(container, processAnalysis, jobEvaluation, workloadAnalysis, riskSeverityData);

    // ============================================
    // ROW 1: ACI Gauge + Scatter Matrix
    // ============================================
    const row1 = el('div', { className: 'grid-2 section' });

    // 2. ACI Gauge with threshold zones
    const gaugeCard = el('div', { className: 'card' });
    gaugeCard.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">🎯</span> ACI Gauge Meter</div>
      <span class="badge badge-${aciColor}">${processAnalysis.aciStatus === 'green' ? 'Stabil' : processAnalysis.aciStatus === 'yellow' ? 'Perlu Perhatian' : 'Risiko Tinggi'}</span>
    </div>
    <div class="gauge-wrapper">
      <div class="chart-container-square">
        <canvas id="gauge-chart"></canvas>
      </div>
      <div class="gauge-value" style="color: var(--status-${aciColor})">${formatPercent(processAnalysis.aci)}</div>
      <div class="gauge-label">Accountability Concentration Index</div>
      <div class="gauge-thresholds">
        <span class="threshold-zone green-zone">0-20% Stabil</span>
        <span class="threshold-zone yellow-zone">20-25% Perhatian</span>
        <span class="threshold-zone red-zone">&gt;25% Risiko</span>
      </div>
      <div class="gauge-benchmark">Benchmark threshold: <strong>25%</strong></div>
      ${prevSnapshot ? `<div class="gauge-delta">${renderDelta(processAnalysis.aci, prevSnapshot.aci, true)}</div>` : ''}
    </div>
  `;
    row1.appendChild(gaugeCard);

    // 3. Enhanced Scatter Matrix
    const scatterCard = el('div', { className: 'card' });
    scatterCard.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">📍</span> Job Size vs Workload Matrix</div>
    </div>
    <div class="chart-container">
      <canvas id="scatter-chart"></canvas>
    </div>
    <div id="quadrant-summary" class="quadrant-summary"></div>
  `;
    row1.appendChild(scatterCard);
    container.appendChild(row1);

    // ============================================
    // ROW 2: Heatmap + Distribution
    // ============================================
    const row2 = el('div', { className: 'grid-2 section' });

    // 4. Normalized Heatmap (Capacity Utilization)
    const heatmapCard = el('div', { className: 'card' });
    heatmapCard.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">🗺️</span> Capacity Utilization Heatmap</div>
    </div>
    <div class="heatmap-legend">
      <span class="cap-badge cap-normal">◼ &lt;80% Normal</span>
      <span class="cap-badge cap-high">◼ 80-100% High</span>
      <span class="cap-badge cap-overload">◼ &gt;100% Overload</span>
    </div>
  `;
    const heatmapContent = el('div');
    renderNormalizedHeatmap(heatmapContent, workloadAnalysis);
    heatmapCard.appendChild(heatmapContent);
    row2.appendChild(heatmapCard);

    // 5. Weighted L3 Distribution
    const distCard = el('div', { className: 'card' });
    distCard.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">📊</span> L3 Distribution: Count vs Weighted</div>
    </div>
    <div class="chart-container">
      <canvas id="dist-chart"></canvas>
    </div>
  `;
    row2.appendChild(distCard);
    container.appendChild(row2);

    // ============================================
    // 10. RISK SEVERITY INDEX TABLE
    // ============================================
    renderRiskSeverityTable(container, riskSeverityData);

    // ============================================
    // Render charts after DOM insertion
    // ============================================
    requestAnimationFrame(() => {
        renderGaugeChart(processAnalysis.aci);
        renderEnhancedScatter(jobEvaluation, workloadAnalysis.results);
        renderWeightedDistribution(processAnalysis.distribution, workloadAnalysis.results);
    });
}


// ============================================
// HELPER: Delta badge
// ============================================
function renderDelta(current, previous, higherIsBad = true, decimals = 1) {
    if (previous === undefined || previous === null) return '';
    const diff = current - previous;
    if (Math.abs(diff) < 0.001) return '<div class="delta delta-neutral" style="margin-top:4px">0%</div>';
    const pct = previous !== 0 ? ((diff / previous) * 100).toFixed(1) : (diff > 0 ? '+∞' : '0');
    const isUp = diff > 0;
    const isBad = higherIsBad ? isUp : !isUp;
    return `<div class="delta ${isBad ? 'delta-up' : 'delta-down'}" style="margin-top:4px">${Math.abs(pct)}%</div>`;
}


// ============================================
// 7. Snapshot Comparison Banner
// ============================================
function renderSnapshotBanner(container, current, prev) {
    const card = el('div', { className: 'card snapshot-banner' });
    const ts = new Date(prev.timestamp);
    const timeAgo = getTimeAgo(ts);

    card.innerHTML = `
    <div class="card-header" style="margin-bottom:8px">
      <div class="card-title" style="font-size:0.8rem"><span class="card-icon">📸</span> Perbandingan dengan Snapshot Sebelumnya <span class="text-muted" style="font-weight:400">(${timeAgo})</span></div>
    </div>
    <div class="snapshot-deltas">
      ${snapshotDeltaItem('ACI', current.aci, prev.aci, '%', true)}
      ${snapshotDeltaItem('Gini', current.gini, prev.gini, '', true, 3)}
      ${snapshotDeltaItem('Max Load', current.maxLoad, prev.maxLoad, '', true)}
      ${snapshotDeltaItem('Avg Job Size', current.avgJobSize, prev.avgJobSize, '', false)}
      ${snapshotDeltaItem('Orphans', current.orphans, prev.orphans, '', true)}
    </div>
  `;
    container.appendChild(card);
}

function snapshotDeltaItem(label, current, previous, suffix = '', higherIsBad = true, decimals = 1) {
    const diff = current - previous;
    const pct = previous !== 0 ? ((diff / previous) * 100) : 0;
    const absPct = Math.abs(pct).toFixed(1);
    const isUp = diff > 0;
    const isBad = higherIsBad ? isUp : !isUp;
    const arrow = Math.abs(diff) < 0.001 ? '—' : (isUp ? '▲' : '▼');
    const colorClass = Math.abs(diff) < 0.001 ? 'neutral' : (isBad ? 'bad' : 'good');

    return `<div class="snapshot-delta-item ${colorClass}">
    <div class="snapshot-delta-label">${label}</div>
    <div class="snapshot-delta-value">${typeof current === 'number' ? current.toFixed(decimals) : current}${suffix}</div>
    <div class="snapshot-delta-change">${arrow} ${absPct}%</div>
  </div>`;
}

function getTimeAgo(date) {
    const diff = Date.now() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins} menit lalu`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} jam lalu`;
    return `${Math.floor(hrs / 24)} hari lalu`;
}


// ============================================
// 8. Executive Mode
// ============================================
function renderExecutiveMode(container, processAnalysis, jobEval, workloadAnalysis, riskData, prevSnapshot) {
    const aciColor = getACIColor(processAnalysis.aci);
    const giniInfo = getGiniLabel(workloadAnalysis.gini);

    // 5 Key Executive Indicators
    const execGrid = el('div', { className: 'exec-indicators' });
    const indicators = [
        { label: 'ACI', value: formatPercent(processAnalysis.aci), status: aciColor, desc: processAnalysis.aciSubdit },
        { label: 'Orphans', value: String(processAnalysis.orphanCount), status: processAnalysis.orphanCount > 0 ? 'red' : 'green', desc: processAnalysis.orphanCount === 0 ? 'Semua ter-assign' : 'Butuh penanganan' },
        { label: 'Gini', value: workloadAnalysis.gini.toFixed(3), status: giniInfo.color, desc: giniInfo.label },
        { label: 'Max Load', value: String(workloadAnalysis.maxLoad), status: workloadAnalysis.maxLoad > workloadAnalysis.avgLoad * 2 ? 'red' : 'yellow', desc: workloadAnalysis.results[0]?.subdit || '' },
        { label: 'Coverage', value: formatPercent(processAnalysis.coveragePercent), status: processAnalysis.coveragePercent >= 95 ? 'green' : 'yellow', desc: `${processAnalysis.coveredCount}/${processAnalysis.totalL3}` }
    ];

    indicators.forEach(ind => {
        const card = el('div', { className: `exec-indicator-card status-${ind.status}` });
        card.innerHTML = `
      <div class="exec-ind-label">${ind.label}</div>
      <div class="exec-ind-value">${ind.value}</div>
      <div class="exec-ind-desc">${ind.desc}</div>
    `;
        execGrid.appendChild(card);
    });
    container.appendChild(execGrid);

    // AI-generated Executive Summary
    const summaryCard = el('div', { className: 'card exec-summary-card' });
    const summaryText = generateExecutiveSummary(processAnalysis, jobEval, workloadAnalysis, riskData);
    summaryCard.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">🤖</span> Executive Summary</div>
      <span class="badge badge-teal">Auto-generated</span>
    </div>
    <div class="exec-summary-text">${summaryText}</div>
  `;
    container.appendChild(summaryCard);

    // Risk & Recommendation Cards
    const riskRecCard = el('div', { className: 'card' });
    const topRisks = riskData.slice(0, 5);
    let risksHtml = topRisks.map((r, i) => `
    <div class="exec-risk-item">
      <span class="exec-risk-rank">${i + 1}</span>
      <span class="exec-risk-name">${r.subdit}</span>
      <span class="badge badge-${r.badgeColor}">${r.badge}</span>
      <span class="exec-risk-score mono">${r.severity.toFixed(1)}</span>
    </div>
  `).join('');
    riskRecCard.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">⚡</span> Top 5 Risk Priorities</div>
    </div>
    ${risksHtml}
  `;
    container.appendChild(riskRecCard);
}

function generateExecutiveSummary(pa, je, wa, riskData) {
    const lines = [];
    // ACI assessment
    if (pa.aci > 25) {
        lines.push(`<p><strong>⚠️ Konsentrasi Akuntabilitas Kritis:</strong> ACI ${pa.aci.toFixed(1)}% melebihi threshold 25%. Unit <strong>${pa.aciSubdit}</strong> mengelola terlalu banyak proses — risiko bottleneck dan single point of failure tinggi.</p>`);
    } else if (pa.aci >= 20) {
        lines.push(`<p><strong>⚡ ACI Mendekati Batas:</strong> ACI ${pa.aci.toFixed(1)}% mendekati threshold 25%. Perlu pemantauan terhadap <strong>${pa.aciSubdit}</strong>.</p>`);
    } else {
        lines.push(`<p><strong>✅ Distribusi Akuntabilitas Sehat:</strong> ACI ${pa.aci.toFixed(1)}% dalam rentang aman.</p>`);
    }

    // Orphan assessment
    if (pa.orphanCount > 0) {
        lines.push(`<p><strong>🔴 ${pa.orphanCount} Proses Tanpa Akuntabilitas:</strong> Terdapat proses L3 yang belum memiliki penanggung jawab — risiko kepatuhan dan governance gap.</p>`);
    }

    // Workload Gini
    if (wa.gini > 0.35) {
        lines.push(`<p><strong>⚠️ Ketimpangan Beban Kerja:</strong> Gini coefficient ${wa.gini.toFixed(3)} menunjukkan distribusi tidak merata. ${wa.overloaded.length} subdit dalam kondisi overload.</p>`);
    }

    // Top risk
    const critical = riskData.filter(r => r.badge === 'Critical');
    if (critical.length > 0) {
        lines.push(`<p><strong>🚨 ${critical.length} Subdit dalam Status Critical:</strong> ${critical.map(r => r.subdit).join(', ')} memerlukan intervensi segera.</p>`);
    }

    // Recommendation
    lines.push(`<p style="margin-top:12px;padding-top:8px;border-top:1px solid var(--border-subtle)"><strong>📋 Rekomendasi:</strong> ${getRecommendation(pa, wa, riskData)}</p>`);

    return lines.join('');
}

function getRecommendation(pa, wa, riskData) {
    const recs = [];
    if (pa.orphanCount > 0) recs.push('Assign akuntabilitas untuk semua orphan process');
    if (pa.aci > 20) recs.push(`Redistribusi proses dari ${pa.aciSubdit} ke subdit lain`);
    if (wa.gini > 0.35) recs.push('Realokasi beban kerja untuk mengurangi ketimpangan');
    if (riskData.some(r => r.badge === 'Critical')) recs.push('Prioritaskan review untuk subdit berstatus Critical');
    if (recs.length === 0) recs.push('Organisasi dalam kondisi sehat — lanjutkan monitoring rutin');
    return recs.join('; ') + '.';
}


// ============================================
// 6. Structural Risk Summary Panel
// ============================================
function renderRiskSummaryPanel(container, pa, je, wa, riskData) {
    const card = el('div', { className: 'card risk-summary-panel' });

    // Compute critical data
    const highestWorkloadSubdit = wa.results[0] || {};
    const highestJobSizeSubdit = je[0] || {};
    const spofDetected = pa.aci > 20;

    card.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">🛡️</span> Structural Risk Summary</div>
      <span class="badge badge-${riskData.some(r => r.badge === 'Critical') ? 'red' : 'teal'}">Executive Brief</span>
    </div>
    <div class="risk-summary-grid">
      <div class="risk-summary-item">
        <div class="risk-summary-icon">📦</div>
        <div class="risk-summary-label">Highest Workload</div>
        <div class="risk-summary-value">${highestWorkloadSubdit.subdit || '—'}</div>
        <div class="risk-summary-detail">Load Index: ${highestWorkloadSubdit.loadIndex || 0} · ${highestWorkloadSubdit.loadHours || 0} hrs/mo</div>
      </div>
      <div class="risk-summary-item">
        <div class="risk-summary-icon">⚖️</div>
        <div class="risk-summary-label">Highest Job Size</div>
        <div class="risk-summary-value">${highestJobSizeSubdit.subdit || '—'}</div>
        <div class="risk-summary-detail">Index: ${formatNumber(highestJobSizeSubdit.jobSizeIndex || 0)} · Rank #${highestJobSizeSubdit.rank || '—'}</div>
      </div>
      <div class="risk-summary-item">
        <div class="risk-summary-icon">🎯</div>
        <div class="risk-summary-label">Highest ACI Contribution</div>
        <div class="risk-summary-value">${pa.aciSubdit || '—'}</div>
        <div class="risk-summary-detail">ACI: ${formatPercent(pa.aci)} ${pa.aciStatus === 'red' ? '⚠️ CRITICAL' : pa.aciStatus === 'yellow' ? '⚡ WARNING' : '✅'}</div>
      </div>
      <div class="risk-summary-item ${spofDetected ? 'risk-alert' : ''}">
        <div class="risk-summary-icon">${spofDetected ? '🚨' : '✅'}</div>
        <div class="risk-summary-label">Single Point of Failure</div>
        <div class="risk-summary-value">${spofDetected ? 'TERDETEKSI' : 'Tidak Terdeteksi'}</div>
        <div class="risk-summary-detail">${spofDetected ? `${pa.aciSubdit} mengelola >${pa.aci.toFixed(0)}% proses` : 'Distribusi merata'}</div>
      </div>
      <div class="risk-summary-item ${pa.orphanCount > 0 ? 'risk-alert' : ''}">
        <div class="risk-summary-icon">${pa.orphanCount > 0 ? '⚠️' : '✅'}</div>
        <div class="risk-summary-label">Orphan Processes</div>
        <div class="risk-summary-value">${pa.orphanCount}</div>
        <div class="risk-summary-detail">${pa.orphanCount > 0 ? `${pa.orphanCount} proses tanpa akuntabilitas` : 'Semua proses ter-assign'}</div>
      </div>
    </div>
  `;
    container.appendChild(card);
}


// ============================================
// 10. Risk Severity Index
// ============================================
function computeRiskSeverity(jobEval, workloadAnalysis) {
    const loadMap = {};
    workloadAnalysis.results.forEach(w => { loadMap[w.subdit] = w; });

    return jobEval.map(j => {
        const wl = loadMap[j.subdit] || {};
        // Probability: normalized workload (0-1)
        const maxLoad = workloadAnalysis.maxLoad || 1;
        const probability = (wl.loadIndex || 0) / maxLoad;
        // Impact: normalized job size (0-1)
        const maxJobSize = jobEval[0]?.jobSizeIndex || 1;
        const impact = j.jobSizeIndex / maxJobSize;
        // Severity = P × I × 100
        const severity = probability * impact * 100;

        let badge, badgeColor;
        if (severity >= 60) { badge = 'Critical'; badgeColor = 'red'; }
        else if (severity >= 40) { badge = 'High'; badgeColor = 'orange'; }
        else if (severity >= 20) { badge = 'Medium'; badgeColor = 'yellow'; }
        else { badge = 'Low'; badgeColor = 'green'; }

        return {
            subdit: j.subdit,
            direktorat: j.direktorat,
            probability: probability * 100,
            impact: impact * 100,
            severity,
            badge,
            badgeColor,
            jobSize: j.jobSizeIndex,
            loadIndex: wl.loadIndex || 0
        };
    }).sort((a, b) => b.severity - a.severity);
}

function renderRiskSeverityTable(container, riskData) {
    const card = el('div', { className: 'card section' });
    card.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">⚡</span> Risk Severity Index</div>
      <span class="badge badge-purple">Probability × Impact</span>
    </div>
    <div class="text-muted mb-4" style="font-size:0.7rem">Severity = (Workload Probability) × (Job Size Impact) — semakin tinggi semakin kritis untuk dikelola.</div>
  `;

    const wrapper = el('div', { className: 'table-wrapper', style: { maxHeight: '350px', overflowY: 'auto' } });
    const table = el('table');
    table.innerHTML = `<thead><tr>
    <th>Rank</th><th>Subdit</th><th>Direktorat</th>
    <th>Probability</th><th>Impact</th><th>Severity</th><th>Status</th>
  </tr></thead>`;

    const tbody = el('tbody');
    riskData.forEach((r, i) => {
        const tr = el('tr');
        tr.innerHTML = `
      <td class="mono text-center"><strong>${i + 1}</strong></td>
      <td><strong>${r.subdit}</strong></td>
      <td style="font-size:0.75rem">${r.direktorat}</td>
      <td class="mono text-center">${r.probability.toFixed(1)}%</td>
      <td class="mono text-center">${r.impact.toFixed(1)}%</td>
      <td class="mono text-center"><strong>${r.severity.toFixed(1)}</strong></td>
      <td><span class="badge badge-${r.badgeColor}">${r.badge}</span></td>
    `;
        tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrapper.appendChild(table);
    card.appendChild(wrapper);
    container.appendChild(card);
}


// ============================================
// 2. ACI Gauge with threshold zones
// ============================================
function renderGaugeChart(aci) {
    const canvas = document.getElementById('gauge-chart');
    if (!canvas) return;
    if (gaugeChart) gaugeChart.destroy();

    // Multi-zone: green 0-20, yellow 20-25, red 25-100
    const greenEnd = 20;
    const yellowEnd = 25;

    gaugeChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
            datasets: [
                // Background zones
                {
                    data: [greenEnd, yellowEnd - greenEnd, 100 - yellowEnd],
                    backgroundColor: ['rgba(34,197,94,0.12)', 'rgba(234,179,8,0.12)', 'rgba(239,68,68,0.12)'],
                    borderWidth: 0,
                    circumference: 270,
                    rotation: 225,
                    weight: 0.3
                },
                // Actual value
                {
                    data: [aci, 100 - aci],
                    backgroundColor: [
                        aci > 25 ? '#ef4444' : aci >= 20 ? '#eab308' : '#22c55e',
                        'rgba(148, 163, 184, 0.06)'
                    ],
                    borderWidth: 0,
                    circumference: 270,
                    rotation: 225
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            cutout: '72%',
            plugins: {
                legend: { display: false },
                tooltip: { enabled: false }
            }
        },
        plugins: [{
            id: 'benchmarkLine',
            afterDraw: (chart) => {
                const { ctx, chartArea } = chart;
                const meta = chart.getDatasetMeta(1);
                if (!meta.data[0]) return;
                const arc = meta.data[0];
                const centerX = arc.x;
                const centerY = arc.y;
                const outerRadius = arc.outerRadius;

                // Draw benchmark needle at 25%
                const benchmarkAngle = (225 + (25 / 100) * 270) * (Math.PI / 180);
                ctx.save();
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 2;
                ctx.setLineDash([4, 3]);
                ctx.beginPath();
                ctx.moveTo(
                    centerX + Math.cos(benchmarkAngle) * (outerRadius * 0.6),
                    centerY + Math.sin(benchmarkAngle) * (outerRadius * 0.6)
                );
                ctx.lineTo(
                    centerX + Math.cos(benchmarkAngle) * (outerRadius * 1.08),
                    centerY + Math.sin(benchmarkAngle) * (outerRadius * 1.08)
                );
                ctx.stroke();
                ctx.setLineDash([]);

                // Label
                ctx.font = '9px Inter, sans-serif';
                ctx.fillStyle = '#ef4444';
                ctx.fillText('25%', centerX + Math.cos(benchmarkAngle) * (outerRadius * 1.14) - 8,
                    centerY + Math.sin(benchmarkAngle) * (outerRadius * 1.14) + 3);
                ctx.restore();
            }
        }]
    });
}


// ============================================
// 3. Enhanced Scatter (mean lines, outliers, quadrant summary)
// ============================================
function renderEnhancedScatter(jobEval, workloadResults) {
    const canvas = document.getElementById('scatter-chart');
    if (!canvas) return;
    if (scatterChart) scatterChart.destroy();

    const loadMap = {};
    workloadResults.forEach(w => { loadMap[w.subdit] = w.loadIndex; });

    const points = jobEval.map(j => ({
        x: j.jobSizeIndex,
        y: loadMap[j.subdit] || 0,
        label: j.subdit
    }));

    // Mean values
    const meanX = points.length > 0 ? points.reduce((s, p) => s + p.x, 0) / points.length : 0;
    const meanY = points.length > 0 ? points.reduce((s, p) => s + p.y, 0) / points.length : 0;

    // Z-scores for outlier detection
    const stdX = Math.sqrt(points.reduce((s, p) => s + (p.x - meanX) ** 2, 0) / (points.length || 1));
    const stdY = Math.sqrt(points.reduce((s, p) => s + (p.y - meanY) ** 2, 0) / (points.length || 1));

    const maxX = Math.max(...points.map(p => p.x), 1) * 1.15;
    const maxY = Math.max(...points.map(p => p.y), 1) * 1.15;

    // Color by quadrant, highlight outliers
    const colors = points.map(p => {
        const zX = stdX > 0 ? Math.abs((p.x - meanX) / stdX) : 0;
        const zY = stdY > 0 ? Math.abs((p.y - meanY) / stdY) : 0;
        const isOutlier = zX > 2 || zY > 2;
        if (isOutlier) return '#f43f5e'; // Hot pink for outliers
        if (p.x >= meanX && p.y >= meanY) return '#ef4444';   // High-High: Critical
        if (p.x < meanX && p.y >= meanY) return '#f97316';    // Low Size, High Load: Risk
        if (p.x >= meanX && p.y < meanY) return '#eab308';    // High Size, Low Load: Monitor
        return '#22c55e';                                       // Low-Low: Stable
    });

    const pointRadii = points.map(p => {
        const zX = stdX > 0 ? Math.abs((p.x - meanX) / stdX) : 0;
        const zY = stdY > 0 ? Math.abs((p.y - meanY) / stdY) : 0;
        return (zX > 2 || zY > 2) ? 12 : 8;
    });

    // Quadrant summary
    const quadrants = { hh: [], lh: [], hl: [], ll: [] };
    points.forEach(p => {
        if (p.x >= meanX && p.y >= meanY) quadrants.hh.push(p.label);
        else if (p.x < meanX && p.y >= meanY) quadrants.lh.push(p.label);
        else if (p.x >= meanX && p.y < meanY) quadrants.hl.push(p.label);
        else quadrants.ll.push(p.label);
    });

    scatterChart = new Chart(canvas, {
        type: 'scatter',
        data: {
            datasets: [{
                data: points,
                backgroundColor: colors,
                pointRadius: pointRadii,
                pointHoverRadius: 14,
                borderColor: colors,
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                x: {
                    title: { display: true, text: 'Job Size Index →', color: '#94a3b8', font: { size: 11 } },
                    grid: { color: 'rgba(148,163,184,0.08)' },
                    ticks: { color: '#64748b', font: { size: 10 } },
                    min: 0, max: maxX
                },
                y: {
                    title: { display: true, text: '← Workload Index', color: '#94a3b8', font: { size: 11 } },
                    grid: { color: 'rgba(148,163,184,0.08)' },
                    ticks: { color: '#64748b', font: { size: 10 } },
                    min: 0, max: maxY
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        title: () => '',
                        label: (ctx) => {
                            const p = ctx.raw;
                            return [
                                `📍 ${p.label}`,
                                `Job Size: ${formatNumber(p.x)}`,
                                `Workload: ${formatNumber(p.y)}`,
                                `Quadrant: ${p.x >= meanX ? 'High' : 'Low'} Size · ${p.y >= meanY ? 'High' : 'Low'} Load`
                            ];
                        }
                    },
                    backgroundColor: '#1a2035',
                    borderColor: 'rgba(148,163,184,0.3)',
                    borderWidth: 1,
                    padding: 12,
                    bodyFont: { size: 11 },
                    displayColors: false
                }
            }
        },
        plugins: [{
            id: 'meanLines',
            beforeDraw: (chart) => {
                const { ctx, chartArea: { left, right, top, bottom }, scales: { x, y } } = chart;
                const xMean = x.getPixelForValue(meanX);
                const yMean = y.getPixelForValue(meanY);

                ctx.save();
                // Mean lines (solid, prominent)
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([6, 4]);

                ctx.beginPath(); ctx.moveTo(xMean, top); ctx.lineTo(xMean, bottom); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(left, yMean); ctx.lineTo(right, yMean); ctx.stroke();
                ctx.setLineDash([]);

                // Quadrant labels
                ctx.font = '600 9px Inter, sans-serif';
                ctx.textAlign = 'center';

                ctx.fillStyle = 'rgba(239,68,68,0.35)';
                ctx.fillText(`Critical (${quadrants.hh.length})`, (xMean + right) / 2, top + 14);

                ctx.fillStyle = 'rgba(249,115,22,0.35)';
                ctx.fillText(`Risk (${quadrants.lh.length})`, (left + xMean) / 2, top + 14);

                ctx.fillStyle = 'rgba(234,179,8,0.35)';
                ctx.fillText(`Monitor (${quadrants.hl.length})`, (xMean + right) / 2, bottom - 6);

                ctx.fillStyle = 'rgba(34,197,94,0.35)';
                ctx.fillText(`Stable (${quadrants.ll.length})`, (left + xMean) / 2, bottom - 6);

                // Mean labels
                ctx.font = '500 8px Inter, sans-serif';
                ctx.fillStyle = 'rgba(148,163,184,0.5)';
                ctx.textAlign = 'left';
                ctx.fillText(`μ=${formatNumber(meanX)}`, xMean + 4, bottom - 18);
                ctx.fillText(`μ=${formatNumber(meanY)}`, left + 4, yMean - 6);

                ctx.restore();
            }
        }]
    });

    // Quadrant summary below chart
    const summaryEl = document.getElementById('quadrant-summary');
    if (summaryEl) {
        summaryEl.innerHTML = `
      <div class="qs-item qs-critical"><strong>${quadrants.hh.length}</strong> Critical</div>
      <div class="qs-item qs-risk"><strong>${quadrants.lh.length}</strong> Risk</div>
      <div class="qs-item qs-monitor"><strong>${quadrants.hl.length}</strong> Monitor</div>
      <div class="qs-item qs-stable"><strong>${quadrants.ll.length}</strong> Stable</div>
    `;
    }
}


// ============================================
// 4. Normalized Heatmap (Capacity Utilization %)
// ============================================
function renderNormalizedHeatmap(container, workloadAnalysis) {
    const { direktoratHeatmap } = workloadAnalysis;
    const MONTHLY_CAPACITY = 160; // hours per FTE

    Object.entries(direktoratHeatmap).forEach(([direktorat, subdits]) => {
        const section = el('div', { className: 'mb-4' });
        section.appendChild(el('div', {
            textContent: direktorat,
            style: { fontSize: '0.75rem', color: '#94a3b8', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.06em' }
        }));

        const grid = el('div', {
            className: 'heatmap-grid',
            style: { gridTemplateColumns: `repeat(${Math.min(subdits.length, 4)}, 1fr)` }
        });

        subdits.forEach(s => {
            const utilization = MONTHLY_CAPACITY > 0 ? (s.loadHours / MONTHLY_CAPACITY) * 100 : 0;
            let capClass, capLabel;
            if (utilization > 100) { capClass = 'cap-overload'; capLabel = 'Overload'; }
            else if (utilization >= 80) { capClass = 'cap-high'; capLabel = 'High'; }
            else { capClass = 'cap-normal'; capLabel = 'Normal'; }

            const cell = el('div', {
                className: `heatmap-cell ${capClass}`,
                innerHTML: `
          <div style="font-size:0.6rem;opacity:0.75">${s.subdit.replace('Subdit ', '')}</div>
          <div style="font-size:1.1rem;font-weight:700">${utilization.toFixed(0)}%</div>
          <div style="font-size:0.55rem;opacity:0.6">${s.loadHours} hrs · ${capLabel}</div>
        `
            });
            cell.title = `${s.subdit}: ${utilization.toFixed(1)}% utilization (${s.loadHours} hrs / ${MONTHLY_CAPACITY} hrs capacity)`;
            grid.appendChild(cell);
        });

        section.appendChild(grid);
        container.appendChild(section);
    });
}


// ============================================
// 5. Weighted L3 Distribution (dual bar)
// ============================================
function renderWeightedDistribution(distribution, workloadResults) {
    const canvas = document.getElementById('dist-chart');
    if (!canvas) return;
    if (distChart) distChart.destroy();

    // Build weighted L3 map from workload data
    const weightedMap = {};
    workloadResults.forEach(w => {
        const totalWeight = w.processDetails?.reduce((sum, p) => sum + p.structuralWeight, 0) || w.l3Count;
        weightedMap[w.subdit] = totalWeight;
    });

    const sorted = [...distribution].sort((a, b) => b.l3Count - a.l3Count);

    distChart = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: sorted.map(d => d.subdit.replace('Subdit ', '')),
            datasets: [
                {
                    label: 'L3 Count',
                    data: sorted.map(d => d.l3Count),
                    backgroundColor: 'rgba(20,184,166,0.6)',
                    borderRadius: 4,
                    barPercentage: 0.7,
                    categoryPercentage: 0.8
                },
                {
                    label: 'Weighted L3',
                    data: sorted.map(d => weightedMap[d.subdit] || 0),
                    backgroundColor: 'rgba(139,92,246,0.5)',
                    borderRadius: 4,
                    barPercentage: 0.7,
                    categoryPercentage: 0.8
                }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                x: {
                    grid: { color: 'rgba(148,163,184,0.08)' },
                    ticks: { color: '#64748b', font: { size: 10 } }
                },
                y: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', font: { size: 10 } }
                }
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: { color: '#94a3b8', font: { size: 10 }, boxWidth: 12, padding: 16 }
                },
                tooltip: {
                    backgroundColor: '#1a2035',
                    borderColor: 'rgba(148,163,184,0.2)',
                    borderWidth: 1,
                    padding: 10,
                    callbacks: {
                        afterBody: (items) => {
                            const idx = items[0]?.dataIndex;
                            if (idx === undefined) return '';
                            const d = sorted[idx];
                            const w = weightedMap[d.subdit] || 0;
                            const ratio = d.l3Count > 0 ? (w / d.l3Count).toFixed(2) : '—';
                            return `Complexity Ratio: ${ratio}`;
                        }
                    }
                }
            }
        }
    });
}
