/**
 * Module 2 — Job Evaluation (Multiplicative Causal Model)
 * 
 * 4-Stage Causal Theory:
 *   Stage 1: Capital Formation (KH)
 *   Stage 2: Cognitive Transformation (PS_eff = PS × √KH_norm)
 *   Stage 3: Delegated Risk Exposure (AC = FtA × Impact × Risk × SystemicExposure)
 *   Stage 4: Systemic Impact Index (KH^α × PS_eff^β × AC^γ)
 */

import Chart from 'chart.js/auto';
import { el, formatNumber, debounce, EventBus } from '../utils/helpers.js';
import { exportJobDescPDF } from '../utils/export.js';
import { save, load, KEYS } from '../data/store.js';
import {
  evaluateJobs, normalizeAcrossSubdits, getJobEvalSummary,
  sensitivityTest, extremeScenarioTest, correlationTest, distributionTest
} from '../engine/jobEvaluation.js';

let radarChart = null;
let scatterChart = null;

export function renderModule2(container, { processes, orgStructure, ownership, scoring, weights, workloadData }) {
  container.innerHTML = '';

  const exponents = normalizeWeightsToExponents(weights);
  const jobEval = evaluateJobs(ownership, scoring, exponents, orgStructure);
  const normalized = normalizeAcrossSubdits(jobEval);
  const summary = getJobEvalSummary(jobEval);

  // Header with philosophical declaration
  container.appendChild(el('div', { className: 'module-header' }, [
    el('h2', { textContent: '⚖️ Job Evaluation — Systemic Impact Model' }),
    el('p', { className: 'module-desc', textContent: 'Job Size = ukuran eksposur sistemik dan kapasitas transformasional yang diemban oleh suatu peran terhadap kelangsungan dan nilai organisasi.' }),
    el('p', { className: 'module-desc', style: { fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic', marginTop: '4px' }, textContent: 'Bukan ukuran posisi struktural. Bukan ukuran jumlah bawahan. Bukan ukuran volume kerja operasional. Model v2.0: Intensity-Normalized — KH=AVG, PS=AVG×√n, AC=AVG×log₂(n+1) → KH^α × PS_eff^β × AC^γ.' })
  ]));

  // Summary Metrics
  const metricsGrid = el('div', { className: 'metrics-grid' });
  metricsGrid.innerHTML = `
        <div class="metric-card purple">
            <div class="metric-label">AVG SYSTEMIC IMPACT</div>
            <div class="metric-value">${formatNumber(summary.avg)}</div>
            <div class="metric-sub">KH<sup>α</sup> × PS<sup>β</sup> × AC<sup>γ</sup></div>
        </div>
        <div class="metric-card teal">
            <div class="metric-label">MAX IMPACT</div>
            <div class="metric-value">${formatNumber(summary.max)}</div>
            <div class="metric-sub">${jobEval[0]?.subdit || '—'}</div>
        </div>
        <div class="metric-card blue">
            <div class="metric-label">MIN IMPACT</div>
            <div class="metric-value">${formatNumber(summary.min)}</div>
            <div class="metric-sub">${jobEval[jobEval.length - 1]?.subdit || '—'}</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">STD DEV</div>
            <div class="metric-value">${formatNumber(summary.stdDev)}</div>
            <div class="metric-sub">Range: ${formatNumber(summary.range)}</div>
        </div>
    `;
  container.appendChild(metricsGrid);

  // Exponent Configuration (replaces additive weights)
  const expCard = el('div', { className: 'card section' });
  expCard.innerHTML = `
        <div class="card-header">
            <div class="card-title"><span class="card-icon">⚙️</span> Model Exponents (α, β, γ)</div>
            <div class="badge badge-teal">Configurable</div>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label class="form-label">α (Know-How)</label>
                <input type="number" class="form-input" id="exp-alpha" value="${exponents.alpha}" min="0.1" max="0.5" step="0.05" style="width:80px">
            </div>
            <div class="form-group">
                <label class="form-label">β (PS Effective)</label>
                <input type="number" class="form-input" id="exp-beta" value="${exponents.beta}" min="0.1" max="0.5" step="0.05" style="width:80px">
            </div>
            <div class="form-group">
                <label class="form-label">γ (Accountability)</label>
                <input type="number" class="form-input" id="exp-gamma" value="${exponents.gamma}" min="0.1" max="0.5" step="0.05" style="width:80px">
            </div>
            <div class="form-group" style="display:flex;align-items:flex-end">
                <button class="btn btn-primary btn-sm" id="apply-exp-btn">Apply</button>
            </div>
        </div>
        <div class="text-muted" style="font-size:0.7rem;margin-top:4px">
            Model: <code style="color:var(--accent-teal)">Job Size = KH<sup>α</sup> × PS<sub>eff</sub><sup>β</sup> × AC<sup>γ</sup></code>
            &nbsp;|&nbsp; Rentang optimal: 0.30–0.40 per eksponen
        </div>
    `;
  container.appendChild(expCard);

  document.getElementById('apply-exp-btn').addEventListener('click', () => {
    const alpha = parseFloat(document.getElementById('exp-alpha').value);
    const beta = parseFloat(document.getElementById('exp-beta').value);
    const gamma = parseFloat(document.getElementById('exp-gamma').value);
    if (alpha < 0.1 || alpha > 0.5 || beta < 0.1 || beta > 0.5 || gamma < 0.1 || gamma > 0.5) {
      alert('Exponents harus berada di rentang 0.1–0.5');
      return;
    }
    save(KEYS.WEIGHTS, { alpha, beta, gamma });
    EventBus.emit('data-changed');
  });

  // Tabs
  const tabs = el('div', { className: 'tabs' });
  const tabData = [
    { id: 'ranking', label: '🏆 Ranking' },
    { id: 'scoring', label: '📝 Scoring Matrix' },
    { id: 'charts', label: '📊 Charts' },
    { id: 'robustness', label: '🔬 Robustness' }
  ];
  let activeTab = 'ranking';
  const tabContent = el('div');

  tabData.forEach(t => {
    const tab = el('div', {
      className: `tab ${t.id === activeTab ? 'active' : ''}`,
      textContent: t.label,
      onClick: () => {
        activeTab = t.id;
        tabs.querySelectorAll('.tab').forEach(el => el.classList.remove('active'));
        tab.classList.add('active');
        renderTab();
      }
    });
    tabs.appendChild(tab);
  });
  container.appendChild(tabs);
  container.appendChild(tabContent);

  function renderTab() {
    tabContent.innerHTML = '';
    switch (activeTab) {
      case 'ranking':
        renderRanking(tabContent, jobEval, { processes, orgStructure, ownership, scoring, workloadData: workloadData || [] });
        break;
      case 'scoring':
        renderScoringMatrix(tabContent, processes, ownership, scoring);
        break;
      case 'charts':
        renderCharts(tabContent, normalized);
        break;
      case 'robustness':
        renderRobustness(tabContent, ownership, scoring, exponents, orgStructure);
        break;
    }
  }
  renderTab();
}

function normalizeWeightsToExponents(w) {
  if (w && w.alpha !== undefined) return { alpha: w.alpha, beta: w.beta, gamma: w.gamma };
  return { alpha: 0.35, beta: 0.35, gamma: 0.30 };
}

// ============================================================
// RANKING TAB
// ============================================================
function renderRanking(container, jobEval, appData) {
  const card = el('div', { className: 'card' });
  card.innerHTML = `<div class="card-header"><div class="card-title"><span class="card-icon">🏆</span> Systemic Impact Ranking</div></div>`;

  const wrapper = el('div', { className: 'table-wrapper' });
  const table = el('table');
  table.innerHTML = `<thead><tr>
        <th>Rank</th><th>Subdit</th><th>Direktorat</th><th>L3</th>
        <th>KH (Capital)</th><th>PS<sub>eff</sub> (Cognitive)</th><th>AC (Risk Exp.)</th>
        <th>Systemic Impact</th><th>Profile</th><th style="text-align:center">Aksi</th>
    </tr></thead>`;

  const tbody = el('tbody');
  jobEval.forEach(j => {
    const profileColor = j.profile.includes('Up') ? 'teal' : j.profile.includes('Down') ? 'purple' : 'blue';
    const tr = el('tr');
    tr.innerHTML = `
            <td class="mono text-center"><strong>${j.rank}</strong></td>
            <td><strong>${j.subdit}</strong></td>
            <td style="font-size:0.75rem">${j.direktorat}</td>
            <td class="mono text-center">${j.l3Count}</td>
            <td class="mono text-center">${formatNumber(j.knowHowScore)}</td>
            <td class="mono text-center">${formatNumber(j.problemSolvingEffective)}</td>
            <td class="mono text-center">${formatNumber(j.accountabilityScore)}</td>
            <td class="mono text-center"><strong>${formatNumber(j.jobSizeIndex)}</strong></td>
            <td><span class="badge badge-${profileColor}">${j.profile}</span></td>
            <td style="text-align:center"></td>
        `;

    const actionTd = tr.querySelector('td:last-child');
    const downloadBtn = el('button', {
      className: 'btn btn-outline btn-sm',
      title: `Unduh Uraian Jabatan — ${j.subdit}`,
      innerHTML: '📄',
      style: { padding: '2px 8px', fontSize: '0.8rem', cursor: 'pointer' },
      onClick: () => {
        exportJobDescPDF({
          subdit: j.subdit,
          orgStructure: appData.orgStructure,
          processes: appData.processes,
          ownership: appData.ownership,
          scoring: appData.scoring,
          workloadData: appData.workloadData,
          jobEvalResult: j
        });
      }
    });
    actionTd.appendChild(downloadBtn);
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrapper.appendChild(table);
  card.appendChild(wrapper);
  container.appendChild(card);

  // Stage Breakdown for top subdit
  if (jobEval.length > 0) {
    const top = jobEval[0];
    const breakdownCard = el('div', { className: 'card', style: { marginTop: '16px' } });
    breakdownCard.innerHTML = `
            <div class="card-header">
                <div class="card-title"><span class="card-icon">🔍</span> Stage Breakdown — ${top.subdit}</div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
                <div style="text-align:center;padding:12px;background:rgba(99,102,241,0.08);border-radius:8px">
                    <div style="font-size:0.65rem;color:var(--text-muted);text-transform:uppercase">Stage 1: Capital</div>
                    <div style="font-size:1.2rem;font-weight:700;color:#a78bfa;font-family:var(--font-mono)">${formatNumber(top.stageBreakdown?.stage1_capitalFormation || 0)}</div>
                </div>
                <div style="text-align:center;padding:12px;background:rgba(58,183,191,0.08);border-radius:8px">
                    <div style="font-size:0.65rem;color:var(--text-muted);text-transform:uppercase">Stage 2: Cognitive</div>
                    <div style="font-size:1.2rem;font-weight:700;color:#60a5fa;font-family:var(--font-mono)">${formatNumber(top.stageBreakdown?.stage2_cognitiveTransformation || 0)}</div>
                    <div style="font-size:0.6rem;color:var(--text-muted)">√KH mod: ${top.stageBreakdown?.stage2_sqrtModifier || 0}</div>
                </div>
                <div style="text-align:center;padding:12px;background:rgba(94,151,165,0.08);border-radius:8px">
                    <div style="font-size:0.65rem;color:var(--text-muted);text-transform:uppercase">Stage 3: Risk Exp.</div>
                    <div style="font-size:1.2rem;font-weight:700;color:#2dd4bf;font-family:var(--font-mono)">${formatNumber(top.stageBreakdown?.stage3_delegatedRiskExposure || 0)}</div>
                </div>
                <div style="text-align:center;padding:12px;background:rgba(249,115,22,0.08);border-radius:8px;border:1px solid rgba(249,115,22,0.2)">
                    <div style="font-size:0.65rem;color:var(--text-muted);text-transform:uppercase">Stage 4: Impact</div>
                    <div style="font-size:1.2rem;font-weight:700;color:#f97316;font-family:var(--font-mono)">${formatNumber(top.stageBreakdown?.stage4_systemicImpact || 0)}</div>
                </div>
            </div>
        `;
    container.appendChild(breakdownCard);
  }
}

// ============================================================
// SCORING MATRIX TAB
// ============================================================
function renderScoringMatrix(container, processes, ownership, scoring) {
  const accountable = ownership.filter(o => o.accountable);
  const scoringMap = {};
  scoring.forEach(s => { scoringMap[s.l3Id] = s; });

  const card = el('div', { className: 'card' });
  card.innerHTML = `
        <div class="card-header">
            <div class="card-title"><span class="card-icon">📝</span> Editable Scoring Matrix</div>
            <span class="badge badge-teal">Editable</span>
        </div>
        <div class="text-muted mb-4" style="font-size:0.7rem">Score each L3 process on 12 dimensions. Changes auto-save. 4 new dimensions: Freedom to Act, Regulatory Exposure, Reputational Risk, ESG Impact.</div>

        <details style="margin-bottom:16px;background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:12px;padding:14px">
            <summary style="cursor:pointer;font-weight:700;font-size:0.78rem;color:var(--text-heading)">📖 Keterangan Kolom — Klik untuk melihat penjelasan lengkap</summary>
            <div style="margin-top:12px;display:grid;grid-template-columns:1fr;gap:8px;font-size:0.68rem">

                <div style="font-weight:700;color:#a78bfa;font-size:0.72rem;margin-bottom:2px">Stage 1 — Capital Formation (Know-How)</div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(99,102,241,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#c4b5fd">Dom.</div>
                    <div style="color:var(--text-secondary)">Domain Count</div>
                    <div style="color:var(--text-muted)">Jumlah domain pengetahuan yang dibutuhkan (teknis, manajemen, regulasi, dll)</div>
                    <div style="color:var(--text-muted);text-align:right">1 – 20</div>
                </div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(99,102,241,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#c4b5fd">Reg.I</div>
                    <div style="color:var(--text-secondary)">Regulatory Intensity</div>
                    <div style="color:var(--text-muted)">Intensitas regulasi yang mengatur proses (1=minim, 5=sangat ketat/OJK/BI)</div>
                    <div style="color:var(--text-muted);text-align:right">1 – 5</div>
                </div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(99,102,241,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#c4b5fd">Spec.</div>
                    <div style="color:var(--text-secondary)">Specialization Level</div>
                    <div style="color:var(--text-muted)">Tingkat spesialisasi teknis yang dibutuhkan (1=umum, 5=sangat spesialis)</div>
                    <div style="color:var(--text-muted);text-align:right">1 – 5</div>
                </div>

                <div style="font-weight:700;color:#60a5fa;font-size:0.72rem;margin-top:8px;margin-bottom:2px">Stage 2 — Cognitive Transformation (Problem Solving)</div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(58,183,191,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#93c5fd">Cmplx</div>
                    <div style="color:var(--text-secondary)">Complexity Score</div>
                    <div style="color:var(--text-muted)">Tingkat kompleksitas pemecahan masalah (1=rutin/prosedural, 5=sangat kompleks/inovatif)</div>
                    <div style="color:var(--text-muted);text-align:right">1 – 5</div>
                </div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(58,183,191,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#93c5fd">Inter.</div>
                    <div style="color:var(--text-secondary)">Interdependency Count</div>
                    <div style="color:var(--text-muted)">Jumlah proses lain yang saling bergantung dengan proses ini</div>
                    <div style="color:var(--text-muted);text-align:right">0 – 20</div>
                </div>

                <div style="font-weight:700;color:#2dd4bf;font-size:0.72rem;margin-top:8px;margin-bottom:2px">Stage 3 — Delegated Risk Exposure (Accountability)</div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(94,151,165,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#5eead4">Strat.</div>
                    <div style="color:var(--text-secondary)">Strategic Impact</div>
                    <div style="color:var(--text-muted)">Dampak strategis terhadap tujuan organisasi (1=operasional, 5=transformasional)</div>
                    <div style="color:var(--text-muted);text-align:right">1 – 5</div>
                </div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(94,151,165,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#5eead4">Risk</div>
                    <div style="color:var(--text-secondary)">Risk Exposure</div>
                    <div style="color:var(--text-muted)">Paparan risiko operasional dan finansial (1=rendah, 5=sangat tinggi)</div>
                    <div style="color:var(--text-muted);text-align:right">1 – 5</div>
                </div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(94,151,165,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#5eead4">Fin.S</div>
                    <div style="color:var(--text-secondary)">Financial Sensitivity</div>
                    <div style="color:var(--text-muted)">Sensitivitas dampak finansial dari proses ini (0.0=tidak ada, 1.0=sangat besar)</div>
                    <div style="color:var(--text-muted);text-align:right">0.0 – 1.0</div>
                </div>

                <div style="font-weight:700;color:#f97316;font-size:0.72rem;margin-top:8px;margin-bottom:2px">Systemic Exposure Scale (4 Dimensi Baru)</div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(249,115,22,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#fdba74">FtA</div>
                    <div style="color:var(--text-secondary)">Freedom to Act</div>
                    <div style="color:var(--text-muted)">Tingkat otonomi keputusan tanpa persetujuan atasan (1=sangat terikat SOP, 5=penuh diskresi)</div>
                    <div style="color:var(--text-muted);text-align:right">1 – 5</div>
                </div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(249,115,22,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#fdba74">Reg.E</div>
                    <div style="color:var(--text-secondary)">Regulatory Exposure</div>
                    <div style="color:var(--text-muted)">Paparan terhadap sanksi regulasi eksternal (1=minim, 5=langsung OJK/BI/BPK)</div>
                    <div style="color:var(--text-muted);text-align:right">1 – 5</div>
                </div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(249,115,22,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#fdba74">Rep.R</div>
                    <div style="color:var(--text-secondary)">Reputational Risk</div>
                    <div style="color:var(--text-muted)">Risiko terhadap reputasi organisasi jika terjadi kegagalan (1=internal, 5=nasional/publik)</div>
                    <div style="color:var(--text-muted);text-align:right">1 – 5</div>
                </div>
                <div style="display:grid;grid-template-columns:70px 180px 1fr 80px;gap:6px;align-items:center;padding:6px 8px;background:rgba(249,115,22,0.05);border-radius:8px">
                    <div style="font-weight:700;color:#fdba74">ESG</div>
                    <div style="color:var(--text-secondary)">ESG Impact</div>
                    <div style="color:var(--text-muted)">Dampak terhadap Environmental, Social, Governance (1=tidak relevan, 5=sangat signifikan)</div>
                    <div style="color:var(--text-muted);text-align:right">1 – 5</div>
                </div>
            </div>
        </details>
    `;

  const wrapper = el('div', { className: 'table-wrapper', style: { maxHeight: '500px', overflowY: 'auto' } });
  const table = el('table');
  table.innerHTML = `<thead><tr>
        <th>L3 ID</th><th>Process</th><th>Subdit</th>
        <th title="Strategic Impact (1-5)">Strat.</th>
        <th title="Risk Exposure (1-5)">Risk</th>
        <th title="Financial Sensitivity (0-1)">Fin.S</th>
        <th title="Complexity Score (1-5)">Cmplx</th>
        <th title="Interdependency Count">Inter.</th>
        <th title="Domain Count">Dom.</th>
        <th title="Regulatory Intensity (1-5)">Reg.I</th>
        <th title="Specialization Level (1-5)">Spec.</th>
        <th title="Freedom to Act (1-5)" style="background:rgba(249,115,22,0.1)">FtA</th>
        <th title="Regulatory Exposure (1-5)" style="background:rgba(249,115,22,0.1)">Reg.E</th>
        <th title="Reputational Risk (1-5)" style="background:rgba(249,115,22,0.1)">Rep.R</th>
        <th title="ESG Impact (1-5)" style="background:rgba(249,115,22,0.1)">ESG</th>
    </tr></thead>`;

  const tbody = el('tbody');
  const processMap = {};
  processes.forEach(p => { processMap[p.id] = p; });

  const l3Ids = [...new Set(accountable.map(o => o.l3Id))].sort();

  // Collect unique subdits for dropdown
  const subditSet = new Set();
  l3Ids.forEach(l3Id => {
    const s = accountable.find(o => o.l3Id === l3Id)?.subdit || '';
    if (s) subditSet.add(s);
  });
  const subdits = [...subditSet].sort();

  // Filter bar
  const filterBar = el('div', { style: { display: 'flex', gap: '8px', marginBottom: '12px', alignItems: 'center', flexWrap: 'wrap' } });
  filterBar.innerHTML = `
    <div style="font-size:0.7rem;color:var(--text-muted);font-weight:600">🔍 Filter:</div>
    <input type="text" id="scoring-search" placeholder="Cari proses / L3 ID..." style="flex:1;min-width:140px;padding:6px 10px;font-size:0.72rem;border-radius:8px;border:1px solid var(--border-subtle);background:var(--bg-surface);color:var(--text-primary);outline:none" />
    <select id="scoring-subdit-filter" style="padding:6px 10px;font-size:0.72rem;border-radius:8px;border:1px solid var(--border-subtle);background:var(--bg-surface);color:var(--text-primary);outline:none;min-width:160px">
      <option value="">Semua Subdit</option>
      ${subdits.map(s => `<option value="${s}">${s}</option>`).join('')}
    </select>
    <span id="scoring-count" style="font-size:0.65rem;color:var(--text-muted);white-space:nowrap"></span>
  `;
  card.appendChild(filterBar);

  l3Ids.forEach(l3Id => {
    const process = processMap[l3Id];
    const score = scoringMap[l3Id] || {};
    const subdit = accountable.find(o => o.l3Id === l3Id)?.subdit || '—';

    const tr = el('tr');
    tr.dataset.l3id = l3Id;
    tr.dataset.process = (process?.l3 || '').toLowerCase();
    tr.dataset.subdit = subdit;
    tr.innerHTML = `
            <td class="mono">${l3Id}</td>
            <td style="font-size:0.75rem;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:help" title="${process?.l3 || l3Id}">${process?.l3 || l3Id}</td>
            <td style="font-size:0.7rem">${subdit.replace('Subdit ', '')}</td>
        `;

    const fields = [
      { key: 'strategicImpact', min: 1, max: 5, step: 1 },
      { key: 'riskExposure', min: 1, max: 5, step: 1 },
      { key: 'financialSensitivity', min: 0, max: 1, step: 0.1 },
      { key: 'complexityScore', min: 1, max: 5, step: 1 },
      { key: 'interdependencyCount', min: 0, max: 20, step: 1 },
      { key: 'domainCount', min: 1, max: 10, step: 1 },
      { key: 'regulatoryIntensity', min: 1, max: 5, step: 1 },
      { key: 'specializationLevel', min: 1, max: 5, step: 1 },
      { key: 'freedomToAct', min: 1, max: 5, step: 1, isNew: true },
      { key: 'regulatoryExposure', min: 1, max: 5, step: 1, isNew: true },
      { key: 'reputationalRisk', min: 1, max: 5, step: 1, isNew: true },
      { key: 'esgImpact', min: 1, max: 5, step: 1, isNew: true }
    ];

    fields.forEach(f => {
      const td = el('td', { style: { textAlign: 'center', background: f.isNew ? 'rgba(249,115,22,0.04)' : '' } });
      const input = document.createElement('input');
      input.type = 'number';
      input.className = 'inline-input';
      input.value = score[f.key] !== undefined ? score[f.key] : (f.key === 'freedomToAct' ? 3 : f.min);
      input.min = f.min;
      input.max = f.max;
      input.step = f.step;
      input.style.width = f.step === 0.1 ? '50px' : '42px';

      input.addEventListener('change', debounce(() => {
        let val = parseFloat(input.value);
        val = Math.max(f.min, Math.min(f.max, val));
        input.value = val;
        updateScoring(l3Id, f.key, val);
      }, 200));

      td.appendChild(input);
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  wrapper.appendChild(table);
  card.appendChild(wrapper);
  container.appendChild(card);

  // Wire up filter logic
  const applyFilter = () => {
    const search = (document.getElementById('scoring-search')?.value || '').toLowerCase();
    const subditFilter = document.getElementById('scoring-subdit-filter')?.value || '';
    let visible = 0;
    tbody.querySelectorAll('tr').forEach(tr => {
      const matchText = !search || tr.dataset.l3id.includes(search) || tr.dataset.process.includes(search);
      const matchSubdit = !subditFilter || tr.dataset.subdit === subditFilter;
      const show = matchText && matchSubdit;
      tr.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    const countEl = document.getElementById('scoring-count');
    if (countEl) countEl.textContent = `${visible} / ${l3Ids.length} proses`;
  };
  document.getElementById('scoring-search')?.addEventListener('input', applyFilter);
  document.getElementById('scoring-subdit-filter')?.addEventListener('change', applyFilter);
  applyFilter();
}

function updateScoring(l3Id, field, value) {
  let scoring = load(KEYS.SCORING) || [];
  const idx = scoring.findIndex(s => s.l3Id === l3Id);
  if (idx >= 0) {
    scoring[idx][field] = value;
  } else {
    const newScore = { l3Id };
    newScore[field] = value;
    scoring.push(newScore);
  }
  save(KEYS.SCORING, scoring);
}


// ============================================================
// CHARTS TAB
// ============================================================
function renderCharts(container, normalized) {
  const row = el('div', { className: 'grid-2' });

  const radarCard = el('div', { className: 'card' });
  radarCard.innerHTML = `
        <div class="card-header"><div class="card-title"><span class="card-icon">📡</span> Radar: 3 Causal Factors</div></div>
        <div class="chart-container-square" style="max-width:400px;max-height:400px"><canvas id="m2-radar"></canvas></div>
    `;
  row.appendChild(radarCard);

  const scatterCard = el('div', { className: 'card' });
  scatterCard.innerHTML = `
        <div class="card-header"><div class="card-title"><span class="card-icon">📍</span> AC vs PS<sub>eff</sub> (Agency vs Cognition)</div></div>
        <div class="chart-container"><canvas id="m2-scatter"></canvas></div>
    `;
  row.appendChild(scatterCard);
  container.appendChild(row);

  requestAnimationFrame(() => {
    renderRadar(normalized);
    renderScatter(normalized);
  });
}

function renderRadar(data) {
  const canvas = document.getElementById('m2-radar');
  if (!canvas) return;
  if (radarChart) radarChart.destroy();

  const colors = ['#5E97A5', '#3AB7BF', '#6366F1', '#3AB7BF', '#22c55e', '#F59E0B', '#F97316', '#DC2626', '#F87171', '#6366F1', '#6366f1', '#4C7E8A'];

  radarChart = new Chart(canvas, {
    type: 'radar',
    data: {
      labels: ['Know-How (Capital)', 'PS Effective (Cognitive)', 'Accountability (Risk Exp.)'],
      datasets: data.slice(0, 8).map((d, i) => ({
        label: d.subdit.replace('Subdit ', ''),
        data: [
          d.normalizedScores?.knowHow || 0,
          d.normalizedScores?.problemSolving || 0,
          d.normalizedScores?.accountability || 0
        ],
        borderColor: colors[i % colors.length],
        backgroundColor: colors[i % colors.length] + '15',
        borderWidth: 2,
        pointRadius: 4,
        pointBackgroundColor: colors[i % colors.length]
      }))
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        r: {
          beginAtZero: true,
          max: 100,
          ticks: { display: false },
          grid: { color: 'rgba(148,163,184,0.08)' },
          pointLabels: { color: '#94a3b8', font: { size: 10 } },
          angleLines: { color: 'rgba(148,163,184,0.08)' }
        }
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#94a3b8', font: { size: 9 }, boxWidth: 12, padding: 8 }
        },
        tooltip: { backgroundColor: '#1a2035', borderColor: 'rgba(148,163,184,0.2)', borderWidth: 1, padding: 10 }
      }
    }
  });
}

function renderScatter(data) {
  const canvas = document.getElementById('m2-scatter');
  if (!canvas) return;
  if (scatterChart) scatterChart.destroy();

  const points = data.map(d => ({
    x: d.accountabilityScore,
    y: d.problemSolvingEffective,
    label: d.subdit
  }));

  scatterChart = new Chart(canvas, {
    type: 'scatter',
    data: {
      datasets: [{
        data: points,
        backgroundColor: points.map(p => {
          const ratio = p.x > 0 ? p.y / p.x : 1;
          if (ratio > 1.15) return '#6366F1';
          if (ratio < 0.85) return '#5E97A5';
          return '#3AB7BF';
        }),
        pointRadius: 8,
        pointHoverRadius: 12,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.1)'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        x: {
          title: { display: true, text: 'Accountability (Delegated Risk) →', color: '#94a3b8', font: { size: 11 } },
          grid: { color: 'rgba(148,163,184,0.08)' },
          ticks: { color: '#64748b' }
        },
        y: {
          title: { display: true, text: '← PS Effective (Cognitive Transformation)', color: '#94a3b8', font: { size: 11 } },
          grid: { color: 'rgba(148,163,184,0.08)' },
          ticks: { color: '#64748b' }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.raw.label}: AC=${formatNumber(ctx.raw.x)}, PS_eff=${formatNumber(ctx.raw.y)}`
          },
          backgroundColor: '#1a2035',
          borderColor: 'rgba(148,163,184,0.2)',
          borderWidth: 1,
          padding: 10
        }
      }
    },
    plugins: [{
      id: 'profileLine',
      beforeDraw: (chart) => {
        const { ctx, chartArea: { left, right, top, bottom }, scales: { x, y } } = chart;
        const maxVal = Math.max(x.max, y.max);
        const x0 = x.getPixelForValue(0);
        const y0 = y.getPixelForValue(0);
        const x1 = x.getPixelForValue(maxVal);
        const y1 = y.getPixelForValue(maxVal);
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '9px Inter, sans-serif';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
        ctx.fillText('Up (AC>PS)', right - 80, bottom - 10);
        ctx.fillText('Down (PS>AC)', left + 10, top + 15);
        ctx.restore();
      }
    }]
  });
}


// ============================================================
// ROBUSTNESS TAB (4 mandatory tests)
// ============================================================
function renderRobustness(container, ownership, scoring, exponents, orgStructure) {
  const robustCard = el('div', { className: 'card' });
  robustCard.innerHTML = `
        <div class="card-header">
            <div class="card-title"><span class="card-icon">🔬</span> Robustness Tests — 4 Pengujian Wajib</div>
            <div class="badge badge-purple">Pre-Finalization</div>
        </div>
        <div class="text-muted mb-4" style="font-size:0.7rem">
            Model <strong>tidak boleh digunakan</strong> jika gagal uji stabilitas ini.
            Jalankan sebelum finalisasi ranking Job Size Index.
        </div>
    `;

  const resultsDiv = el('div');

  // Run all 4 tests
  const sensitivity = sensitivityTest(ownership, scoring, exponents, orgStructure);
  const extreme = extremeScenarioTest(ownership, scoring, exponents, orgStructure);
  const correlation = correlationTest(ownership, scoring, exponents, orgStructure);
  const distribution = distributionTest(ownership, scoring, exponents, orgStructure);

  // Test 1: Sensitivity
  const sensCard = createTestCard(
    '1. Sensitivity Test',
    `Stabilitas ranking saat α, β, γ berubah ±10%`,
    sensitivity.overallStatus,
    `Avg Stability: ${sensitivity.avgStability}%`
  );
  const sensTable = el('table', { style: { fontSize: '0.75rem', marginTop: '8px' } });
  sensTable.innerHTML = `<thead><tr><th>Variation</th><th>Rank Changes</th><th>Stability</th><th>Status</th></tr></thead>`;
  const sensTbody = el('tbody');
  sensitivity.results.forEach(r => {
    const tr = el('tr');
    tr.innerHTML = `
            <td class="mono">${r.variation}</td>
            <td class="mono text-center">${r.rankChanges}</td>
            <td class="mono text-center">${r.stability}%</td>
            <td><span class="badge badge-${r.status === 'PASS' ? 'green' : r.status === 'WARNING' ? 'yellow' : 'red'}">${r.status}</span></td>
        `;
    sensTbody.appendChild(tr);
  });
  sensTable.appendChild(sensTbody);
  sensCard.appendChild(sensTable);
  resultsDiv.appendChild(sensCard);

  // Test 2: Extreme Scenario
  const extCard = createTestCard(
    '2. Extreme Scenario Simulation',
    `Stress test pada peran langka/high specialization`,
    extreme.status,
    `Max/Min Ratio: ${extreme.maxMinRatio}x | Explosion: ${extreme.explosionDetected ? 'YES ⚠️' : 'No ✅'}`
  );
  if (extreme.extremeSubdits.length > 0) {
    const extList = el('div', { style: { fontSize: '0.72rem', marginTop: '8px' } });
    extList.innerHTML = '<strong>Extreme subdits:</strong><br>' +
      extreme.extremeSubdits.map(s => `• ${s.subdit}: z-score=${s.zScore} (Job Size: ${s.jobSize})`).join('<br>');
    extCard.appendChild(extList);
  }
  resultsDiv.appendChild(extCard);

  // Test 3: Correlation
  const corrCard = createTestCard(
    '3. Correlation / Multicollinearity Test',
    `Risk Exposure tidak boleh menduplikasi Specialization`,
    correlation.status,
    `Multicollinearity Risk: ${correlation.multicollinearityRisk}`
  );
  if (correlation.correlations) {
    const corrTable = el('table', { style: { fontSize: '0.75rem', marginTop: '8px' } });
    corrTable.innerHTML = '<thead><tr><th>Pair</th><th>Correlation</th><th>Note</th></tr></thead>';
    const corrTbody = el('tbody');
    correlation.correlations.forEach(c => {
      const tr = el('tr');
      const absCor = Math.abs(c.value);
      const color = absCor > 0.85 ? 'red' : absCor > 0.7 ? 'yellow' : 'green';
      tr.innerHTML = `
                <td class="mono">${c.pair}</td>
                <td class="mono text-center"><span class="badge badge-${color}">${c.value}</span></td>
                <td style="font-size:0.65rem;color:var(--text-muted)">${c.note}</td>
            `;
      corrTbody.appendChild(tr);
    });
    corrTable.appendChild(corrTbody);
    corrCard.appendChild(corrTable);
  }
  resultsDiv.appendChild(corrCard);

  // Test 4: Distribution
  const distCard = createTestCard(
    '4. Distribution Analysis',
    `Log-normality check pada distribusi Job Size Index`,
    distribution.status,
    distribution.interpretation || 'N/A'
  );
  if (distribution.sampleSize) {
    const distInfo = el('div', { style: { fontSize: '0.72rem', marginTop: '8px', display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' } });
    distInfo.innerHTML = `
            <div style="text-align:center;padding:8px;background:var(--bg-surface);border-radius:8px">
                <div style="font-size:0.6rem;color:var(--text-muted)">SKEWNESS</div>
                <div class="mono" style="font-weight:700">${distribution.skewness}</div>
            </div>
            <div style="text-align:center;padding:8px;background:var(--bg-surface);border-radius:8px">
                <div style="font-size:0.6rem;color:var(--text-muted)">KURTOSIS</div>
                <div class="mono" style="font-weight:700">${distribution.kurtosis}</div>
            </div>
            <div style="text-align:center;padding:8px;background:var(--bg-surface);border-radius:8px">
                <div style="font-size:0.6rem;color:var(--text-muted)">JARQUE-BERA</div>
                <div class="mono" style="font-weight:700">${distribution.jarqueBera}</div>
                <div style="font-size:0.55rem;color:var(--text-muted)">Threshold: 5.99</div>
            </div>
        `;
    distCard.appendChild(distInfo);
  }
  resultsDiv.appendChild(distCard);

  // Overall verdict
  const allStatuses = [sensitivity.overallStatus, extreme.status, correlation.status, distribution.status];
  const passCount = allStatuses.filter(s => s === 'PASS').length;
  const failCount = allStatuses.filter(s => s === 'FAIL').length;

  const verdictDiv = el('div', { style: { marginTop: '16px', padding: '16px', borderRadius: '12px' } });
  if (failCount > 0) {
    verdictDiv.style.background = 'rgba(220,38,38,0.06)';
    verdictDiv.style.border = '1px solid rgba(220,38,38,0.2)';
    verdictDiv.innerHTML = `<div style="font-weight:700;color:var(--status-red);font-size:0.85rem">⚠️ Model Tidak Stabil — ${failCount} test GAGAL</div>
            <div style="font-size:0.72rem;color:var(--text-secondary);margin-top:4px">Perbaiki konfigurasi exponent atau review data scoring sebelum finalisasi.</div>`;
  } else if (passCount === 4) {
    verdictDiv.style.background = 'rgba(34,197,94,0.06)';
    verdictDiv.style.border = '1px solid rgba(34,197,94,0.2)';
    verdictDiv.innerHTML = `<div style="font-weight:700;color:var(--status-green);font-size:0.85rem">✅ Model Stabil — Semua 4 Test PASS</div>
            <div style="font-size:0.72rem;color:var(--text-secondary);margin-top:4px">Ranking Job Size Index siap untuk digunakan.</div>`;
  } else {
    verdictDiv.style.background = 'rgba(245,158,11,0.06)';
    verdictDiv.style.border = '1px solid rgba(245,158,11,0.2)';
    verdictDiv.innerHTML = `<div style="font-weight:700;color:var(--status-yellow);font-size:0.85rem">⚡ Perhatian — ${passCount}/4 Test PASS</div>
            <div style="font-size:0.72rem;color:var(--text-secondary);margin-top:4px">Model dapat digunakan dengan catatan. Review test WARNING sebelum finalisasi.</div>`;
  }
  resultsDiv.appendChild(verdictDiv);



  robustCard.appendChild(resultsDiv);
  container.appendChild(robustCard);
}

function createTestCard(title, desc, status, detail) {
  const statusColors = { PASS: 'green', WARNING: 'yellow', FAIL: 'red', INSUFFICIENT_DATA: 'purple' };
  const card = el('div', { style: { marginBottom: '16px', padding: '16px', background: 'var(--bg-surface)', borderRadius: '12px', border: '1px solid var(--border-subtle)' } });
  card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <div style="font-weight:700;color:var(--text-heading);font-size:0.82rem">${title}</div>
            <span class="badge badge-${statusColors[status] || 'blue'}">${status}</span>
        </div>
        <div style="font-size:0.7rem;color:var(--text-muted);margin-bottom:4px">${desc}</div>
        <div style="font-size:0.72rem;color:var(--text-secondary)">${detail}</div>
    `;
  return card;
}
