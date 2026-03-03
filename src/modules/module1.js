/**
 * Module 1 — Process-Based Job Analysis
 * Process Registry, Organization Structure, Ownership Matrix, Validation Dashboard
 */

import Chart from 'chart.js/auto';
import { el, formatPercent, getACIColor, debounce, EventBus } from '../utils/helpers.js';
import { save, load, KEYS } from '../data/store.js';
import { analyzeProcessOwnership, getValidationAlerts } from '../engine/processAnalysis.js';

let barChart = null;

export function renderModule1(container, { processes, orgStructure, ownership }) {
  container.innerHTML = '';

  const analysis = analyzeProcessOwnership(processes, ownership, orgStructure);

  // Header
  container.appendChild(el('div', { className: 'module-header' }, [
    el('h2', { textContent: '🔍 Process-Based Job Analysis' }),
    el('p', { className: 'module-desc', textContent: 'Validate process ownership: every L3 must have exactly 1 Accountable. Detect orphan processes and accountability bottlenecks.' })
  ]));

  // Validation Alerts
  const alerts = getValidationAlerts(analysis);
  if (alerts.length > 0) {
    const alertsDiv = el('div', { className: 'section' });
    alerts.forEach(a => {
      const alertEl = el('div', { className: `alert alert-${a.type === 'error' ? 'error' : a.type === 'warning' ? 'warning' : 'success'}` });
      alertEl.innerHTML = `<span class="alert-icon">${a.icon}</span><div><strong>${a.message}</strong>${a.details ? '<br><small>' + a.details.join(', ') + '</small>' : ''}</div>`;
      alertsDiv.appendChild(alertEl);
    });
    container.appendChild(alertsDiv);
  }

  // KPI Row
  const aciColor = getACIColor(analysis.aci);
  const metricsGrid = el('div', { className: 'metrics-grid' });
  metricsGrid.innerHTML = `
    <div class="metric-card teal">
      <div class="metric-label">Coverage</div>
      <div class="metric-value">${formatPercent(analysis.coveragePercent)}</div>
      <div class="metric-sub">${analysis.coveredCount}/${analysis.totalL3} L3 assigned</div>
    </div>
    <div class="metric-card ${analysis.orphanCount > 0 ? 'red' : 'green'}">
      <div class="metric-label">Orphan Processes</div>
      <div class="metric-value">${analysis.orphanCount}</div>
      <div class="metric-sub">${analysis.orphanCount === 0 ? 'None detected' : 'Missing Accountable'}</div>
    </div>
    <div class="metric-card ${analysis.duplicateCount > 0 ? 'yellow' : 'green'}">
      <div class="metric-label">Duplicate A</div>
      <div class="metric-value">${analysis.duplicateCount}</div>
      <div class="metric-sub">${analysis.duplicateCount === 0 ? 'Valid' : 'Multiple A per L3'}</div>
    </div>
    <div class="metric-card ${aciColor}">
      <div class="metric-label">ACI</div>
      <div class="metric-value">${formatPercent(analysis.aci)}</div>
      <div class="metric-sub">${analysis.aciSubdit}</div>
    </div>
  `;
  container.appendChild(metricsGrid);

  // Tabs
  const tabs = el('div', { className: 'tabs' });
  const tabData = [
    { id: 'ownership', label: '📋 Ownership Matrix' },
    { id: 'registry', label: '📦 Process Registry' },
    { id: 'orgstruct', label: '🏢 Org Structure' },
    { id: 'distribution', label: '📊 Distribution' }
  ];

  let activeTab = 'ownership';
  const tabContent = el('div');

  tabData.forEach(t => {
    const tab = el('div', {
      className: `tab ${t.id === activeTab ? 'active' : ''}`,
      textContent: t.label,
      onClick: () => {
        activeTab = t.id;
        tabs.querySelectorAll('.tab').forEach(el => el.classList.remove('active'));
        tab.classList.add('active');
        renderTabContent();
      }
    });
    tabs.appendChild(tab);
  });

  container.appendChild(tabs);
  container.appendChild(tabContent);

  function renderTabContent() {
    tabContent.innerHTML = '';
    switch (activeTab) {
      case 'ownership':
        renderOwnershipMatrix(tabContent, processes, orgStructure, ownership, analysis);
        break;
      case 'registry':
        renderProcessRegistry(tabContent, processes);
        break;
      case 'orgstruct':
        renderOrgStructure(tabContent, orgStructure);
        break;
      case 'distribution':
        renderDistribution(tabContent, analysis);
        break;
    }
  }

  renderTabContent();
}

function renderOwnershipMatrix(container, processes, orgStructure, ownership, analysis) {
  const allSubdits = [...new Set(orgStructure.map(o => o.subdit))].sort();

  // Build lookup
  const ownershipMap = {};
  ownership.forEach(o => {
    const key = `${o.l3Id}__${o.subdit}`;
    ownershipMap[key] = o.accountable;
  });

  const card = el('div', { className: 'card' });
  card.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">📋</span> Process Ownership Matrix</div>
      <div class="badge badge-teal">${processes.length} L3 × ${allSubdits.length} Subdits</div>
    </div>
  `;

  const wrapper = el('div', { className: 'table-wrapper', style: { maxHeight: '500px', overflowY: 'auto' } });
  const table = el('table');

  // Header
  const thead = el('thead');
  const headerRow = el('tr');
  headerRow.appendChild(el('th', { textContent: 'L3 ID', style: { position: 'sticky', left: 0, zIndex: 2, background: 'var(--bg-surface)' } }));
  headerRow.appendChild(el('th', { textContent: 'Process Name', style: { position: 'sticky', left: 0, zIndex: 2, background: 'var(--bg-surface)', minWidth: '200px' } }));
  headerRow.appendChild(el('th', { textContent: 'Status' }));
  allSubdits.forEach(s => {
    headerRow.appendChild(el('th', {
      textContent: s.replace('Subdit ', ''),
      style: { textAlign: 'center', fontSize: '0.6rem', maxWidth: '80px', writingMode: 'vertical-lr', transform: 'rotate(180deg)', height: '90px' }
    }));
  });
  thead.appendChild(headerRow);
  table.appendChild(thead);

  // Body
  const tbody = el('tbody');
  processes.forEach(process => {
    const row = el('tr');

    // Determine status
    const accountableSubdits = allSubdits.filter(s => ownershipMap[`${process.id}__${s}`]);
    let status = '';
    let statusClass = '';
    if (accountableSubdits.length === 0) {
      status = 'Orphan';
      statusClass = 'badge-red';
    } else if (accountableSubdits.length === 1) {
      status = 'Valid';
      statusClass = 'badge-green';
    } else {
      status = 'Duplicate';
      statusClass = 'badge-yellow';
    }

    row.appendChild(el('td', { className: 'mono', textContent: process.id, style: { position: 'sticky', left: 0, background: 'var(--bg-card)', zIndex: 1 } }));
    row.appendChild(el('td', { textContent: process.l3, style: { position: 'sticky', left: 0, background: 'var(--bg-card)', zIndex: 1, fontSize: '0.75rem' } }));

    const statusBadge = el('span', { className: `badge ${statusClass}`, textContent: status });
    const statusTd = el('td');
    statusTd.appendChild(statusBadge);
    row.appendChild(statusTd);

    // Track checked count for inline status updates
    let checkedCount = accountableSubdits.length;

    allSubdits.forEach(subdit => {
      const td = el('td', { className: 'checkbox-cell' });
      const key = `${process.id}__${subdit}`;
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = ownershipMap[key] || false;
      cb.addEventListener('change', debounce(() => {
        ownershipMap[key] = cb.checked;
        checkedCount += cb.checked ? 1 : -1;

        // Update status badge inline
        if (checkedCount === 0) {
          statusBadge.className = 'badge badge-red';
          statusBadge.textContent = 'Orphan';
        } else if (checkedCount === 1) {
          statusBadge.className = 'badge badge-green';
          statusBadge.textContent = 'Valid';
        } else {
          statusBadge.className = 'badge badge-yellow';
          statusBadge.textContent = 'Duplicate';
        }

        // Save without full re-render
        updateOwnershipSilent(process.id, subdit, cb.checked);
      }, 100));
      td.appendChild(cb);
      row.appendChild(td);
    });

    tbody.appendChild(row);
  });

  table.appendChild(tbody);
  wrapper.appendChild(table);
  card.appendChild(wrapper);
  container.appendChild(card);
}

function updateOwnershipSilent(l3Id, subdit, accountable) {
  let ownership = load(KEYS.OWNERSHIP) || [];
  const idx = ownership.findIndex(o => o.l3Id === l3Id && o.subdit === subdit);

  if (accountable) {
    if (idx >= 0) {
      ownership[idx].accountable = true;
    } else {
      ownership.push({ l3Id, subdit, accountable: true });
    }
  } else {
    if (idx >= 0) {
      ownership[idx].accountable = false;
    }
  }

  save(KEYS.OWNERSHIP, ownership);
}

function renderProcessRegistry(container, processes) {
  const card = el('div', { className: 'card' });

  // Add Process button
  const header = el('div', { className: 'card-header' });
  header.innerHTML = `<div class="card-title"><span class="card-icon">📦</span> Process Registry (APQC PCF)</div>`;
  const addBtn = el('button', { className: 'btn btn-primary btn-sm', textContent: '+ Add L3 Process' });
  addBtn.addEventListener('click', () => showAddProcessModal());
  header.appendChild(addBtn);
  card.appendChild(header);

  // Build hierarchy: L1 → L2 → L3[]
  const hierarchy = {};
  processes.forEach(p => {
    if (!hierarchy[p.l1]) hierarchy[p.l1] = {};
    if (!hierarchy[p.l1][p.l2]) hierarchy[p.l1][p.l2] = [];
    hierarchy[p.l1][p.l2].push(p);
  });

  // Summary stats
  const l1Count = Object.keys(hierarchy).length;
  const l2Count = Object.values(hierarchy).reduce((s, l2s) => s + Object.keys(l2s).length, 0);
  const summaryDiv = el('div', { className: 'text-muted mb-4', style: { fontSize: '0.72rem' } });
  summaryDiv.innerHTML = `<strong>${l1Count}</strong> Kategori L1 · <strong>${l2Count}</strong> Grup L2 · <strong>${processes.length}</strong> Proses L3. Klik pada header L1/L2 untuk membuka/menutup.`;
  card.appendChild(summaryDiv);

  // Render hierarchy
  const hierarchyContainer = el('div');
  Object.entries(hierarchy).sort((a, b) => a[0].localeCompare(b[0])).forEach(([l1Name, l2Map]) => {
    const l1Count = Object.values(l2Map).reduce((s, arr) => s + arr.length, 0);

    // L1 collapsible section
    const l1Section = el('div', { style: { marginBottom: '8px', border: '1px solid var(--border-subtle)', borderRadius: '8px', overflow: 'hidden' } });
    const l1Header = el('div', {
      style: { padding: '10px 14px', background: 'var(--bg-surface)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', userSelect: 'none' }
    });
    l1Header.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:0.7rem;color:var(--text-muted)">▼</span>
            <span style="font-weight:600;font-size:0.8rem;color:var(--text-heading)">${l1Name}</span>
          </div>
          <span class="badge badge-purple" style="font-size:0.65rem">${l1Count} L3</span>
        `;

    const l1Body = el('div', { style: { display: 'block' } });

    l1Header.addEventListener('click', () => {
      const isHidden = l1Body.style.display === 'none';
      l1Body.style.display = isHidden ? 'block' : 'none';
      l1Header.querySelector('span').textContent = isHidden ? '▼' : '▶';
    });

    // L2 groups
    Object.entries(l2Map).sort((a, b) => a[0].localeCompare(b[0])).forEach(([l2Name, l3List]) => {
      const l2Section = el('div', { style: { borderTop: '1px solid var(--border-subtle)' } });
      const l2Header = el('div', {
        style: { padding: '8px 14px 8px 28px', background: 'var(--bg-card)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', userSelect: 'none' }
      });
      l2Header.innerHTML = `
              <div style="display:flex;align-items:center;gap:6px">
                <span style="font-size:0.65rem;color:var(--text-muted)">▼</span>
                <span style="font-size:0.75rem;color:var(--text-primary)">${l2Name}</span>
              </div>
              <span class="badge badge-blue" style="font-size:0.6rem">${l3List.length} L3</span>
            `;

      const l2Body = el('div', { style: { display: 'block' } });

      l2Header.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = l2Body.style.display === 'none';
        l2Body.style.display = isHidden ? 'block' : 'none';
        l2Header.querySelector('span').textContent = isHidden ? '▼' : '▶';
      });

      // L3 list
      l3List.sort((a, b) => a.id.localeCompare(b.id)).forEach(p => {
        const l3Row = el('div', {
          style: { padding: '6px 14px 6px 46px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', fontSize: '0.75rem' }
        });
        const catColor = p.category === 'Strategic' ? 'purple' : p.category === 'Operating' ? 'teal' : 'blue';

        const infoDiv = el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flex: '1', minWidth: '0' } });
        const idSpan = el('span', { className: 'mono', textContent: p.id, style: { color: 'var(--accent-teal)', fontWeight: '600', flexShrink: '0' } });
        const nameSpan = el('span', { textContent: p.l3, style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } });
        const catBadge = el('span', { className: `badge badge-${catColor}`, textContent: p.category, style: { fontSize: '0.6rem', flexShrink: '0' } });
        infoDiv.appendChild(idSpan);
        infoDiv.appendChild(nameSpan);
        infoDiv.appendChild(catBadge);

        const actionsDiv = el('div', { style: { display: 'flex', gap: '4px', flexShrink: '0' } });
        const editBtn = el('button', { className: 'btn btn-outline btn-sm', textContent: '✏️' });
        const delBtn = el('button', { className: 'btn btn-danger btn-sm', textContent: '✕' });
        delBtn.addEventListener('click', () => deleteProcess(p.id));

        editBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const origId = p.id;
          const origName = p.l3;

          // Switch to edit mode
          infoDiv.innerHTML = '';
          const inputId = document.createElement('input');
          inputId.type = 'text';
          inputId.className = 'form-input form-input-sm';
          inputId.value = origId;
          inputId.style.width = '70px';
          inputId.style.flexShrink = '0';

          const inputName = document.createElement('input');
          inputName.type = 'text';
          inputName.className = 'form-input form-input-sm';
          inputName.value = origName;
          inputName.style.flex = '1';

          infoDiv.appendChild(inputId);
          infoDiv.appendChild(inputName);

          actionsDiv.innerHTML = '';
          const saveBtn = el('button', { className: 'btn btn-primary btn-sm', textContent: '💾' });
          const cancelBtn = el('button', { className: 'btn btn-secondary btn-sm', textContent: '✕' });

          cancelBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            // Restore display
            infoDiv.innerHTML = '';
            infoDiv.appendChild(idSpan);
            infoDiv.appendChild(nameSpan);
            infoDiv.appendChild(catBadge);
            actionsDiv.innerHTML = '';
            actionsDiv.appendChild(editBtn);
            actionsDiv.appendChild(delBtn);
          });

          saveBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const newId = inputId.value.trim();
            const newName = inputName.value.trim();

            if (!newId || !newName) {
              alert('ID dan nama proses tidak boleh kosong.');
              return;
            }

            let allProcesses = load(KEYS.PROCESSES) || [];
            // Check for duplicate ID
            if (newId !== origId && allProcesses.some(x => x.id === newId)) {
              alert(`Process ID "${newId}" sudah digunakan.`);
              return;
            }

            // Update process
            allProcesses = allProcesses.map(x => {
              if (x.id === origId) {
                return { ...x, id: newId, l3: newName };
              }
              return x;
            });
            save(KEYS.PROCESSES, allProcesses);

            // Cascade ID change to ownership, scoring, workload
            if (newId !== origId) {
              let ownership = load(KEYS.OWNERSHIP) || [];
              ownership = ownership.map(x => x.l3Id === origId ? { ...x, l3Id: newId } : x);
              save(KEYS.OWNERSHIP, ownership);

              let scoring = load(KEYS.SCORING) || [];
              scoring = scoring.map(x => x.l3Id === origId ? { ...x, l3Id: newId } : x);
              save(KEYS.SCORING, scoring);

              let workload = load(KEYS.WORKLOAD) || [];
              workload = workload.map(x => x.l3Id === origId ? { ...x, l3Id: newId } : x);
              save(KEYS.WORKLOAD, workload);
            }

            // Update local references & display inline
            p.id = newId;
            p.l3 = newName;
            idSpan.textContent = newId;
            nameSpan.textContent = newName;

            infoDiv.innerHTML = '';
            infoDiv.appendChild(idSpan);
            infoDiv.appendChild(nameSpan);
            infoDiv.appendChild(catBadge);
            actionsDiv.innerHTML = '';
            actionsDiv.appendChild(editBtn);
            actionsDiv.appendChild(delBtn);
          });

          actionsDiv.appendChild(saveBtn);
          actionsDiv.appendChild(cancelBtn);
        });

        actionsDiv.appendChild(editBtn);
        actionsDiv.appendChild(delBtn);

        l3Row.appendChild(infoDiv);
        l3Row.appendChild(actionsDiv);
        l2Body.appendChild(l3Row);
      });

      l2Section.appendChild(l2Header);
      l2Section.appendChild(l2Body);
      l1Body.appendChild(l2Section);
    });

    l1Section.appendChild(l1Header);
    l1Section.appendChild(l1Body);
    hierarchyContainer.appendChild(l1Section);
  });

  card.appendChild(hierarchyContainer);
  container.appendChild(card);
}

function renderOrgStructure(container, orgStructure) {
  const card = el('div', { className: 'card' });
  const header = el('div', { className: 'card-header' });
  header.innerHTML = `<div class="card-title"><span class="card-icon">🏢</span> Organization Structure</div>`;
  const addBtn = el('button', { className: 'btn btn-primary btn-sm', textContent: '+ Add Unit' });
  addBtn.addEventListener('click', () => showAddOrgModal());
  header.appendChild(addBtn);
  card.appendChild(header);

  const hint = el('div', { className: 'text-muted mb-4', style: { fontSize: '0.7rem' } });
  hint.textContent = 'Klik ✏️ untuk mengedit Direktorat, Subdit, atau Jabatan. Perubahan nama Subdit akan otomatis mengupdate seluruh data ownership terkait.';
  card.appendChild(hint);

  const wrapper = el('div', { className: 'table-wrapper' });
  const table = el('table');
  const thead = el('thead');
  thead.innerHTML = `<tr><th>Direktorat</th><th>Subdit</th><th>Jabatan</th><th style="text-align:center">Actions</th></tr>`;
  table.appendChild(thead);

  const tbody = el('tbody');
  orgStructure.forEach((o, idx) => {
    const tr = el('tr');

    const tdDir = el('td', { textContent: o.direktorat });
    const tdSub = el('td');
    tdSub.innerHTML = `<strong>${o.subdit}</strong>`;
    const tdJab = el('td', { textContent: o.jabatan });
    const tdActions = el('td', { style: { textAlign: 'center', whiteSpace: 'nowrap' } });

    // Edit button
    const editBtn = el('button', { className: 'btn btn-outline btn-sm', textContent: '✏️', style: { marginRight: '4px' } });
    // Delete button
    const deleteBtn = el('button', { className: 'btn btn-danger btn-sm', textContent: '✕' });

    deleteBtn.addEventListener('click', () => {
      deleteOrgUnit(o.subdit);
    });

    editBtn.addEventListener('click', () => {
      // Switch to edit mode
      const origDir = o.direktorat;
      const origSub = o.subdit;
      const origJab = o.jabatan;

      tdDir.innerHTML = '';
      const inputDir = document.createElement('input');
      inputDir.type = 'text';
      inputDir.className = 'form-input form-input-sm';
      inputDir.value = origDir;
      inputDir.style.width = '100%';
      tdDir.appendChild(inputDir);

      tdSub.innerHTML = '';
      const inputSub = document.createElement('input');
      inputSub.type = 'text';
      inputSub.className = 'form-input form-input-sm';
      inputSub.value = origSub;
      inputSub.style.width = '100%';
      tdSub.appendChild(inputSub);

      tdJab.innerHTML = '';
      const inputJab = document.createElement('input');
      inputJab.type = 'text';
      inputJab.className = 'form-input form-input-sm';
      inputJab.value = origJab;
      inputJab.style.width = '100%';
      tdJab.appendChild(inputJab);

      // Replace action buttons with Save/Cancel
      tdActions.innerHTML = '';
      const saveBtn = el('button', { className: 'btn btn-primary btn-sm', textContent: '💾', style: { marginRight: '4px' } });
      const cancelBtn = el('button', { className: 'btn btn-secondary btn-sm', textContent: '✕' });

      cancelBtn.addEventListener('click', () => {
        // Restore original display
        tdDir.textContent = origDir;
        tdSub.innerHTML = `<strong>${origSub}</strong>`;
        tdJab.textContent = origJab;
        tdActions.innerHTML = '';
        tdActions.appendChild(editBtn);
        tdActions.appendChild(deleteBtn);
      });

      saveBtn.addEventListener('click', () => {
        const newDir = inputDir.value.trim();
        const newSub = inputSub.value.trim();
        const newJab = inputJab.value.trim();

        if (!newDir || !newSub) {
          alert('Direktorat dan Subdit tidak boleh kosong.');
          return;
        }

        // Check if new subdit name conflicts with another existing one
        let currentOrg = load(KEYS.ORG_STRUCTURE) || [];
        if (newSub !== origSub && currentOrg.some(x => x.subdit === newSub)) {
          alert(`Subdit "${newSub}" sudah ada. Gunakan nama lain.`);
          return;
        }

        // Update org structure
        currentOrg = currentOrg.map(x => {
          if (x.subdit === origSub) {
            return { direktorat: newDir, subdit: newSub, jabatan: newJab || `Kepala ${newSub}` };
          }
          return x;
        });
        save(KEYS.ORG_STRUCTURE, currentOrg);

        // Cascade subdit rename to ownership
        if (newSub !== origSub) {
          let ownership = load(KEYS.OWNERSHIP) || [];
          ownership = ownership.map(x => x.subdit === origSub ? { ...x, subdit: newSub } : x);
          save(KEYS.OWNERSHIP, ownership);
        }

        // Update the local reference for future edits on this row
        o.direktorat = newDir;
        o.subdit = newSub;
        o.jabatan = newJab || `Kepala ${newSub}`;

        // Update row display inline (no full re-render)
        tdDir.textContent = newDir;
        tdSub.innerHTML = `<strong>${newSub}</strong>`;
        tdJab.textContent = newJab || `Kepala ${newSub}`;
        tdActions.innerHTML = '';
        tdActions.appendChild(editBtn);
        tdActions.appendChild(deleteBtn);
      });

      tdActions.appendChild(saveBtn);
      tdActions.appendChild(cancelBtn);
    });

    tdActions.appendChild(editBtn);
    tdActions.appendChild(deleteBtn);

    tr.appendChild(tdDir);
    tr.appendChild(tdSub);
    tr.appendChild(tdJab);
    tr.appendChild(tdActions);
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrapper.appendChild(table);
  card.appendChild(wrapper);
  container.appendChild(card);
}

function renderDistribution(container, analysis) {
  const row = el('div', { className: 'grid-2' });

  // Distribution Table
  const tableCard = el('div', { className: 'card' });
  tableCard.innerHTML = `<div class="card-header"><div class="card-title"><span class="card-icon">📊</span> L3 Distribution per Subdit</div></div>`;
  const wrapper = el('div', { className: 'table-wrapper' });
  const table = el('table');
  table.innerHTML = `<thead><tr><th>Subdit</th><th>L3 Count</th><th>%</th><th>Bar</th></tr></thead>`;
  const tbody = el('tbody');

  analysis.distribution.forEach(d => {
    const tr = el('tr');
    tr.innerHTML = `
      <td>${d.subdit}</td>
      <td class="mono text-center">${d.l3Count}</td>
      <td class="mono text-center">${formatPercent(d.percentage)}</td>
      <td style="width:40%">
        <div style="background:rgba(94,151,165,0.15);border-radius:4px;height:18px;position:relative;overflow:hidden">
          <div style="background:var(--accent-teal);height:100%;width:${d.percentage}%;border-radius:4px;transition:width 0.3s"></div>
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
    <div class="card-header"><div class="card-title"><span class="card-icon">📈</span> Distribution Chart</div></div>
    <div class="chart-container"><canvas id="m1-dist-chart"></canvas></div>
  `;
  row.appendChild(chartCard);
  container.appendChild(row);

  // Direktorat Breakdown
  const dirCard = el('div', { className: 'card mt-4' });
  dirCard.innerHTML = `<div class="card-header"><div class="card-title"><span class="card-icon">🏛️</span> Per Direktorat</div></div>`;
  const dirWrapper = el('div', { className: 'table-wrapper' });
  const dirTable = el('table');
  dirTable.innerHTML = `<thead><tr><th>Direktorat</th><th>Subdits</th><th>Total L3</th><th>%</th></tr></thead>`;
  const dirTbody = el('tbody');
  analysis.direktoratDistribution.forEach(d => {
    const tr = el('tr');
    tr.innerHTML = `
      <td><strong>${d.direktorat}</strong></td>
      <td class="mono">${d.subdits.length}</td>
      <td class="mono text-center">${d.l3Count}</td>
      <td class="mono text-center">${formatPercent(d.percentage)}</td>
    `;
    dirTbody.appendChild(tr);
  });
  dirTable.appendChild(dirTbody);
  dirWrapper.appendChild(dirTable);
  dirCard.appendChild(dirWrapper);
  container.appendChild(dirCard);

  requestAnimationFrame(() => {
    const canvas = document.getElementById('m1-dist-chart');
    if (!canvas) return;
    if (barChart) barChart.destroy();
    const sorted = [...analysis.distribution].sort((a, b) => b.l3Count - a.l3Count);
    barChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: sorted.map(d => d.subdit.replace('Subdit ', '')),
        datasets: [{
          data: sorted.map(d => d.l3Count),
          backgroundColor: '#5E97A5',
          borderRadius: 4,
          barPercentage: 0.7
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: true,
        scales: {
          x: { grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#64748b' } },
          y: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 10 } } }
        },
        plugins: { legend: { display: false } }
      }
    });
  });
}

function showAddProcessModal() {
  const root = document.getElementById('modal-root');
  const processes = load(KEYS.PROCESSES) || [];

  // Build hierarchy from existing processes
  const hierarchy = {};
  processes.forEach(p => {
    if (!hierarchy[p.l1]) hierarchy[p.l1] = { category: p.category, l2s: {} };
    if (!hierarchy[p.l1].l2s[p.l2]) hierarchy[p.l1].l2s[p.l2] = [];
    hierarchy[p.l1].l2s[p.l2].push(p);
  });

  const l1Options = Object.keys(hierarchy).sort().map(l1 =>
    `<option value="${l1}">${l1}</option>`
  ).join('');

  root.innerHTML = `
    <div class="modal-overlay" id="modal-overlay">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">Tambah Proses L3</div>
          <button class="modal-close" id="modal-close-btn">✕</button>
        </div>

        <div class="form-group">
          <label class="form-label">1. Pilih L1 Category</label>
          <select class="form-select" id="add-p-l1-select">
            <option value="">— Pilih L1 —</option>
            ${l1Options}
            <option value="__new__">+ Tambah L1 Baru...</option>
          </select>
          <input class="form-input" id="add-p-l1-new" placeholder="Ketik nama L1 baru" style="margin-top:6px;display:none">
        </div>

        <div class="form-group">
          <label class="form-label">2. Pilih L2 Process Group</label>
          <select class="form-select" id="add-p-l2-select" disabled>
            <option value="">— Pilih L1 dulu —</option>
          </select>
          <input class="form-input" id="add-p-l2-new" placeholder="Ketik nama L2 baru" style="margin-top:6px;display:none">
        </div>

        <div class="form-group">
          <label class="form-label">3. L3 Process Name</label>
          <input class="form-input" id="add-p-l3" placeholder="Nama proses L3">
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Process ID</label>
            <input class="form-input" id="add-p-id" placeholder="Auto-suggest">
          </div>
          <div class="form-group">
            <label class="form-label">Category</label>
            <select class="form-select" id="add-p-cat">
              <option>Strategic</option>
              <option>Operating</option>
              <option>Management & Support</option>
            </select>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
          <button class="btn btn-primary" id="modal-save-btn">Tambah L3 Process</button>
        </div>
      </div>
    </div>
  `;

  const l1Select = document.getElementById('add-p-l1-select');
  const l1NewInput = document.getElementById('add-p-l1-new');
  const l2Select = document.getElementById('add-p-l2-select');
  const l2NewInput = document.getElementById('add-p-l2-new');
  const idInput = document.getElementById('add-p-id');
  const catSelect = document.getElementById('add-p-cat');

  // L1 change → populate L2 dropdown
  l1Select.addEventListener('change', () => {
    const val = l1Select.value;
    l1NewInput.style.display = val === '__new__' ? 'block' : 'none';

    if (val && val !== '__new__' && hierarchy[val]) {
      // Populate L2 dropdown
      const l2s = Object.keys(hierarchy[val].l2s).sort();
      l2Select.innerHTML = `<option value="">— Pilih L2 —</option>` +
        l2s.map(l2 => `<option value="${l2}">${l2}</option>`).join('') +
        `<option value="__new__">+ Tambah L2 Baru...</option>`;
      l2Select.disabled = false;

      // Auto-set category from L1
      if (hierarchy[val].category) {
        catSelect.value = hierarchy[val].category;
      }
    } else if (val === '__new__') {
      l2Select.innerHTML = `<option value="">— Pilih L2 —</option><option value="__new__">+ Tambah L2 Baru...</option>`;
      l2Select.disabled = false;
    } else {
      l2Select.innerHTML = `<option value="">— Pilih L1 dulu —</option>`;
      l2Select.disabled = true;
    }
    l2NewInput.style.display = 'none';
    idInput.value = '';
  });

  // L2 change → auto-suggest ID
  l2Select.addEventListener('change', () => {
    const l2Val = l2Select.value;
    l2NewInput.style.display = l2Val === '__new__' ? 'block' : 'none';

    const l1Val = l1Select.value === '__new__' ? l1NewInput.value.trim() : l1Select.value;
    if (l2Val && l2Val !== '__new__' && hierarchy[l1Val]?.l2s?.[l2Val]) {
      // Auto-suggest next ID
      const existing = hierarchy[l1Val].l2s[l2Val];
      const ids = existing.map(p => p.id).sort();
      const lastId = ids[ids.length - 1];
      // Try to increment the last number segment
      const parts = lastId.split('.');
      const lastNum = parseInt(parts[parts.length - 1]) || 0;
      parts[parts.length - 1] = String(lastNum + 1);
      idInput.value = parts.join('.');
    }
  });

  // Modal close handlers
  document.getElementById('modal-close-btn').onclick = () => root.innerHTML = '';
  document.getElementById('modal-cancel-btn').onclick = () => root.innerHTML = '';
  document.getElementById('modal-overlay').onclick = (e) => { if (e.target.id === 'modal-overlay') root.innerHTML = ''; };

  // Save handler
  document.getElementById('modal-save-btn').onclick = () => {
    const id = idInput.value.trim();
    const l1 = l1Select.value === '__new__' ? l1NewInput.value.trim() : l1Select.value;
    const l2 = l2Select.value === '__new__' ? l2NewInput.value.trim() : l2Select.value;
    const l3 = document.getElementById('add-p-l3').value.trim();
    const cat = catSelect.value;

    if (!id) { alert('Process ID wajib diisi.'); return; }
    if (!l1 || l1 === '__new__') { alert('L1 Category wajib dipilih atau diisi.'); return; }
    if (!l2 || l2 === '__new__') { alert('L2 Process Group wajib dipilih atau diisi.'); return; }
    if (!l3) { alert('L3 Process Name wajib diisi.'); return; }

    const allProcesses = load(KEYS.PROCESSES) || [];
    if (allProcesses.find(p => p.id === id)) {
      alert(`Process ID "${id}" sudah ada.`);
      return;
    }
    allProcesses.push({ id, l1, l2, l3, category: cat });
    // Sort by dotted numeric ID (1.1.1 < 1.2.1 < 5.2.2 < 10.1.1)
    allProcesses.sort((a, b) => {
      const pa = a.id.split('.').map(Number);
      const pb = b.id.split('.').map(Number);
      for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const diff = (pa[i] || 0) - (pb[i] || 0);
        if (diff !== 0) return diff;
      }
      return 0;
    });
    save(KEYS.PROCESSES, allProcesses);

    // Auto-create default scoring entry
    let scoring = load(KEYS.SCORING) || [];
    if (!scoring.find(s => s.l3Id === id)) {
      scoring.push({
        l3Id: id,
        strategicImpact: 3,
        riskExposure: 3,
        financialSensitivity: 0.5,
        complexityScore: 3,
        interdependencyCount: 3,
        domainCount: 2,
        regulatoryIntensity: 2,
        specializationLevel: 3
      });
      save(KEYS.SCORING, scoring);
    }

    // Auto-create default workload entry
    let workload = load(KEYS.WORKLOAD) || [];
    if (!workload.find(w => w.l3Id === id)) {
      workload.push({
        l3Id: id,
        structuralWeight: 3,
        volumeCategory: 3,
        standardTimeHours: 2,
        volumePerMonth: 10
      });
      save(KEYS.WORKLOAD, workload);
    }

    root.innerHTML = '';
    EventBus.emit('data-changed');
  };
}

function showAddOrgModal() {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-overlay" id="modal-overlay">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">Add Organization Unit</div>
          <button class="modal-close" id="modal-close-btn">✕</button>
        </div>
        <div class="form-group"><label class="form-label">Direktorat</label><input class="form-input" id="add-o-dir" placeholder="e.g. Direktorat Operasi"></div>
        <div class="form-group"><label class="form-label">Subdit</label><input class="form-input" id="add-o-sub" placeholder="e.g. Subdit Maintenance"></div>
        <div class="form-group"><label class="form-label">Jabatan</label><input class="form-input" id="add-o-jab" placeholder="e.g. Kepala Subdit Maintenance"></div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
          <button class="btn btn-primary" id="modal-save-btn">Add Unit</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('modal-close-btn').onclick = () => root.innerHTML = '';
  document.getElementById('modal-cancel-btn').onclick = () => root.innerHTML = '';
  document.getElementById('modal-overlay').onclick = (e) => { if (e.target.id === 'modal-overlay') root.innerHTML = ''; };

  document.getElementById('modal-save-btn').onclick = () => {
    const dir = document.getElementById('add-o-dir').value.trim();
    const sub = document.getElementById('add-o-sub').value.trim();
    const jab = document.getElementById('add-o-jab').value.trim();

    if (!dir || !sub) return;

    const orgStructure = load(KEYS.ORG_STRUCTURE) || [];
    if (orgStructure.find(o => o.subdit === sub)) {
      alert('Subdit already exists');
      return;
    }
    orgStructure.push({ direktorat: dir, subdit: sub, jabatan: jab || `Kepala ${sub}` });
    save(KEYS.ORG_STRUCTURE, orgStructure);
    root.innerHTML = '';
    EventBus.emit('data-changed');
  };
}

function deleteProcess(id) {
  if (!confirm(`Delete process ${id}?`)) return;
  let processes = load(KEYS.PROCESSES) || [];
  processes = processes.filter(p => p.id !== id);
  save(KEYS.PROCESSES, processes);

  // Also remove ownership entries
  let ownership = load(KEYS.OWNERSHIP) || [];
  ownership = ownership.filter(o => o.l3Id !== id);
  save(KEYS.OWNERSHIP, ownership);

  EventBus.emit('data-changed');
}

function deleteOrgUnit(subdit) {
  if (!confirm(`Delete ${subdit}? All ownership mappings for this subdit will be removed.`)) return;
  let orgStructure = load(KEYS.ORG_STRUCTURE) || [];
  orgStructure = orgStructure.filter(o => o.subdit !== subdit);
  save(KEYS.ORG_STRUCTURE, orgStructure);

  let ownership = load(KEYS.OWNERSHIP) || [];
  ownership = ownership.filter(o => o.subdit !== subdit);
  save(KEYS.OWNERSHIP, ownership);

  EventBus.emit('data-changed');
}
