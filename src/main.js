/**
 * Main Application Entry Point
 * Initializes data, routing, and renders modules
 */

import './styles/index.css';
import { save, load, KEYS, hasData, exportAll, importAll, downloadJSON } from './data/store.js';
import { SEED_PROCESSES, SEED_ORG_STRUCTURE, SEED_OWNERSHIP, SEED_SCORING, SEED_WORKLOAD, SEED_WEIGHTS } from './data/seed.js';
import { analyzeProcessOwnership } from './engine/processAnalysis.js';
import { evaluateJobs } from './engine/jobEvaluation.js';
import { analyzeWorkload } from './engine/workloadAnalysis.js';
import { renderOverview } from './modules/overview.js';
import { renderModule1 } from './modules/module1.js';
import { renderModule2 } from './modules/module2.js';
import { renderModule3 } from './modules/module3.js';
import { renderModule4, resetSimState } from './modules/module4.js';
import { renderManual } from './modules/manual.js';
import { exportPDF, exportOwnershipXLSX, exportScoringXLSX } from './utils/export.js';
import { EventBus } from './utils/helpers.js';

// --- Navigation Config ---
const MODULES = [
    { id: 'overview', label: 'Dashboard', icon: '📊', badge: '' },
    { id: 'module1', label: 'Process Analysis', icon: '🔍', badge: 'M1' },
    { id: 'module2', label: 'Job Evaluation', icon: '⚖️', badge: 'M2' },
    { id: 'module3', label: 'Workload Analysis', icon: '📦', badge: 'M3' },
    { id: 'module4', label: 'Org Simulator', icon: '🔧', badge: 'M4' },
    { id: 'manual', label: 'Manual Book', icon: '📖', badge: '' }
];

let currentModule = 'overview';

// --- Initialize ---
function init() {
    // Seed data if first run
    if (!hasData()) {
        seedData();
    }

    // Render nav
    renderNav();

    // Render current module
    renderCurrentModule();

    // Wire up export buttons
    wireExportButtons();

    // Listen for data changes
    EventBus.on('data-changed', () => {
        renderCurrentModule();
        updateNavBadges();
    });
}

function seedData() {
    save(KEYS.PROCESSES, SEED_PROCESSES);
    save(KEYS.ORG_STRUCTURE, SEED_ORG_STRUCTURE);
    save(KEYS.OWNERSHIP, SEED_OWNERSHIP);
    save(KEYS.SCORING, SEED_SCORING);
    save(KEYS.WORKLOAD, SEED_WORKLOAD);
    save(KEYS.WEIGHTS, SEED_WEIGHTS);
}

// --- Navigation ---
function renderNav() {
    const nav = document.getElementById('main-nav');
    nav.innerHTML = '';

    MODULES.forEach(mod => {
        const item = document.createElement('div');
        item.className = `nav-item ${mod.id === currentModule ? 'active' : ''}`;
        item.dataset.module = mod.id;
        item.innerHTML = `
      <span class="nav-icon">${mod.icon}</span>
      <span>${mod.label}</span>
      ${mod.badge ? `<span class="nav-badge">${mod.badge}</span>` : ''}
    `;
        item.addEventListener('click', () => {
            if (currentModule !== mod.id) {
                // Reset simulator state when leaving M4
                if (currentModule === 'module4') resetSimState();
                currentModule = mod.id;
                renderNav();
                renderCurrentModule();
            }
        });
        nav.appendChild(item);
    });

    // Divider
    const divider = document.createElement('div');
    divider.className = 'nav-divider';
    nav.appendChild(divider);

    // Theme toggle (Dark/Light)
    const themeItem = document.createElement('div');
    themeItem.className = 'nav-item';
    themeItem.id = 'theme-toggle';
    const currentTheme = localStorage.getItem('orgengine-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    themeItem.innerHTML = `<span class="nav-icon">${currentTheme === 'dark' ? '☀️' : '🌙'}</span><span>${currentTheme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>`;
    themeItem.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('orgengine-theme', next);
        themeItem.innerHTML = `<span class="nav-icon">${next === 'dark' ? '☀️' : '🌙'}</span><span>${next === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>`;
        // Re-render current module to update chart colors
        renderCurrentModule();
    });
    nav.appendChild(themeItem);

    // Seed reset
    const resetItem = document.createElement('div');
    resetItem.className = 'nav-item';
    resetItem.innerHTML = `<span class="nav-icon">🔄</span><span>Reset to Defaults</span>`;
    resetItem.addEventListener('click', () => {
        if (confirm('Reset all data to defaults? This will erase any changes.')) {
            seedData();
            resetSimState();
            EventBus.emit('data-changed');
        }
    });
    nav.appendChild(resetItem);
}

function updateNavBadges() {
    const processes = load(KEYS.PROCESSES) || [];
    const ownership = load(KEYS.OWNERSHIP) || [];
    const orgStructure = load(KEYS.ORG_STRUCTURE) || [];
    const analysis = analyzeProcessOwnership(processes, ownership, orgStructure);

    // Update M1 badge with issues count
    const m1Badge = document.querySelector('[data-module="module1"] .nav-badge');
    if (m1Badge) {
        const issues = analysis.orphanCount + analysis.duplicateCount;
        if (issues > 0) {
            m1Badge.textContent = issues;
            m1Badge.style.background = 'rgba(239,68,68,0.2)';
            m1Badge.style.color = 'var(--status-red)';
        } else {
            m1Badge.textContent = 'M1';
            m1Badge.style.background = '';
            m1Badge.style.color = '';
        }
    }
}

// --- Render ---
function renderCurrentModule() {
    const container = document.getElementById('module-container');
    const appData = getAppData();

    switch (currentModule) {
        case 'overview': {
            const processAnalysis = analyzeProcessOwnership(appData.processes, appData.ownership, appData.orgStructure);
            const jobEvaluation = evaluateJobs(appData.ownership, appData.scoring, appData.weights, appData.orgStructure);
            const workloadAnalysis = analyzeWorkload(appData.ownership, appData.workloadData, appData.orgStructure);
            renderOverview(container, { processAnalysis, jobEvaluation, workloadAnalysis });
            break;
        }
        case 'module1':
            renderModule1(container, appData);
            break;
        case 'module2':
            renderModule2(container, appData);
            break;
        case 'module3':
            renderModule3(container, appData);
            break;
        case 'module4':
            renderModule4(container, appData);
            break;
        case 'manual':
            renderManual(container);
            break;
    }
}

function getAppData() {
    return {
        processes: load(KEYS.PROCESSES) || [],
        orgStructure: load(KEYS.ORG_STRUCTURE) || [],
        ownership: load(KEYS.OWNERSHIP) || [],
        scoring: load(KEYS.SCORING) || [],
        workloadData: load(KEYS.WORKLOAD) || [],
        weights: load(KEYS.WEIGHTS) || { alpha: 0.35, beta: 0.35, gamma: 0.30 }
    };
}

// --- Export ---
function wireExportButtons() {
    // PDF
    document.getElementById('btn-export-pdf')?.addEventListener('click', () => {
        const appData = getAppData();
        const processAnalysis = analyzeProcessOwnership(appData.processes, appData.ownership, appData.orgStructure);
        const jobEvaluation = evaluateJobs(appData.ownership, appData.scoring, appData.weights, appData.orgStructure);
        const workloadAnalysis = analyzeWorkload(appData.ownership, appData.workloadData, appData.orgStructure);
        exportPDF(processAnalysis, jobEvaluation, workloadAnalysis);
    });

    // XLSX — Process Ownership Matrix
    document.getElementById('btn-export-ownership-xlsx')?.addEventListener('click', () => {
        const appData = getAppData();
        exportOwnershipXLSX(appData.processes, appData.ownership, appData.orgStructure);
    });

    // XLSX — Scoring Matrix per Subdit
    document.getElementById('btn-export-scoring-xlsx')?.addEventListener('click', () => {
        const appData = getAppData();
        exportScoringXLSX(appData.processes, appData.ownership, appData.scoring, appData.orgStructure);
    });

    // Import JSON
    document.getElementById('btn-import-data')?.addEventListener('click', () => {
        document.getElementById('file-import')?.click();
    });

    document.getElementById('file-import')?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const data = JSON.parse(ev.target.result);
                importAll(data);
                resetSimState();
                EventBus.emit('data-changed');
                alert('Data imported successfully!');
            } catch (err) {
                alert('Invalid JSON file');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    });

    // Export JSON
    document.getElementById('btn-export-data')?.addEventListener('click', () => {
        const data = exportAll();
        downloadJSON(data);
    });
}

// --- Boot ---
document.addEventListener('DOMContentLoaded', init);
