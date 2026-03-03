/**
 * Module 3 — Workload Analysis
 * Load Index, Load Hours, Gini Coefficient, Heatmap, Imbalance Detection
 */

import Chart from 'chart.js/auto';
import { el, formatNumber, getGiniLabel, debounce, EventBus } from '../utils/helpers.js';
import { save, load, KEYS } from '../data/store.js';
import { analyzeWorkload, getHeatLevel } from '../engine/workloadAnalysis.js';

let barChart = null;
let giniChart = null;

export function renderModule3(container, { orgStructure, ownership, workloadData, processes }) {
    container.innerHTML = '';

    const analysis = analyzeWorkload(ownership, workloadData, orgStructure);
    const giniInfo = getGiniLabel(analysis.gini);

    // Header
    container.appendChild(el('div', { className: 'module-header' }, [
        el('h2', { textContent: '📦 Workload Analysis' }),
        el('p', { className: 'module-desc', textContent: 'Measure relative and actual workload per Subdit. Detect imbalances using Gini Coefficient and heatmap visualization.' })
    ]));

    // Metrics
    const metricsGrid = el('div', { className: 'metrics-grid' });
    metricsGrid.innerHTML = `
    <div class="metric-card ${giniInfo.color}">
      <div class="metric-label">Gini Coefficient</div>
      <div class="metric-value">${analysis.gini.toFixed(3)}</div>
      <div class="metric-sub">${giniInfo.label}</div>
    </div>
    <div class="metric-card blue">
      <div class="metric-label">Avg Load Index</div>
      <div class="metric-value">${formatNumber(analysis.avgLoad)}</div>
      <div class="metric-sub">Across ${analysis.results.length} Subdits</div>
    </div>
    <div class="metric-card teal">
      <div class="metric-label">Max Load</div>
      <div class="metric-value">${analysis.maxLoad}</div>
      <div class="metric-sub">${analysis.results[0]?.subdit || '—'}</div>
    </div>
    <div class="metric-card ${analysis.imbalanceDetected ? 'red' : 'green'}">
      <div class="metric-label">Imbalance</div>
      <div class="metric-value">${analysis.imbalanceDetected ? '⚠️' : '✅'}</div>
      <div class="metric-sub">${analysis.overloaded.length} overloaded, ${analysis.underloaded.length} underloaded</div>
    </div>
  `;
    container.appendChild(metricsGrid);

    // Imbalance Alerts
    if (analysis.imbalanceDetected) {
        const alertsDiv = el('div', { className: 'section' });
        analysis.overloaded.forEach(o => {
            alertsDiv.appendChild(el('div', {
                className: 'alert alert-warning',
                innerHTML: `<span class="alert-icon">⚡</span><div><strong>Overloaded:</strong> ${o.subdit} — Load Index ${o.loadIndex} (${formatNumber(o.loadIndex / analysis.avgLoad * 100)}% of avg)</div>`
            }));
        });
        analysis.underloaded.forEach(o => {
            alertsDiv.appendChild(el('div', {
                className: 'alert alert-info',
                innerHTML: `<span class="alert-icon">💤</span><div><strong>Underloaded:</strong> ${o.subdit} — Load Index ${o.loadIndex} (${formatNumber(o.loadIndex / analysis.avgLoad * 100)}% of avg)</div>`
            }));
        });
        container.appendChild(alertsDiv);
    }

    // Tabs
    const tabs = el('div', { className: 'tabs' });
    const tabData = [
        { id: 'table', label: '📋 Load Table' },
        { id: 'heatmap', label: '🗺️ Heatmap' },
        { id: 'input', label: '📝 Edit Workload Data' }
    ];
    let activeTab = 'table';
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
            case 'table': renderLoadTable(tabContent, analysis); break;
            case 'heatmap': renderHeatmap(tabContent, analysis); break;
            case 'input': renderWorkloadInput(tabContent, ownership, workloadData, processes); break;
        }
    }
    renderTab();
}

function renderLoadTable(container, analysis) {
    const row = el('div', { className: 'grid-2' });

    // Load Index Table
    const tableCard = el('div', { className: 'card' });
    tableCard.innerHTML = `<div class="card-header"><div class="card-title"><span class="card-icon">📋</span> Workload Index per Subdit</div></div>`;
    const wrapper = el('div', { className: 'table-wrapper' });
    const table = el('table');
    table.innerHTML = `<thead><tr><th>Subdit</th><th>Direktorat</th><th>L3</th><th>Load Index</th><th>Hours/Mo</th><th>Bar</th></tr></thead>`;

    const tbody = el('tbody');
    const maxLoad = analysis.maxLoad || 1;

    analysis.results.forEach(r => {
        const pct = (r.loadIndex / maxLoad) * 100;
        const isOver = r.loadIndex > analysis.avgLoad * 1.5;
        const isUnder = r.loadIndex < analysis.avgLoad * 0.5;

        const tr = el('tr');
        tr.innerHTML = `
      <td><strong>${r.subdit}</strong></td>
      <td style="font-size:0.7rem">${r.direktorat}</td>
      <td class="mono text-center">${r.l3Count}</td>
      <td class="mono text-center ${isOver ? 'badge-red' : isUnder ? 'badge-blue' : ''}" style="font-weight:700">${r.loadIndex}</td>
      <td class="mono text-center">${formatNumber(r.loadHours)}</td>
      <td style="width:30%">
        <div style="background:rgba(148,163,184,0.08);border-radius:4px;height:16px;position:relative;overflow:hidden">
          <div style="background:${isOver ? 'var(--status-red)' : isUnder ? 'var(--accent-blue)' : 'var(--accent-teal)'};height:100%;width:${pct}%;border-radius:4px;transition:width 0.3s"></div>
        </div>
      </td>
    `;
        tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrapper.appendChild(table);
    tableCard.appendChild(wrapper);
    row.appendChild(tableCard);

    // Chart
    const chartCard = el('div', { className: 'card' });
    chartCard.innerHTML = `
    <div class="card-header"><div class="card-title"><span class="card-icon">📊</span> Load Distribution</div></div>
    <div class="chart-container"><canvas id="m3-bar-chart"></canvas></div>
    <div style="text-align:center;margin-top:12px">
      <div class="text-muted" style="font-size:0.7rem">
        Gini Coefficient: <strong style="color:var(--status-${getGiniLabel(analysis.gini).color})">${analysis.gini.toFixed(3)}</strong> — ${getGiniLabel(analysis.gini).label}
      </div>
    </div>
  `;
    row.appendChild(chartCard);
    container.appendChild(row);

    requestAnimationFrame(() => {
        const canvas = document.getElementById('m3-bar-chart');
        if (!canvas) return;
        if (barChart) barChart.destroy();

        const sorted = [...analysis.results].sort((a, b) => b.loadIndex - a.loadIndex);

        barChart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: sorted.map(r => r.subdit.replace('Subdit ', '')),
                datasets: [
                    {
                        label: 'Load Index',
                        data: sorted.map(r => r.loadIndex),
                        backgroundColor: sorted.map(r =>
                            r.loadIndex > analysis.avgLoad * 1.5 ? '#ef4444' :
                                r.loadIndex < analysis.avgLoad * 0.5 ? '#3AB7BF' : '#5E97A5'
                        ),
                        borderRadius: 4,
                        barPercentage: 0.6
                    }
                ]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: true,
                scales: {
                    x: { grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#64748b' } },
                    y: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 10 } } }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#1a2035', borderColor: 'rgba(148,163,184,0.2)', borderWidth: 1, padding: 10,
                        callbacks: { label: ctx => `Load: ${ctx.raw}` }
                    }
                }
            }
        });
    });
}

function renderHeatmap(container, analysis) {
    const card = el('div', { className: 'card' });
    card.innerHTML = `<div class="card-header"><div class="card-title"><span class="card-icon">🗺️</span> Workload Heatmap per Direktorat</div></div>`;

    const content = el('div', { style: { padding: '8px' } });

    Object.entries(analysis.direktoratHeatmap).forEach(([direktorat, subdits]) => {
        const section = el('div', { className: 'mb-6' });
        section.appendChild(el('div', {
            textContent: direktorat,
            style: { fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-heading)', marginBottom: '8px' }
        }));

        const grid = el('div', {
            className: 'heatmap-grid',
            style: { gridTemplateColumns: `repeat(${Math.min(subdits.length, 4)}, 1fr)` }
        });

        subdits.forEach(s => {
            const level = getHeatLevel(s.loadIndex, analysis.maxLoad);
            const cell = el('div', { className: `heatmap-cell heat-${level}` });
            cell.innerHTML = `
        <div style="font-size:0.65rem;opacity:0.7;margin-bottom:2px">${s.subdit.replace('Subdit ', '')}</div>
        <div style="font-size:1.3rem;font-weight:700">${s.loadIndex}</div>
        <div style="font-size:0.6rem;opacity:0.6;margin-top:2px">${s.loadHours}h/mo</div>
      `;
            cell.title = `${s.subdit}: Load Index ${s.loadIndex}, ${s.loadHours} hrs/month`;
            grid.appendChild(cell);
        });

        section.appendChild(grid);
        content.appendChild(section);
    });

    // Legend
    const legend = el('div', { style: { display: 'flex', gap: '4px', alignItems: 'center', marginTop: '16px', justifyContent: 'center' } });
    legend.innerHTML = `
    <span style="font-size:0.65rem;color:var(--text-muted)">Low</span>
    ${[1, 2, 3, 4, 5, 6, 7].map(l => `<div class="heatmap-cell heat-${l}" style="width:24px;height:16px;padding:0;margin:0"></div>`).join('')}
    <span style="font-size:0.65rem;color:var(--text-muted)">High</span>
  `;
    content.appendChild(legend);

    card.appendChild(content);
    container.appendChild(card);
}

function renderWorkloadInput(container, ownership, workloadData, processes) {
    const accountable = ownership.filter(o => o.accountable);
    const workloadMap = {};
    workloadData.forEach(w => { workloadMap[w.l3Id] = w; });

    // Build process name lookup
    const processNameMap = {};
    (processes || []).forEach(p => { processNameMap[p.id] = p.l3; });

    const card = el('div', { className: 'card' });
    card.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">📝</span> Edit Workload Parameters</div>
      <span class="badge badge-teal">Editable</span>
    </div>
    <div class="text-muted mb-4" style="font-size:0.7rem">
      <strong>Level 1</strong>: Load Index = Σ(Structural Weight × Volume Category) | 
      <strong>Level 2</strong>: Load Hours = Σ(Standard Time × Volume/Month)
    </div>
  `;

    const l3Ids = [...new Set(accountable.map(o => o.l3Id))].sort();

    // Collect unique subdits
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
      <input type="text" id="workload-search" placeholder="Cari proses / L3 ID..." style="flex:1;min-width:140px;padding:6px 10px;font-size:0.72rem;border-radius:8px;border:1px solid var(--border-subtle);background:var(--bg-surface);color:var(--text-primary);outline:none" />
      <select id="workload-subdit-filter" style="padding:6px 10px;font-size:0.72rem;border-radius:8px;border:1px solid var(--border-subtle);background:var(--bg-surface);color:var(--text-primary);outline:none;min-width:160px">
        <option value="">Semua Subdit</option>
        ${subdits.map(s => `<option value="${s}">${s}</option>`).join('')}
      </select>
      <span id="workload-count" style="font-size:0.65rem;color:var(--text-muted);white-space:nowrap"></span>
    `;
    card.appendChild(filterBar);

    const wrapper = el('div', { className: 'table-wrapper', style: { maxHeight: '500px', overflowY: 'auto' } });
    const table = el('table');
    table.innerHTML = `<thead><tr>
    <th>L3 ID</th><th>Process Name</th><th>Subdit</th>
    <th>Struct. Weight (1-5)</th><th>Volume Cat. (1-5)</th>
    <th>Std Time (hrs)</th><th>Vol/Month</th><th>L1 Load</th><th>L2 Hours</th>
  </tr></thead>`;

    const tbody = el('tbody');

    l3Ids.forEach(l3Id => {
        const subdit = accountable.find(o => o.l3Id === l3Id)?.subdit || '—';
        const processName = processNameMap[l3Id] || '—';
        const w = workloadMap[l3Id] || { structuralWeight: 1, volumeCategory: 1, standardTimeHours: 0, volumePerMonth: 0 };

        const tr = el('tr');
        tr.dataset.l3id = l3Id;
        tr.dataset.process = (processName || '').toLowerCase();
        tr.dataset.subdit = subdit;

        const l1Load = w.structuralWeight * w.volumeCategory;
        const l2Hours = w.standardTimeHours * w.volumePerMonth;

        tr.innerHTML = `
      <td class="mono">${l3Id}</td>
      <td style="font-size:0.7rem;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:help" title="${processName}">${processName}</td>
      <td style="font-size:0.7rem">${subdit.replace('Subdit ', '')}</td>
    `;

        // Track current values for inline recalculation
        const currentValues = {
            structuralWeight: w.structuralWeight,
            volumeCategory: w.volumeCategory,
            standardTimeHours: w.standardTimeHours,
            volumePerMonth: w.volumePerMonth
        };

        const l1Cell = el('td', { className: 'mono text-center', textContent: l1Load, style: { fontWeight: '600' } });
        const l2Cell = el('td', { className: 'mono text-center', textContent: formatNumber(l2Hours) });

        const fields = [
            { key: 'structuralWeight', val: w.structuralWeight, min: 1, max: 5, step: 1 },
            { key: 'volumeCategory', val: w.volumeCategory, min: 1, max: 5, step: 1 },
            { key: 'standardTimeHours', val: w.standardTimeHours, min: 0, max: 100, step: 0.5 },
            { key: 'volumePerMonth', val: w.volumePerMonth, min: 0, max: 200, step: 1 }
        ];

        fields.forEach(f => {
            const td = el('td', { style: { textAlign: 'center' } });
            const input = document.createElement('input');
            input.type = 'number';
            input.className = 'inline-input';
            input.value = f.val;
            input.min = f.min;
            input.max = f.max;
            input.step = f.step;
            input.style.width = f.step >= 1 ? '48px' : '56px';
            input.addEventListener('change', debounce(() => {
                const newVal = parseFloat(input.value) || 0;
                currentValues[f.key] = newVal;
                // Update computed cells inline
                l1Cell.textContent = currentValues.structuralWeight * currentValues.volumeCategory;
                l2Cell.textContent = formatNumber(currentValues.standardTimeHours * currentValues.volumePerMonth);
                // Save without triggering full re-render
                updateWorkloadSilent(l3Id, f.key, newVal);
            }, 200));
            td.appendChild(input);
            tr.appendChild(td);
        });

        tr.appendChild(l1Cell);
        tr.appendChild(l2Cell);

        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    wrapper.appendChild(table);
    card.appendChild(wrapper);
    container.appendChild(card);

    // Wire up filter logic
    const applyFilter = () => {
        const search = (document.getElementById('workload-search')?.value || '').toLowerCase();
        const subditFilter = document.getElementById('workload-subdit-filter')?.value || '';
        let visible = 0;
        tbody.querySelectorAll('tr').forEach(tr => {
            const matchText = !search || tr.dataset.l3id.includes(search) || tr.dataset.process.includes(search);
            const matchSubdit = !subditFilter || tr.dataset.subdit === subditFilter;
            const show = matchText && matchSubdit;
            tr.style.display = show ? '' : 'none';
            if (show) visible++;
        });
        const countEl = document.getElementById('workload-count');
        if (countEl) countEl.textContent = `${visible} / ${l3Ids.length} proses`;
    };
    document.getElementById('workload-search')?.addEventListener('input', applyFilter);
    document.getElementById('workload-subdit-filter')?.addEventListener('change', applyFilter);
    applyFilter();
}

function updateWorkloadSilent(l3Id, field, value) {
    let workload = load(KEYS.WORKLOAD) || [];
    const idx = workload.findIndex(w => w.l3Id === l3Id);
    if (idx >= 0) {
        workload[idx][field] = value;
    } else {
        const newW = { l3Id, structuralWeight: 1, volumeCategory: 1, standardTimeHours: 0, volumePerMonth: 0 };
        newW[field] = value;
        workload.push(newW);
    }
    save(KEYS.WORKLOAD, workload);
}
