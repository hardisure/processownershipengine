/**
 * Module 4 — Organizational Design Simulator
 * Drag-and-drop L3 reassignment, Split/Merge/Add, Before/After comparison
 */

import Sortable from 'sortablejs';
import Chart from 'chart.js/auto';
import { el, formatNumber, formatPercent, getACIColor, getGiniLabel, EventBus } from '../utils/helpers.js';
import { save, load, KEYS } from '../data/store.js';
import { cloneState, moveProcess, splitSubdit, mergeSubdits, addSubdit, calculateMetrics, compareMetrics } from '../engine/simulator.js';

let simOwnership = null;
let simOrgStructure = null;
let beforeMetrics = null;
let comparison = null;

export function renderModule4(container, appData) {
  container.innerHTML = '';

  const { processes, orgStructure, ownership, scoring, workloadData, weights } = appData;

  // Initialize simulation state as clone
  if (!simOwnership) {
    const cloned = cloneState(ownership, orgStructure);
    simOwnership = cloned.ownership;
    simOrgStructure = cloned.orgStructure;
  }

  beforeMetrics = calculateMetrics(processes, ownership, orgStructure, scoring, workloadData, weights);
  const afterMetrics = calculateMetrics(processes, simOwnership, simOrgStructure, scoring, workloadData, weights);
  comparison = compareMetrics(beforeMetrics, afterMetrics);

  // Header
  container.appendChild(el('div', { className: 'module-header' }, [
    el('h2', { textContent: '🔧 Organizational Design Simulator' }),
    el('p', { className: 'module-desc', textContent: 'Test alternative organizational designs by moving L3 processes between Subdits. All metrics are recalculated in real-time.' })
  ]));

  // Action Bar
  const actionBar = el('div', { className: 'flex-between mb-6' });
  actionBar.innerHTML = `<div class="btn-group">
    <button class="btn btn-primary btn-sm" id="sim-split-btn">✂️ Split Subdit</button>
    <button class="btn btn-secondary btn-sm" id="sim-merge-btn">🔗 Merge Subdits</button>
    <button class="btn btn-secondary btn-sm" id="sim-add-btn">➕ Add Subdit</button>
  </div>`;
  const resetBtn = el('button', { className: 'btn btn-danger btn-sm', textContent: '🔄 Reset to Current' });
  resetBtn.addEventListener('click', () => {
    const cloned = cloneState(ownership, orgStructure);
    simOwnership = cloned.ownership;
    simOrgStructure = cloned.orgStructure;
    renderModule4(container, appData);
  });
  actionBar.appendChild(resetBtn);
  container.appendChild(actionBar);

  // Risk Alerts
  if (comparison.risks.length > 0) {
    const alertsDiv = el('div', { className: 'section' });
    comparison.risks.forEach(r => {
      alertsDiv.appendChild(el('div', {
        className: `alert alert-${r.type === 'error' ? 'error' : 'warning'}`,
        innerHTML: `<span class="alert-icon">${r.type === 'error' ? '🔴' : '⚡'}</span><div>${r.message}</div>`
      }));
    });
    container.appendChild(alertsDiv);
  }

  // Delta Metrics
  const deltaGrid = el('div', { className: 'metrics-grid' });
  const aciColor = getACIColor(afterMetrics.processAnalysis.aci);
  deltaGrid.innerHTML = `
    <div class="metric-card ${aciColor}">
      <div class="metric-label">ACI (After)</div>
      <div class="metric-value">${formatPercent(afterMetrics.processAnalysis.aci)}</div>
      <div class="metric-sub">${renderDelta(comparison.aciDelta)}% from current</div>
    </div>
    <div class="metric-card ${getGiniLabel(afterMetrics.workload.gini).color}">
      <div class="metric-label">Gini (After)</div>
      <div class="metric-value">${afterMetrics.workload.gini.toFixed(3)}</div>
      <div class="metric-sub">${renderDelta(comparison.giniDelta)}% from current</div>
    </div>
    <div class="metric-card ${afterMetrics.processAnalysis.orphanCount > 0 ? 'red' : 'green'}">
      <div class="metric-label">Orphans (After)</div>
      <div class="metric-value">${afterMetrics.processAnalysis.orphanCount}</div>
      <div class="metric-sub">was ${comparison.orphansBefore}</div>
    </div>
    <div class="metric-card blue">
      <div class="metric-label">Subdits (After)</div>
      <div class="metric-value">${simOrgStructure.length}</div>
      <div class="metric-sub">was ${orgStructure.length}</div>
    </div>
  `;
  container.appendChild(deltaGrid);

  // Drag & Drop Area
  const dragSection = el('div', { className: 'section' });
  dragSection.appendChild(el('div', { className: 'section-title', textContent: '🔀 Drag & Drop L3 Processes' }));
  dragSection.appendChild(el('p', {
    className: 'text-muted mb-4',
    style: { fontSize: '0.75rem' },
    textContent: 'Drag process cards between Subdits to reassign accountability. Metrics update in real-time.'
  }));

  // Build subdit containers
  const allSubdits = [...new Set(simOrgStructure.map(o => o.subdit))].sort();
  const accountableOwnership = simOwnership.filter(o => o.accountable);
  const subditL3Map = {};
  allSubdits.forEach(s => { subditL3Map[s] = []; });
  accountableOwnership.forEach(o => {
    if (subditL3Map[o.subdit]) subditL3Map[o.subdit].push(o.l3Id);
  });

  const processMap = {};
  processes.forEach(p => { processMap[p.id] = p; });

  // Grid of subdit containers
  const gridCols = Math.min(allSubdits.length, 3);
  const dragGrid = el('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${gridCols}, 1fr)`, gap: '16px' } });

  allSubdits.forEach(subdit => {
    const subditEl = el('div', { className: 'subdit-container', dataset: { subdit } });

    const header = el('div', { className: 'subdit-container-header' });
    header.innerHTML = `
      <div class="subdit-container-title">${subdit.replace('Subdit ', '')}</div>
      <div class="subdit-container-count">${subditL3Map[subdit]?.length || 0} L3</div>
    `;
    subditEl.appendChild(header);

    const processList = el('div', { className: 'process-list', dataset: { subdit } });

    (subditL3Map[subdit] || []).forEach(l3Id => {
      const process = processMap[l3Id];
      const card = el('div', { className: 'process-card', dataset: { l3id: l3Id, subdit } });
      card.innerHTML = `
        <span class="drag-handle">⠿</span>
        <span class="process-id">${l3Id}</span>
        <span class="process-name">${process?.l3 || l3Id}</span>
      `;
      processList.appendChild(card);
    });

    subditEl.appendChild(processList);
    dragGrid.appendChild(subditEl);
  });

  dragSection.appendChild(dragGrid);
  container.appendChild(dragSection);

  // Before/After Table
  const compSection = el('div', { className: 'section' });
  compSection.appendChild(el('div', { className: 'section-title', textContent: '📊 Before vs After Comparison' }));

  const compCard = el('div', { className: 'card' });
  const compWrapper = el('div', { className: 'table-wrapper' });
  const compTable = el('table');
  compTable.innerHTML = `<thead><tr>
    <th>Subdit</th><th>Status</th>
    <th>L3 Before</th><th>L3 After</th>
    <th>Job Size Before</th><th>Job Size After</th><th>Δ%</th>
    <th>Load Before</th><th>Load After</th><th>Δ%</th>
  </tr></thead>`;

  const compTbody = el('tbody');
  comparison.subditChanges.forEach(sc => {
    const tr = el('tr');
    let statusBadge = '<span class="badge badge-teal">Existing</span>';
    if (sc.isNew) statusBadge = '<span class="badge badge-green">New</span>';
    if (sc.isRemoved) statusBadge = '<span class="badge badge-red">Removed</span>';

    tr.innerHTML = `
      <td><strong>${sc.subdit}</strong></td>
      <td>${statusBadge}</td>
      <td class="mono text-center">${sc.l3Before}</td>
      <td class="mono text-center">${sc.l3After}</td>
      <td class="mono text-center">${formatNumber(sc.jobSizeBefore)}</td>
      <td class="mono text-center">${formatNumber(sc.jobSizeAfter)}</td>
      <td class="mono text-center">${renderDelta(sc.jobSizeDelta)}</td>
      <td class="mono text-center">${sc.loadBefore}</td>
      <td class="mono text-center">${sc.loadAfter}</td>
      <td class="mono text-center">${renderDelta(sc.loadDelta)}</td>
    `;
    compTbody.appendChild(tr);
  });

  compTable.appendChild(compTbody);
  compWrapper.appendChild(compTable);
  compCard.appendChild(compWrapper);
  compSection.appendChild(compCard);
  container.appendChild(compSection);

  // Apply button
  const applySection = el('div', { className: 'flex-between mt-4' });
  const applyBtn = el('button', { className: 'btn btn-primary btn-lg', textContent: '✅ Apply Changes to Live Data' });
  applyBtn.addEventListener('click', () => {
    if (!confirm('Apply simulated changes to actual data? This will update the ownership and organization structure.')) return;
    save(KEYS.OWNERSHIP, simOwnership);
    save(KEYS.ORG_STRUCTURE, simOrgStructure);
    simOwnership = null;
    simOrgStructure = null;
    EventBus.emit('data-changed');
  });
  applySection.appendChild(applyBtn);
  container.appendChild(applySection);

  // Initialize Sortable after DOM
  requestAnimationFrame(() => {
    initSortable(container, appData, processes);
    initActionButtons(container, appData);
  });
}

function initSortable(container, appData, processes) {
  const lists = container.querySelectorAll('.process-list');
  lists.forEach(list => {
    Sortable.create(list, {
      group: 'processes',
      animation: 200,
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      handle: '.drag-handle',
      onEnd: (evt) => {
        const l3Id = evt.item.dataset.l3id;
        const fromSubdit = evt.from.dataset.subdit;
        const toSubdit = evt.to.dataset.subdit;

        if (fromSubdit === toSubdit) return;

        simOwnership = moveProcess(simOwnership, l3Id, fromSubdit, toSubdit);
        renderModule4(container, appData);
      }
    });
  });
}

function initActionButtons(container, appData) {
  const allSubdits = [...new Set(simOrgStructure.map(o => o.subdit))].sort();
  const allDirektorats = [...new Set(simOrgStructure.map(o => o.direktorat))];

  // Split
  document.getElementById('sim-split-btn')?.addEventListener('click', () => {
    showSplitModal(container, appData, allSubdits);
  });

  // Merge
  document.getElementById('sim-merge-btn')?.addEventListener('click', () => {
    showMergeModal(container, appData, allSubdits);
  });

  // Add
  document.getElementById('sim-add-btn')?.addEventListener('click', () => {
    showAddModal(container, appData, allDirektorats);
  });
}

function showSplitModal(container, appData, allSubdits) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-overlay" id="modal-overlay">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">✂️ Split Subdit</div>
          <button class="modal-close" id="modal-close-btn">✕</button>
        </div>
        <div class="form-group">
          <label class="form-label">Source Subdit</label>
          <select class="form-select" id="split-source">${allSubdits.map(s => `<option value="${s}">${s}</option>`).join('')}</select>
        </div>
        <div class="form-group">
          <label class="form-label">New Subdit Name</label>
          <input class="form-input" id="split-name" placeholder="e.g. Subdit Baru">
        </div>
        <div class="form-group" id="split-processes">
          <label class="form-label">Select processes to move to new Subdit</label>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
          <button class="btn btn-primary" id="modal-apply-btn">Split</button>
        </div>
      </div>
    </div>
  `;

  const sourceSelect = document.getElementById('split-source');
  const processDiv = document.getElementById('split-processes');

  function renderProcessCheckboxes() {
    const subdit = sourceSelect.value;
    const l3Ids = simOwnership.filter(o => o.subdit === subdit && o.accountable).map(o => o.l3Id);
    let html = '<label class="form-label">Select processes to move</label>';
    l3Ids.forEach(id => {
      const p = appData.processes.find(p => p.id === id);
      html += `<label style="display:block;margin:4px 0;font-size:0.8rem;cursor:pointer"><input type="checkbox" value="${id}" style="margin-right:8px"> ${id}: ${p?.l3 || id}</label>`;
    });
    processDiv.innerHTML = html;
  }

  sourceSelect.addEventListener('change', renderProcessCheckboxes);
  renderProcessCheckboxes();

  document.getElementById('modal-close-btn').onclick = () => root.innerHTML = '';
  document.getElementById('modal-cancel-btn').onclick = () => root.innerHTML = '';
  document.getElementById('modal-overlay').onclick = (e) => { if (e.target.id === 'modal-overlay') root.innerHTML = ''; };

  document.getElementById('modal-apply-btn').onclick = () => {
    const source = sourceSelect.value;
    const name = document.getElementById('split-name').value.trim();
    if (!name) return;

    const selected = [...processDiv.querySelectorAll('input[type=checkbox]:checked')].map(cb => cb.value);
    if (selected.length === 0) { alert('Select at least one process to move'); return; }

    const result = splitSubdit(simOwnership, simOrgStructure, source, name, selected);
    simOwnership = result.ownership;
    simOrgStructure = result.orgStructure;
    root.innerHTML = '';
    renderModule4(container, appData);
  };
}

function showMergeModal(container, appData, allSubdits) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-overlay" id="modal-overlay">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">🔗 Merge Subdits</div>
          <button class="modal-close" id="modal-close-btn">✕</button>
        </div>
        <div class="form-group">
          <label class="form-label">Keep Subdit</label>
          <select class="form-select" id="merge-keep">${allSubdits.map(s => `<option value="${s}">${s}</option>`).join('')}</select>
        </div>
        <div class="form-group">
          <label class="form-label">Remove Subdit (merge into kept)</label>
          <select class="form-select" id="merge-remove">${allSubdits.map(s => `<option value="${s}">${s}</option>`).join('')}</select>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
          <button class="btn btn-primary" id="modal-apply-btn">Merge</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('modal-close-btn').onclick = () => root.innerHTML = '';
  document.getElementById('modal-cancel-btn').onclick = () => root.innerHTML = '';
  document.getElementById('modal-overlay').onclick = (e) => { if (e.target.id === 'modal-overlay') root.innerHTML = ''; };

  document.getElementById('modal-apply-btn').onclick = () => {
    const keep = document.getElementById('merge-keep').value;
    const remove = document.getElementById('merge-remove').value;
    if (keep === remove) { alert('Cannot merge a Subdit with itself'); return; }

    const result = mergeSubdits(simOwnership, simOrgStructure, keep, remove);
    simOwnership = result.ownership;
    simOrgStructure = result.orgStructure;
    root.innerHTML = '';
    renderModule4(container, appData);
  };
}

function showAddModal(container, appData, allDirektorats) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-overlay" id="modal-overlay">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">➕ Add New Subdit</div>
          <button class="modal-close" id="modal-close-btn">✕</button>
        </div>
        <div class="form-group">
          <label class="form-label">Direktorat</label>
          <select class="form-select" id="add-dir">${allDirektorats.map(d => `<option value="${d}">${d}</option>`).join('')}</select>
        </div>
        <div class="form-group">
          <label class="form-label">New Subdit Name</label>
          <input class="form-input" id="add-name" placeholder="e.g. Subdit Inovasi">
        </div>
        <div class="form-group">
          <label class="form-label">Jabatan</label>
          <input class="form-input" id="add-jabatan" placeholder="e.g. Kepala Subdit Inovasi">
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
          <button class="btn btn-primary" id="modal-apply-btn">Add</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('modal-close-btn').onclick = () => root.innerHTML = '';
  document.getElementById('modal-cancel-btn').onclick = () => root.innerHTML = '';
  document.getElementById('modal-overlay').onclick = (e) => { if (e.target.id === 'modal-overlay') root.innerHTML = ''; };

  document.getElementById('modal-apply-btn').onclick = () => {
    const dir = document.getElementById('add-dir').value;
    const name = document.getElementById('add-name').value.trim();
    const jabatan = document.getElementById('add-jabatan').value.trim();
    if (!name) return;

    simOrgStructure = addSubdit(simOrgStructure, dir, name, jabatan);
    root.innerHTML = '';
    renderModule4(container, appData);
  };
}

function renderDelta(value) {
  if (value === 0 || isNaN(value)) return '<span class="delta delta-neutral">0</span>';
  if (value > 0) return `<span class="delta delta-up">${formatNumber(value)}%</span>`;
  return `<span class="delta delta-down">${formatNumber(value)}%</span>`;
}

// Reset simulator state when leaving
export function resetSimState() {
  simOwnership = null;
  simOrgStructure = null;
  beforeMetrics = null;
  comparison = null;
}
