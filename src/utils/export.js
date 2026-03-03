/**
 * Export utilities - PDF, CSV & XLSX generation
 */
import { arrayToCSV } from './helpers.js';
import { downloadCSV } from '../data/store.js';
import * as XLSX from 'xlsx';

/**
 * Export all indices as CSV
 */
export function exportAllCSV(processAnalysis, jobEvaluation, workloadResults) {
    // Sheet 1: Process Coverage
    const coverageHeaders = ['Subdit', 'L3 Count', 'Distribution %'];
    const coverageRows = processAnalysis.distribution.map(d => [
        d.subdit, d.l3Count, d.percentage.toFixed(1)
    ]);
    const coverageCSV = arrayToCSV(coverageHeaders, coverageRows);

    // Sheet 2: Job Evaluation
    const jobHeaders = ['Rank', 'Subdit', 'Direktorat', 'L3 Count', 'Know-How', 'PS Effective', 'Accountability', 'Systemic Impact', 'Profile'];
    const jobRows = jobEvaluation.map(j => [
        j.rank, j.subdit, j.direktorat, j.l3Count,
        j.knowHowScore, j.problemSolvingEffective, j.accountabilityScore,
        j.jobSizeIndex, j.profile
    ]);
    const jobCSV = arrayToCSV(jobHeaders, jobRows);

    // Sheet 3: Workload
    const loadHeaders = ['Subdit', 'Direktorat', 'L3 Count', 'Load Index', 'Load Hours/Month'];
    const loadRows = workloadResults.map(w => [
        w.subdit, w.direktorat, w.l3Count, w.loadIndex, w.loadHours
    ]);
    const loadCSV = arrayToCSV(loadHeaders, loadRows);

    // Combine all into one CSV with section headers
    const combined = [
        '=== PROCESS COVERAGE ===',
        coverageCSV,
        '',
        '=== JOB EVALUATION (HAY INDEX) ===',
        jobCSV,
        '',
        '=== WORKLOAD ANALYSIS ===',
        loadCSV
    ].join('\n');

    downloadCSV(combined, `OrgEngine_Export_${new Date().toISOString().slice(0, 10)}.csv`);
}

/**
 * Export PDF Summary Report
 */
export async function exportPDF(processAnalysis, jobEvaluation, workloadAnalysis) {
    const { default: jsPDF } = await import('jspdf');
    const { default: html2canvas } = await import('html2canvas');
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageW = 210;
    const margin = 15;
    const contentW = pageW - margin * 2;
    let y = margin;

    // Helper functions
    const addTitle = (text) => {
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.text(text, margin, y);
        y += 10;
    };

    const addSubtitle = (text) => {
        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text(text, margin, y);
        y += 7;
    };

    const addText = (text) => {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        const lines = doc.splitTextToSize(text, contentW);
        doc.text(lines, margin, y);
        y += lines.length * 5;
    };

    const addMetric = (label, value) => {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text(label + ':', margin, y);
        doc.setFont('helvetica', 'normal');
        doc.text(String(value), margin + 60, y);
        y += 6;
    };

    const checkPage = (neededSpace = 30) => {
        if (y + neededSpace > 280) {
            doc.addPage();
            y = margin;
        }
    };

    // --- Page 1: Executive Summary ---
    addTitle('Organizational Engineering Engine');
    addText('Report generated: ' + new Date().toLocaleString('id-ID'));
    y += 5;

    addSubtitle('1. Process Governance Summary');
    addMetric('Total L3 Processes', processAnalysis.totalL3);
    addMetric('Coverage', processAnalysis.coveragePercent + '%');
    addMetric('Orphan Processes', processAnalysis.orphanCount);
    addMetric('Duplicate Accountable', processAnalysis.duplicateCount);
    addMetric('ACI', processAnalysis.aci + '%');
    addMetric('ACI Status', processAnalysis.aciStatus === 'green' ? 'Healthy' : processAnalysis.aciStatus === 'yellow' ? 'Warning' : 'Critical');
    y += 5;

    checkPage();
    addSubtitle('2. Process Distribution');
    processAnalysis.distribution.forEach(d => {
        checkPage(6);
        addMetric(d.subdit, `${d.l3Count} L3 (${d.percentage.toFixed(1)}%)`);
    });
    y += 5;

    // --- Page 2: Job Evaluation ---
    checkPage(60);
    addSubtitle('3. Job Evaluation (Systemic Impact Model)');
    y += 2;

    // Table header
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    const cols = [margin, margin + 8, margin + 50, margin + 75, margin + 95, margin + 115, margin + 135];
    doc.text('Rank', cols[0], y);
    doc.text('Subdit', cols[1], y);
    doc.text('Know-How', cols[2], y);
    doc.text('PS Eff.', cols[3], y);
    doc.text('Account.', cols[4], y);
    doc.text('Job Size', cols[5], y);
    doc.text('Profile', cols[6], y);
    y += 1;
    doc.line(margin, y, pageW - margin, y);
    y += 4;

    doc.setFont('helvetica', 'normal');
    jobEvaluation.forEach(j => {
        checkPage(6);
        doc.text(String(j.rank), cols[0], y);
        doc.text(j.subdit.substring(0, 25), cols[1], y);
        doc.text(String(j.knowHowScore), cols[2], y);
        doc.text(String(j.problemSolvingEffective), cols[3], y);
        doc.text(String(j.accountabilityScore), cols[4], y);
        doc.text(String(j.jobSizeIndex), cols[5], y);
        doc.text(j.profile, cols[6], y);
        y += 5;
    });
    y += 5;

    // --- Workload ---
    checkPage(40);
    addSubtitle('4. Workload Analysis');
    addMetric('Gini Coefficient', workloadAnalysis.gini);
    addMetric('Average Load Index', workloadAnalysis.avgLoad);
    addMetric('Max Load Index', workloadAnalysis.maxLoad);
    y += 3;

    workloadAnalysis.results.forEach(w => {
        checkPage(6);
        addMetric(w.subdit, `Load: ${w.loadIndex} | Hours: ${w.loadHours}/mo`);
    });

    // Capture charts if visible
    try {
        const chartContainers = document.querySelectorAll('.chart-container canvas');
        for (const canvas of chartContainers) {
            checkPage(80);
            const imgData = canvas.toDataURL('image/png');
            doc.addImage(imgData, 'PNG', margin, y, contentW, 70);
            y += 75;
        }
    } catch (e) {
        // Charts may not be rendered
    }

    doc.save(`OrgEngine_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * Export PDF Uraian Jabatan (Job Description) for a specific jabatan/subdit
 * @param {Object} params
 * @param {string} params.subdit - Subdit name
 * @param {Array} params.orgStructure - Organization structure data
 * @param {Array} params.processes - Process registry
 * @param {Array} params.ownership - Ownership records
 * @param {Array} params.scoring - Scoring data
 * @param {Array} params.workloadData - Workload data
 * @param {Object} params.jobEvalResult - Job evaluation result for this subdit
 */
export async function exportJobDescPDF({ subdit, orgStructure, processes, ownership, scoring, workloadData, jobEvalResult }) {
    const { default: jsPDF } = await import('jspdf');
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageW = 210;
    const margin = 15;
    const contentW = pageW - margin * 2;
    let y = margin;

    // Find org unit info
    const orgUnit = orgStructure.find(o => o.subdit === subdit) || {};
    const jabatan = orgUnit.jabatan || subdit;
    const direktorat = orgUnit.direktorat || '—';

    // Determine atasan langsung (direct supervisor)
    const atasanMap = {
        'Direktorat Utama': 'Direktur Utama',
        'Direktorat Pemasaran': 'Direktur Pemasaran',
        'Direktorat Operasi': 'Direktur Operasi',
        'Direktorat SDM & Keuangan': 'Direktur SDM & Keuangan'
    };
    const atasanLangsung = atasanMap[direktorat] || 'Direktur Utama';

    // Get L3 processes owned by this subdit (Accountable)
    const ownedL3Ids = ownership.filter(o => o.subdit === subdit && o.accountable).map(o => o.l3Id);
    const processMap = {};
    processes.forEach(p => { processMap[p.id] = p; });
    const ownedProcesses = ownedL3Ids.map(id => processMap[id]).filter(Boolean);

    // Scoring map
    const scoringMap = {};
    scoring.forEach(s => { scoringMap[s.l3Id] = s; });
    const ownedScoring = ownedL3Ids.map(id => scoringMap[id]).filter(Boolean);

    // Workload map
    const workloadMap = {};
    workloadData.forEach(w => { workloadMap[w.l3Id] = w; });
    const ownedWorkload = ownedL3Ids.map(id => workloadMap[id]).filter(Boolean);

    // === Color definitions ===
    const tealDark = [15, 118, 110];
    const tealLight = [204, 251, 241];
    const grayDark = [51, 65, 85];
    const grayMed = [100, 116, 139];
    const white = [255, 255, 255];

    // Helper: draw colored rect
    const drawRect = (x, yPos, w, h, color) => {
        doc.setFillColor(...color);
        doc.rect(x, yPos, w, h, 'F');
    };

    // Helper: check page break
    const checkPage = (neededSpace = 25) => {
        if (y + neededSpace > 280) {
            doc.addPage();
            y = margin;
        }
    };

    // Helper: add section title
    const addSection = (num, title) => {
        checkPage(20);
        drawRect(margin, y - 4, contentW, 9, tealDark);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...white);
        doc.text(`${num}. ${title}`, margin + 3, y + 2);
        doc.setTextColor(...grayDark);
        y += 10;
    };

    // Helper: add label-value pair
    const addField = (label, value) => {
        checkPage(7);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...grayMed);
        doc.text(label, margin + 2, y);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...grayDark);
        const lines = doc.splitTextToSize(String(value || '—'), contentW - 55);
        doc.text(lines, margin + 52, y);
        y += Math.max(lines.length * 4.5, 5.5);
    };

    // ====================================================
    // HEADER — Company branding
    // ====================================================
    drawRect(0, 0, pageW, 36, tealDark);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...white);
    doc.text('URAIAN JABATAN', margin, 14);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('PT Mitra Karya Prima', margin, 21);
    doc.setFontSize(7);
    doc.text(`Dokumen dibuat: ${new Date().toLocaleString('id-ID', { dateStyle: 'long' })}`, margin, 27);

    // Decorative line
    drawRect(0, 36, pageW, 1.5, [94, 151, 165]);
    y = 44;

    // ====================================================
    // SECTION 1: Identitas Jabatan
    // ====================================================
    addSection('1', 'IDENTITAS JABATAN');
    addField('Nama Jabatan', jabatan);
    addField('Unit / Subdit', subdit);
    addField('Direktorat', direktorat);
    addField('Atasan Langsung', atasanLangsung);
    y += 4;

    // ====================================================
    // SECTION 2: Daftar L3 Process yang Dimiliki
    // ====================================================
    addSection('2', 'DAFTAR L3 PROCESS YANG DIMILIKI');

    if (ownedProcesses.length === 0) {
        doc.setFontSize(9);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(...grayMed);
        doc.text('Tidak ada L3 process yang di-assign ke jabatan ini.', margin + 2, y);
        y += 6;
    } else {
        // Table header
        drawRect(margin, y - 3.5, contentW, 7, tealLight);
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...tealDark);
        doc.text('No.', margin + 2, y);
        doc.text('Kode L3', margin + 12, y);
        doc.text('Nama Proses (L3)', margin + 35, y);
        doc.text('Kategori L1', margin + 120, y);
        doc.text('Peran', margin + 165, y);
        y += 5;

        // Table rows
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...grayDark);
        ownedProcesses.forEach((p, idx) => {
            checkPage(5.5);
            if (idx % 2 === 1) drawRect(margin, y - 3.5, contentW, 5.5, [248, 250, 252]);
            doc.setFontSize(7);
            doc.text(String(idx + 1), margin + 2, y);
            doc.setFont('helvetica', 'bold');
            doc.text(p.id, margin + 12, y);
            doc.setFont('helvetica', 'normal');
            const l3Name = doc.splitTextToSize(p.l3, 82);
            doc.text(l3Name[0], margin + 35, y);
            const l1Short = (p.l1 || '').substring(0, 30);
            doc.text(l1Short, margin + 120, y);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(...tealDark);
            doc.text('A', margin + 170, y);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(...grayDark);
            y += 5;
        });
    }
    y += 4;

    // ====================================================
    // SECTION 3: Ruang Lingkup Akuntabilitas
    // ====================================================
    addSection('3', 'RUANG LINGKUP AKUNTABILITAS');

    // Key decisions: processes with strategicImpact >= 4 AND riskExposure >= 4
    const keyDecisionProcesses = ownedProcesses.filter(p => {
        const s = scoringMap[p.id];
        return s && s.strategicImpact >= 4 && s.riskExposure >= 4;
    });

    addField('Keputusan Utama', keyDecisionProcesses.length > 0
        ? keyDecisionProcesses.map(p => `${p.id} ${p.l3}`).join('; ')
        : 'Tidak ada proses dengan dampak strategis dan risiko tinggi (Strategic Impact ≥ 4 & Risk ≥ 4)');

    // Authority limits based on avg financialSensitivity
    const avgFinSens = ownedScoring.length > 0
        ? ownedScoring.reduce((sum, s) => sum + s.financialSensitivity, 0) / ownedScoring.length
        : 0;
    let authorityLevel;
    if (avgFinSens >= 0.7) authorityLevel = 'Tinggi — otoritas persetujuan anggaran/kontrak/kebijakan strategis';
    else if (avgFinSens >= 0.5) authorityLevel = 'Sedang — otoritas persetujuan operasional dan taktis';
    else authorityLevel = 'Rendah — otoritas eksekusi sesuai prosedur standar';
    addField('Batas Otoritas', `${authorityLevel} (Avg. Financial Sensitivity: ${avgFinSens.toFixed(2)})`);
    y += 4;

    // ====================================================
    // SECTION 4: Eksposur Dampak
    // ====================================================
    addSection('4', 'EKSPOSUR DAMPAK');

    // Financial impact range
    const totalFinImpact = ownedScoring.reduce((sum, s) => sum + (s.strategicImpact * s.riskExposure * s.financialSensitivity), 0);
    let financialRange;
    if (totalFinImpact >= 50) financialRange = 'Sangat Tinggi (>Rp 10 Miliar)';
    else if (totalFinImpact >= 30) financialRange = 'Tinggi (Rp 5-10 Miliar)';
    else if (totalFinImpact >= 15) financialRange = 'Sedang (Rp 1-5 Miliar)';
    else if (totalFinImpact >= 5) financialRange = 'Rendah (Rp 500 Juta - 1 Miliar)';
    else financialRange = 'Minimal (<Rp 500 Juta)';
    addField('Kisaran Dampak Finansial', financialRange);

    // Dominant risk category
    const avgStrategic = ownedScoring.length > 0 ? ownedScoring.reduce((s, x) => s + x.strategicImpact, 0) / ownedScoring.length : 0;
    const avgRisk = ownedScoring.length > 0 ? ownedScoring.reduce((s, x) => s + x.riskExposure, 0) / ownedScoring.length : 0;
    const avgRegulatory = ownedScoring.length > 0 ? ownedScoring.reduce((s, x) => s + x.regulatoryIntensity, 0) / ownedScoring.length : 0;

    const riskCategories = [
        { label: 'Operasional', score: avgRisk },
        { label: 'Finansial', score: avgFinSens * 5 },
        { label: 'Kepatuhan', score: avgRegulatory },
        { label: 'Reputasi', score: avgStrategic }
    ].sort((a, b) => b.score - a.score);

    addField('Kategori Risiko Dominan', `${riskCategories[0].label} (skor relatif: ${riskCategories[0].score.toFixed(1)}/5)`);
    y += 4;

    // ====================================================
    // SECTION 5: Indikator Kompleksitas
    // ====================================================
    addSection('5', 'INDIKATOR KOMPLEKSITAS');

    // Distinct process domains
    const uniqueDomains = new Set();
    ownedProcesses.forEach(p => {
        if (p.l1) uniqueDomains.add(p.l1);
    });
    addField('Jumlah Domain Proses', `${uniqueDomains.size} domain (${[...uniqueDomains].map(d => d.split(' ').slice(1).join(' ')).join(', ')})`);

    // Interdependency level
    const avgInterdep = ownedScoring.length > 0
        ? ownedScoring.reduce((s, x) => s + x.interdependencyCount, 0) / ownedScoring.length
        : 0;
    let interdepLevel;
    if (avgInterdep >= 5) interdepLevel = 'Tinggi';
    else if (avgInterdep >= 3) interdepLevel = 'Sedang';
    else interdepLevel = 'Rendah';
    addField('Tingkat Interdependency', `${interdepLevel} (Avg. ${avgInterdep.toFixed(1)} interdependensi per proses)`);

    // Regulatory intensity level
    let regLevel;
    if (avgRegulatory >= 4) regLevel = 'Tinggi';
    else if (avgRegulatory >= 2.5) regLevel = 'Sedang';
    else regLevel = 'Rendah';
    addField('Intensitas Regulasi', `${regLevel} (Avg. ${avgRegulatory.toFixed(1)}/5)`);
    y += 4;

    // ====================================================
    // SECTION 6: Driver Beban Kerja
    // ====================================================
    addSection('6', 'DRIVER BEBAN KERJA');

    // Volume utama
    const totalVolumePerMonth = ownedWorkload.reduce((sum, w) => sum + w.volumePerMonth, 0);
    const totalLoadHours = ownedWorkload.reduce((sum, w) => sum + (w.standardTimeHours * w.volumePerMonth), 0);
    addField('Volume Utama', `${totalVolumePerMonth} transaksi/proyek per bulan (${ownedWorkload.length} proses aktif)`);
    addField('Estimasi Beban Jam Kerja', `${totalLoadHours.toFixed(1)} jam/bulan (≈ ${(totalLoadHours / 160 * 100).toFixed(0)}% kapasitas)`);

    // SLA kritikal: processes with structuralWeight >= 4 AND volumeCategory >= 4
    const slaCritical = ownedWorkload.filter(w => w.structuralWeight >= 4 && w.volumeCategory >= 4);
    if (slaCritical.length > 0) {
        const slaProcessNames = slaCritical.map(w => {
            const p = processMap[w.l3Id];
            return p ? `${w.l3Id} ${p.l3}` : w.l3Id;
        });
        addField('SLA Kritikal', `${slaCritical.length} proses: ${slaProcessNames.join('; ')}`);
    } else {
        addField('SLA Kritikal', 'Tidak ada proses dengan bobot struktural dan volume tinggi secara simultan');
    }
    y += 4;

    // Shared column cursor for tables
    let cx;

    // ====================================================
    // SECTION 7: Detail Job Evaluation (Scoring Matrix)
    // ====================================================
    addSection('7', 'DETAIL JOB EVALUATION — SCORING MATRIX');

    if (ownedScoring.length === 0) {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(...grayMed);
        doc.text('Belum ada data scoring untuk proses di jabatan ini.', margin + 2, y);
        y += 6;
    } else {
        // Compact table with key scoring dimensions
        const scoreCols = [
            { key: 'l3Id', label: 'Kode', w: 12 },
            { key: 'name', label: 'Nama Proses', w: 38 },
            { key: 'strategicImpact', label: 'Strat', w: 10 },
            { key: 'riskExposure', label: 'Risk', w: 10 },
            { key: 'financialSensitivity', label: 'Fin.S', w: 10 },
            { key: 'complexityScore', label: 'Cmplx', w: 10 },
            { key: 'interdependencyCount', label: 'Intdp', w: 10 },
            { key: 'domainCount', label: 'Dom', w: 10 },
            { key: 'regulatoryIntensity', label: 'Reg.I', w: 10 },
            { key: 'specializationLevel', label: 'Spec', w: 10 },
            { key: 'freedomToAct', label: 'FtA', w: 10 },
            { key: 'reputationalRisk', label: 'Rep.R', w: 10 },
            { key: 'esgImpact', label: 'ESG', w: 10 },
        ];

        // Table header
        checkPage(12);
        drawRect(margin, y - 3.5, contentW, 7, tealLight);
        doc.setFontSize(5.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...tealDark);
        cx = margin + 1;
        scoreCols.forEach(col => {
            doc.text(col.label, cx, y);
            cx += col.w;
        });
        y += 5;

        // Rows
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...grayDark);
        ownedScoring.forEach((s, idx) => {
            checkPage(5);
            if (idx % 2 === 1) drawRect(margin, y - 3, contentW, 4.5, [248, 250, 252]);
            doc.setFontSize(5.5);
            const p = processMap[s.l3Id];
            cx = margin + 1;
            doc.setFont('helvetica', 'bold');
            doc.text(s.l3Id, cx, y); cx += scoreCols[0].w;
            doc.setFont('helvetica', 'normal');
            const pName = p ? p.l3.substring(0, 28) : s.l3Id;
            doc.text(pName, cx, y); cx += scoreCols[1].w;
            doc.text(String(s.strategicImpact || 0), cx + 2, y); cx += scoreCols[2].w;
            doc.text(String(s.riskExposure || 0), cx + 2, y); cx += scoreCols[3].w;
            doc.text(String((s.financialSensitivity || 0).toFixed(1)), cx, y); cx += scoreCols[4].w;
            doc.text(String(s.complexityScore || 0), cx + 2, y); cx += scoreCols[5].w;
            doc.text(String(s.interdependencyCount || 0), cx + 2, y); cx += scoreCols[6].w;
            doc.text(String(s.domainCount || 0), cx + 2, y); cx += scoreCols[7].w;
            doc.text(String(s.regulatoryIntensity || 0), cx + 2, y); cx += scoreCols[8].w;
            doc.text(String(s.specializationLevel || 0), cx + 2, y); cx += scoreCols[9].w;
            doc.text(String(s.freedomToAct || 0), cx + 2, y); cx += scoreCols[10].w;
            doc.text(String(s.reputationalRisk || 0), cx + 2, y); cx += scoreCols[11].w;
            doc.text(String(s.esgImpact || 0), cx + 2, y);
            y += 4.5;
        });

        // Average row
        checkPage(6);
        drawRect(margin, y - 3, contentW, 5.5, tealLight);
        doc.setFontSize(5.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...tealDark);
        cx = margin + 1;
        doc.text('RATA-RATA', cx, y); cx += scoreCols[0].w + scoreCols[1].w;
        const n = ownedScoring.length;
        const avg = (field) => (ownedScoring.reduce((s, x) => s + (x[field] || 0), 0) / n).toFixed(1);
        doc.text(avg('strategicImpact'), cx + 2, y); cx += scoreCols[2].w;
        doc.text(avg('riskExposure'), cx + 2, y); cx += scoreCols[3].w;
        doc.text(avg('financialSensitivity'), cx, y); cx += scoreCols[4].w;
        doc.text(avg('complexityScore'), cx + 2, y); cx += scoreCols[5].w;
        doc.text(avg('interdependencyCount'), cx + 2, y); cx += scoreCols[6].w;
        doc.text(avg('domainCount'), cx + 2, y); cx += scoreCols[7].w;
        doc.text(avg('regulatoryIntensity'), cx + 2, y); cx += scoreCols[8].w;
        doc.text(avg('specializationLevel'), cx + 2, y); cx += scoreCols[9].w;
        doc.text(avg('freedomToAct'), cx + 2, y); cx += scoreCols[10].w;
        doc.text(avg('reputationalRisk'), cx + 2, y); cx += scoreCols[11].w;
        doc.text(avg('esgImpact'), cx + 2, y);
        doc.setTextColor(...grayDark);
        y += 8;
    }

    // ====================================================
    // SECTION 8: Detail Workload Analysis
    // ====================================================
    addSection('8', 'DETAIL WORKLOAD ANALYSIS');

    if (ownedWorkload.length === 0) {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(...grayMed);
        doc.text('Belum ada data workload untuk proses di jabatan ini.', margin + 2, y);
        y += 6;
    } else {
        // Table header
        const wlCols = [
            { label: 'Kode', w: 14 },
            { label: 'Nama Proses', w: 48 },
            { label: 'Vol/Bln', w: 18 },
            { label: 'Std Time (Jam)', w: 22 },
            { label: 'Str. Weight', w: 18 },
            { label: 'Vol. Cat', w: 14 },
            { label: 'Load Hrs/Bln', w: 22 },
            { label: 'Load Index', w: 22 },
        ];

        checkPage(12);
        drawRect(margin, y - 3.5, contentW, 7, tealLight);
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...tealDark);
        cx = margin + 1;
        wlCols.forEach(col => {
            doc.text(col.label, cx, y);
            cx += col.w;
        });
        y += 5;

        // Rows
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...grayDark);
        let totalVolume = 0, totalHours = 0, totalLoadIdx = 0;
        ownedWorkload.forEach((w, idx) => {
            checkPage(5);
            if (idx % 2 === 1) drawRect(margin, y - 3, contentW, 5, [248, 250, 252]);
            doc.setFontSize(6.5);
            const p = processMap[w.l3Id];
            const loadHrs = w.standardTimeHours * w.volumePerMonth;
            const loadIdx = w.structuralWeight * w.volumeCategory;
            totalVolume += w.volumePerMonth;
            totalHours += loadHrs;
            totalLoadIdx += loadIdx;

            cx = margin + 1;
            doc.setFont('helvetica', 'bold');
            doc.text(w.l3Id, cx, y); cx += wlCols[0].w;
            doc.setFont('helvetica', 'normal');
            const pName = p ? p.l3.substring(0, 36) : w.l3Id;
            doc.text(pName, cx, y); cx += wlCols[1].w;
            doc.text(String(w.volumePerMonth), cx + 2, y); cx += wlCols[2].w;
            doc.text(w.standardTimeHours.toFixed(1), cx + 2, y); cx += wlCols[3].w;
            doc.text(String(w.structuralWeight), cx + 4, y); cx += wlCols[4].w;
            doc.text(String(w.volumeCategory), cx + 4, y); cx += wlCols[5].w;
            doc.text(loadHrs.toFixed(1), cx + 2, y); cx += wlCols[6].w;
            doc.text(String(loadIdx), cx + 4, y);
            y += 5;
        });

        // Total row
        checkPage(7);
        drawRect(margin, y - 3, contentW, 6, tealLight);
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...tealDark);
        cx = margin + 1;
        doc.text('TOTAL', cx, y);
        cx += wlCols[0].w + wlCols[1].w;
        doc.text(String(totalVolume), cx + 2, y); cx += wlCols[2].w;
        doc.text('—', cx + 2, y); cx += wlCols[3].w;
        doc.text('—', cx + 4, y); cx += wlCols[4].w;
        doc.text('—', cx + 4, y); cx += wlCols[5].w;
        doc.text(totalHours.toFixed(1), cx + 2, y); cx += wlCols[6].w;
        doc.text(String(totalLoadIdx), cx + 4, y);
        doc.setTextColor(...grayDark);
        y += 8;

        // Capacity utilization summary
        const capacityPct = (totalHours / 160 * 100).toFixed(0);
        let capacityLabel;
        if (totalHours > 176) capacityLabel = 'OVERLOADED — melebihi kapasitas standar 160 jam/bulan';
        else if (totalHours > 128) capacityLabel = 'TINGGI — mendekati kapasitas penuh';
        else if (totalHours > 80) capacityLabel = 'SEDANG — utilisasi seimbang';
        else capacityLabel = 'RENDAH — masih ada kapasitas signifikan';
        addField('Utilisasi Kapasitas', `${capacityPct}% (${totalHours.toFixed(1)} dari 160 jam/bulan) → ${capacityLabel}`);
    }
    y += 4;

    // ====================================================
    // SECTION 9: Ringkasan Hay Index (Bonus)
    // ====================================================
    if (jobEvalResult) {
        addSection('9', 'RINGKASAN EVALUASI JABATAN (SYSTEMIC IMPACT)');

        addField('Systemic Impact Index', `${jobEvalResult.jobSizeIndex} (Rank #${jobEvalResult.rank})`);
        addField('Know-How (Capital)', String(jobEvalResult.knowHowScore));
        addField('PS Effective (Cognitive)', String(jobEvalResult.problemSolvingEffective));
        addField('Accountability (Risk Exp.)', String(jobEvalResult.accountabilityScore));
        addField('Job Profile', jobEvalResult.profile);
    }

    // ====================================================
    // FOOTER
    // ====================================================
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        drawRect(0, 287, pageW, 10, [248, 250, 252]);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...grayMed);
        doc.text(`Uraian Jabatan — ${jabatan} | PT Mitra Karya Prima`, margin, 293);
        doc.text(`Halaman ${i} / ${pageCount}`, pageW - margin - 25, 293);
    }

    const safeName = subdit.replace(/[^a-zA-Z0-9]/g, '_');
    doc.save(`Uraian_Jabatan_${safeName}_${new Date().toISOString().slice(0, 10)}.pdf`);
}


// ============================================================
// XLSX EXPORTS
// ============================================================

/**
 * Export 1: Process Ownership Matrix → XLSX
 * Columns: L3 ID, L3 Process Name, L1 Category, L2 Group, Subdit (Accountable),
 *          Direktorat, RACI Roles, Status
 */
export function exportOwnershipXLSX(processes, ownership, orgStructure) {
    const processMap = {};
    processes.forEach(p => { processMap[p.id] = p; });

    const subditDirMap = {};
    orgStructure.forEach(o => { subditDirMap[o.subdit] = o.direktorat; });

    // Group ownership by L3
    const ownershipByL3 = {};
    ownership.forEach(o => {
        if (!ownershipByL3[o.l3Id]) ownershipByL3[o.l3Id] = [];
        ownershipByL3[o.l3Id].push(o);
    });

    const rows = [];
    const allL3Ids = [...new Set([
        ...processes.map(p => p.id),
        ...ownership.map(o => o.l3Id)
    ])].sort();

    allL3Ids.forEach(l3Id => {
        const proc = processMap[l3Id];
        if (!proc) return;

        const assigns = ownershipByL3[l3Id] || [];
        const accountable = assigns.find(a => a.accountable);
        const responsible = assigns.filter(a => a.responsible).map(a => a.subdit);
        const consulted = assigns.filter(a => a.consulted).map(a => a.subdit);
        const informed = assigns.filter(a => a.informed).map(a => a.subdit);

        rows.push({
            'L3 ID': l3Id,
            'Kategori L1': proc.l1 || proc.l1Category || '',
            'Grup L2': proc.l2 || proc.l2Group || '',
            'Nama Proses L3': proc.l3 || proc.name || '',
            'Accountable (A)': accountable ? accountable.subdit : '— Belum Assigned',
            'Direktorat': accountable ? (subditDirMap[accountable.subdit] || '') : '',
            'Responsible (R)': responsible.join(', ') || '-',
            'Consulted (C)': consulted.join(', ') || '-',
            'Informed (I)': informed.join(', ') || '-',
            'Status': accountable ? 'Mapped' : 'Orphan'
        });
    });

    const ws = XLSX.utils.json_to_sheet(rows);

    // Auto-size columns
    const colWidths = Object.keys(rows[0] || {}).map(key => {
        const maxLen = Math.max(
            key.length,
            ...rows.map(r => String(r[key] || '').length)
        );
        return { wch: Math.min(maxLen + 2, 50) };
    });
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Process Ownership Matrix');

    XLSX.writeFile(wb, `Process_Ownership_Matrix_${new Date().toISOString().slice(0, 10)}.xlsx`);
}


/**
 * Export 2: Scoring Matrix per Subdit → XLSX
 * Sheet per Subdit, each with all L3 processes and their 12 scoring dimensions
 */
export function exportScoringXLSX(processes, ownership, scoring, orgStructure) {
    const processMap = {};
    processes.forEach(p => { processMap[p.id] = p; });

    const scoringMap = {};
    scoring.forEach(s => { scoringMap[s.l3Id] = s; });

    const subditDirMap = {};
    orgStructure.forEach(o => { subditDirMap[o.subdit] = o.direktorat; });

    // Group L3s by Subdit (accountable ownership)
    const accountable = ownership.filter(o => o.accountable);
    const subditL3Map = {};
    accountable.forEach(o => {
        if (!subditL3Map[o.subdit]) subditL3Map[o.subdit] = [];
        subditL3Map[o.subdit].push(o.l3Id);
    });

    const wb = XLSX.utils.book_new();

    // Summary sheet first
    const summaryRows = Object.entries(subditL3Map)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([subdit, l3Ids]) => {
            const scores = l3Ids.map(id => scoringMap[id]).filter(Boolean);
            const avgField = (field) => scores.length > 0
                ? (scores.reduce((s, sc) => s + (sc[field] || 0), 0) / scores.length).toFixed(2)
                : 'N/A';
            return {
                'Subdit': subdit,
                'Direktorat': subditDirMap[subdit] || '',
                'Jumlah L3': l3Ids.length,
                'AVG Strategic Impact': avgField('strategicImpact'),
                'AVG Risk Exposure': avgField('riskExposure'),
                'AVG Complexity': avgField('complexityScore'),
                'AVG Domain Count': avgField('domainCount'),
                'AVG Reg. Intensity': avgField('regulatoryIntensity'),
                'AVG Specialization': avgField('specializationLevel'),
                'AVG Freedom to Act': avgField('freedomToAct'),
                'AVG Reg. Exposure': avgField('regulatoryExposure'),
                'AVG Rep. Risk': avgField('reputationalRisk'),
                'AVG ESG Impact': avgField('esgImpact')
            };
        });

    const summaryWs = XLSX.utils.json_to_sheet(summaryRows);
    const summaryColWidths = Object.keys(summaryRows[0] || {}).map(key => {
        const maxLen = Math.max(key.length, ...summaryRows.map(r => String(r[key] || '').length));
        return { wch: Math.min(maxLen + 2, 30) };
    });
    summaryWs['!cols'] = summaryColWidths;
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary per Subdit');

    // One sheet per Subdit
    Object.entries(subditL3Map)
        .sort(([a], [b]) => a.localeCompare(b))
        .forEach(([subdit, l3Ids]) => {
            const rows = l3Ids.sort().map(l3Id => {
                const proc = processMap[l3Id];
                const sc = scoringMap[l3Id] || {};
                return {
                    'L3 ID': l3Id,
                    'Kategori L1': proc?.l1 || proc?.l1Category || '',
                    'Grup L2': proc?.l2 || proc?.l2Group || '',
                    'Nama Proses L3': proc?.l3 || proc?.name || '',
                    // Stage 1 - Capital Formation
                    'Domain Count (1-20)': sc.domainCount || '',
                    'Regulatory Intensity (1-5)': sc.regulatoryIntensity || '',
                    'Specialization Level (1-5)': sc.specializationLevel || '',
                    // Stage 2 - Cognitive Transformation
                    'Complexity Score (1-5)': sc.complexityScore || '',
                    'Interdependency Count (0-20)': sc.interdependencyCount || '',
                    // Stage 3 - Delegated Risk Exposure
                    'Strategic Impact (1-5)': sc.strategicImpact || '',
                    'Risk Exposure (1-5)': sc.riskExposure || '',
                    'Financial Sensitivity (0-1)': sc.financialSensitivity || '',
                    // Systemic Exposure Scale
                    'Freedom to Act (1-5)': sc.freedomToAct || '',
                    'Regulatory Exposure (1-5)': sc.regulatoryExposure || '',
                    'Reputational Risk (1-5)': sc.reputationalRisk || '',
                    'ESG Impact (1-5)': sc.esgImpact || ''
                };
            });

            const ws = XLSX.utils.json_to_sheet(rows);
            const colWidths = Object.keys(rows[0] || {}).map(key => {
                const maxLen = Math.max(key.length, ...rows.map(r => String(r[key] || '').length));
                return { wch: Math.min(maxLen + 2, 35) };
            });
            ws['!cols'] = colWidths;

            // Sheet name max 31 chars
            const sheetName = subdit.length > 31 ? subdit.slice(0, 31) : subdit;
            XLSX.utils.book_append_sheet(wb, ws, sheetName);
        });

    XLSX.writeFile(wb, `Scoring_Matrix_per_Subdit_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
