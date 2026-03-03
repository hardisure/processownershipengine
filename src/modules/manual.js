/**
 * Manual Book Module
 * In-app comprehensive manual for OrgEngine
 * Covers all modules, formulas, and operational guide
 */

import { el } from '../utils/helpers.js';

export function renderManual(container) {
  container.innerHTML = '';

  // Header
  container.appendChild(el('div', { className: 'module-header' }, [
    el('h2', { textContent: '📖 Manual Book — Organizational Engineering Engine' }),
    el('p', { className: 'module-desc', textContent: 'Panduan lengkap penggunaan aplikasi, teori, formula, dan interpretasi hasil analisis.' })
  ]));

  // Download PDF button
  const downloadBar = el('div', { style: { display: 'flex', gap: '8px', marginBottom: '24px' } });
  const pdfBtn = el('button', {
    className: 'btn btn-primary',
    innerHTML: '📄 Unduh Manual (PDF)',
    onclick: () => exportManualPDF()
  });
  downloadBar.appendChild(pdfBtn);

  // Table of Contents button
  const tocBtn = el('button', {
    className: 'btn btn-outline',
    innerHTML: '📋 Daftar Isi',
    onclick: () => {
      const toc = document.getElementById('manual-toc');
      if (toc) toc.scrollIntoView({ behavior: 'smooth' });
    }
  });
  downloadBar.appendChild(tocBtn);
  container.appendChild(downloadBar);

  // Build manual content
  const content = el('div', { id: 'manual-content' });

  // === TABLE OF CONTENTS ===
  content.innerHTML = `
    <div class="card" id="manual-toc" style="margin-bottom:24px">
      <div class="card-header"><div class="card-title">📋 Daftar Isi</div></div>
      <div style="columns:2;gap:24px;padding:8px 0;font-size:0.78rem">
        <div style="margin-bottom:6px"><a href="#bab1" style="color:var(--accent-teal);text-decoration:none">Bab 1 — Pendahuluan</a></div>
        <div style="margin-bottom:6px"><a href="#bab2" style="color:var(--accent-teal);text-decoration:none">Bab 2 — Dashboard (Decision Cockpit)</a></div>
        <div style="margin-bottom:6px"><a href="#bab3" style="color:var(--accent-teal);text-decoration:none">Bab 3 — Modul 1: Process Analysis</a></div>
        <div style="margin-bottom:6px"><a href="#bab4" style="color:var(--accent-teal);text-decoration:none">Bab 4 — Modul 2: Job Evaluation</a></div>
        <div style="margin-bottom:6px"><a href="#bab4b" style="color:var(--accent-teal);text-decoration:none">Bab 4B — Pedoman Penilaian Scoring Matrix</a></div>
        <div style="margin-bottom:6px"><a href="#bab5" style="color:var(--accent-teal);text-decoration:none">Bab 5 — Modul 3: Workload Analysis</a></div>
        <div style="margin-bottom:6px"><a href="#bab6" style="color:var(--accent-teal);text-decoration:none">Bab 6 — Modul 4: Org Simulator</a></div>
        <div style="margin-bottom:6px"><a href="#bab7" style="color:var(--accent-teal);text-decoration:none">Bab 7 — Risk Severity Index</a></div>
        <div style="margin-bottom:6px"><a href="#bab8" style="color:var(--accent-teal);text-decoration:none">Bab 8 — Panduan Ekspor Data</a></div>
        <div style="margin-bottom:6px"><a href="#bab9" style="color:var(--accent-teal);text-decoration:none">Bab 9 — Glossarium & Rumus</a></div>
      </div>
    </div>
  `;

  // === BAB 1: PENDAHULUAN ===
  content.innerHTML += buildChapter('bab1', '1', 'Pendahuluan', `
    <h4 style="color:var(--text-heading);margin-bottom:8px">1.1 Latar Belakang</h4>
    <p>Organizational Engineering Engine (OrgEngine) adalah <strong>analytical engine</strong> untuk perancangan organisasi berbasis proses bisnis. Engine ini menggunakan kerangka APQC Process Classification Framework (PCF) sebagai basis pemetaan proses L1–L3 dan mengintegrasikan pendekatan Hay Method untuk evaluasi jabatan.</p>
    <p>Tujuan utama engine ini adalah menyediakan <strong>evidence-based decision support</strong> bagi tingkat Direksi untuk:</p>
    <ul>
      <li>Memetakan kepemilikan proses bisnis secara transparan (RACI)</li>
      <li>Mengevaluasi bobot jabatan berdasarkan eksposur sistemik</li>
      <li>Menganalisis beban kerja dan mendeteksi ketimpangan</li>
      <li>Mensimulasikan skenario reorganisasi sebelum implementasi</li>
    </ul>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">1.2 Arsitektur Sistem</h4>
    <p>Engine terdiri dari 4 modul utama yang saling terintegrasi:</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0">
      <div style="background:rgba(94,151,165,0.06);border:1px solid rgba(94,151,165,0.15);border-radius:8px;padding:10px">
        <div style="font-weight:700;color:#5E97A5;font-size:0.75rem">M1 — Process Analysis</div>
        <div style="font-size:0.7rem;color:var(--text-muted);margin-top:4px">Pemetaan proses bisnis L3 ke struktur organisasi menggunakan RACI</div>
      </div>
      <div style="background:rgba(96,165,250,0.06);border:1px solid rgba(96,165,250,0.15);border-radius:8px;padding:10px">
        <div style="font-weight:700;color:#5E97A5;font-size:0.75rem">M2 — Job Evaluation</div>
        <div style="font-size:0.7rem;color:var(--text-muted);margin-top:4px">Evaluasi bobot jabatan menggunakan model multiplikatif kausal v2.0</div>
      </div>
      <div style="background:rgba(249,115,22,0.06);border:1px solid rgba(249,115,22,0.15);border-radius:8px;padding:10px">
        <div style="font-weight:700;color:#F97316;font-size:0.75rem">M3 — Workload Analysis</div>
        <div style="font-size:0.7rem;color:var(--text-muted);margin-top:4px">Analisis beban kerja relatif dan absolut, deteksi ketimpangan</div>
      </div>
      <div style="background:rgba(99,102,241,0.06);border:1px solid rgba(99,102,241,0.15);border-radius:8px;padding:10px">
        <div style="font-weight:700;color:#818CF8;font-size:0.75rem">M4 — Org Simulator</div>
        <div style="font-size:0.7rem;color:var(--text-muted);margin-top:4px">Simulasi what-if untuk reorganisasi proses bisnis</div>
      </div>
    </div>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">1.3 Alur Kerja</h4>
    <div style="background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:10px;padding:14px;font-size:0.72rem;text-align:center">
      <div style="display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap">
        <span style="background:rgba(94,151,165,0.15);padding:6px 12px;border-radius:6px;font-weight:600;color:#5E97A5">1. Input Data Proses</span>
        <span style="color:var(--text-muted)">→</span>
        <span style="background:rgba(94,151,165,0.15);padding:6px 12px;border-radius:6px;font-weight:600;color:#5E97A5">2. Assign RACI</span>
        <span style="color:var(--text-muted)">→</span>
        <span style="background:rgba(96,165,250,0.15);padding:6px 12px;border-radius:6px;font-weight:600;color:#5E97A5">3. Scoring 12 Dimensi</span>
        <span style="color:var(--text-muted)">→</span>
        <span style="background:rgba(249,115,22,0.15);padding:6px 12px;border-radius:6px;font-weight:600;color:#F97316">4. Input Workload</span>
        <span style="color:var(--text-muted)">→</span>
        <span style="background:rgba(99,102,241,0.15);padding:6px 12px;border-radius:6px;font-weight:600;color:#818CF8">5. Analisis & Simulasi</span>
      </div>
    </div>
  `);

  // === BAB 2: DASHBOARD ===
  content.innerHTML += buildChapter('bab2', '2', 'Dashboard (Decision Cockpit)', `
    <p>Dashboard adalah halaman utama yang menyajikan ringkasan eksekutif untuk pengambilan keputusan tingkat Direksi. Dibagi menjadi dua kategori indikator:</p>

    <h4 style="color:var(--text-heading);margin-bottom:8px">2.1 Governance Risk Indicators (Prioritas Tinggi)</h4>
    <p>Indikator yang memerlukan perhatian segera jika tidak berwarna hijau:</p>
    <table style="width:100%;font-size:0.72rem;margin:10px 0">
      <thead><tr style="border-bottom:1px solid var(--border-subtle)">
        <th style="text-align:left;padding:6px">Indikator</th>
        <th style="text-align:left;padding:6px">Definisi</th>
        <th style="text-align:left;padding:6px">Threshold</th>
      </tr></thead>
      <tbody>
        <tr><td style="padding:6px;font-weight:600">Orphan Processes</td>
          <td style="padding:6px">Jumlah proses L3 yang belum memiliki penanggung jawab (Accountable)</td>
          <td style="padding:6px">Target: 0</td></tr>
        <tr><td style="padding:6px;font-weight:600">ACI (Accountability Concentration Index)</td>
          <td style="padding:6px">Persentase proses yang dimiliki subdit terbesar terhadap total proses. Mengukur konsentrasi tanggung jawab.</td>
          <td style="padding:6px">🟢 &lt;20% | 🟡 20-25% | 🔴 &gt;25%</td></tr>
        <tr><td style="padding:6px;font-weight:600">Workload Gini Coefficient</td>
          <td style="padding:6px">Ukuran ketimpangan distribusi beban kerja antar subdit (0 = sempurna merata, 1 = timpang total).</td>
          <td style="padding:6px">🟢 &lt;0.3 | 🟡 0.3-0.5 | 🔴 &gt;0.5</td></tr>
      </tbody>
    </table>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">2.2 Structural Metrics (Informasional)</h4>
    <table style="width:100%;font-size:0.72rem;margin:10px 0">
      <thead><tr style="border-bottom:1px solid var(--border-subtle)">
        <th style="text-align:left;padding:6px">Metrik</th>
        <th style="text-align:left;padding:6px">Definisi</th>
      </tr></thead>
      <tbody>
        <tr><td style="padding:6px;font-weight:600">L3 Coverage</td><td style="padding:6px">Persentase proses L3 yang sudah ter-assign ke subdit</td></tr>
        <tr><td style="padding:6px;font-weight:600">Avg Job Size</td><td style="padding:6px">Rata-rata Job Size Index seluruh subdit</td></tr>
        <tr><td style="padding:6px;font-weight:600">Total Subdits</td><td style="padding:6px">Jumlah subdit yang aktif dalam organisasi</td></tr>
      </tbody>
    </table>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">2.3 Snapshot Comparison</h4>
    <p>Dashboard menyimpan snapshot data sebelumnya untuk membandingkan perubahan (delta %). Setiap kali data berubah, sistem menyimpan snapshot sebagai baseline perbandingan.</p>
  `);

  // === BAB 3: MODULE 1 ===
  content.innerHTML += buildChapter('bab3', '3', 'Modul 1 — Process Analysis', `
    <h4 style="color:var(--text-heading);margin-bottom:8px">3.1 Konsep RACI</h4>
    <p>Setiap proses L3 harus memiliki penugasan RACI (Responsible, Accountable, Consulted, Informed):</p>
    <table style="width:100%;font-size:0.72rem;margin:10px 0">
      <thead><tr style="border-bottom:1px solid var(--border-subtle)">
        <th style="text-align:left;padding:6px">Peran</th>
        <th style="text-align:left;padding:6px">Definisi</th>
        <th style="text-align:left;padding:6px">Aturan</th>
      </tr></thead>
      <tbody>
        <tr><td style="padding:6px;font-weight:700;color:#DC2626">Accountable (A)</td>
          <td style="padding:6px">Pemilik akuntabilitas utama atas proses. Bertanggung jawab atas hasil akhir.</td>
          <td style="padding:6px">Hanya <strong>1 subdit per proses</strong></td></tr>
        <tr><td style="padding:6px;font-weight:700;color:#3AB7BF">Responsible (R)</td>
          <td style="padding:6px">Pelaksana operasional yang mengerjakan proses.</td>
          <td style="padding:6px">Bisa lebih dari 1</td></tr>
        <tr><td style="padding:6px;font-weight:700;color:#f59e0b">Consulted (C)</td>
          <td style="padding:6px">Pihak yang dimintai pendapat/masukan sebelum keputusan.</td>
          <td style="padding:6px">Opsional</td></tr>
        <tr><td style="padding:6px;font-weight:700;color:#6366F1">Informed (I)</td>
          <td style="padding:6px">Pihak yang perlu diberitahu setelah keputusan/eksekusi.</td>
          <td style="padding:6px">Opsional</td></tr>
      </tbody>
    </table>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">3.2 Hirarki Proses (L1 → L2 → L3)</h4>
    <p>Proses bisnis disusun dalam 3 level berdasarkan APQC PCF:</p>
    <ul>
      <li><strong>L1 (Category)</strong>: Kelompok besar proses (misal: "1.0 Perencanaan Strategis")</li>
      <li><strong>L2 (Group)</strong>: Sub-kategori (misal: "1.1 Merumuskan RJPP")</li>
      <li><strong>L3 (Activity)</strong>: Aktivitas spesifik yang dikelola (misal: "Analisa Kondisi Eksternal dan Internal")</li>
    </ul>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">3.3 ACI (Accountability Concentration Index)</h4>
    <p><strong>Rumus:</strong></p>
    <div style="background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:8px;padding:12px;font-family:monospace;font-size:0.75rem;margin:8px 0;text-align:center">
      ACI = (Jumlah L3 di subdit terbesar / Total L3) × 100%
    </div>
    <p>ACI mengukur apakah ada subdit yang menguasai terlalu banyak proses. ACI tinggi menandakan risiko konsentrasi — jika subdit tersebut gagal, dampaknya akan sangat luas.</p>
  `);

  // === BAB 4: MODULE 2 ===
  content.innerHTML += buildChapter('bab4', '4', 'Modul 2 — Job Evaluation', `
    <h4 style="color:var(--text-heading);margin-bottom:8px">4.1 Filosofi Model v2.0</h4>
    <p><strong>"Job Size adalah ukuran eksposur sistemik dan kapasitas transformasional yang diemban oleh suatu peran terhadap kelangsungan dan nilai organisasi."</strong></p>
    <p>Job Size <em>bukan</em> ukuran posisi struktural, bukan ukuran jumlah bawahan, dan bukan ukuran volume kerja operasional. Model v2.0 menggunakan pendekatan <strong>intensity-dominant normalization</strong> — skor didasarkan pada <em>kualitas dan intensitas</em>, bukan jumlah proses.</p>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">4.2 Model Multiplikatif Kausal</h4>
    <div style="background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:8px;padding:14px;font-family:monospace;font-size:0.82rem;margin:8px 0;text-align:center;font-weight:700;color:var(--accent-teal)">
      Job Size = KH<sup>α</sup> × PS<sub>eff</sub><sup>β</sup> × AC<sup>γ</sup>
    </div>
    <p style="font-size:0.72rem;color:var(--text-muted);text-align:center">α = 0.35, β = 0.35, γ = 0.30 (default)</p>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">4.3 Tiga Stage Perhitungan</h4>

    <div style="background:rgba(99,102,241,0.05);border-left:3px solid #818CF8;padding:12px;border-radius:0 8px 8px 0;margin:8px 0">
      <div style="font-weight:700;color:#818CF8;font-size:0.78rem">Stage 1 — Capital Formation (Know-How)</div>
      <div style="font-family:monospace;font-size:0.72rem;margin:6px 0;color:var(--text-primary)">KH = AVG(Domain Count + Reg. Intensity + Specialization) per L3</div>
      <div style="font-size:0.7rem;color:var(--text-muted)">Mengukur akumulasi modal pengetahuan — berapa banyak domain, kedalaman regulasi, dan tingkat spesialisasi yang dibutuhkan. Menggunakan AVG agar tidak bias terhadap jumlah proses.</div>
    </div>

    <div style="background:rgba(96,165,250,0.05);border-left:3px solid #5E97A5;padding:12px;border-radius:0 8px 8px 0;margin:8px 0">
      <div style="font-weight:700;color:#5E97A5;font-size:0.78rem">Stage 2 — Cognitive Transformation (Problem Solving)</div>
      <div style="font-family:monospace;font-size:0.72rem;margin:6px 0;color:var(--text-primary)">PS = AVG(Complexity) × AVG(Interdependency) × √n</div>
      <div style="font-size:0.7rem;color:var(--text-muted)">Mengukur intensitas transformasi kognitif — seberapa kompleks masalah yang harus dipecahkan dan seberapa saling terkait prosesnya. √n memberikan bonus skala moderat.</div>
    </div>

    <div style="background:rgba(94,151,165,0.05);border-left:3px solid #5E97A5;padding:12px;border-radius:0 8px 8px 0;margin:8px 0">
      <div style="font-weight:700;color:#5E97A5;font-size:0.78rem">Stage 3 — Delegated Risk Exposure (Accountability)</div>
      <div style="font-family:monospace;font-size:0.72rem;margin:6px 0;color:var(--text-primary)">AC = AVG(FtA × Strategic × Risk × SysExp) × log₂(n+1)</div>
      <div style="font-size:0.7rem;color:var(--text-muted)">Mengukur eksposur risiko — seberapa besar dampak strategis, paparan risiko, dan otonomi keputusan. log₂(n+1) mencegah dominasi volume.</div>
    </div>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">4.4 Scoring Matrix — 12 Dimensi</h4>
    <p>Setiap proses L3 dinilai pada 12 dimensi yang dikelompokkan ke dalam 3 Stage + Systemic Exposure Scale:</p>
    <table style="width:100%;font-size:0.68rem;margin:10px 0">
      <thead><tr style="border-bottom:1px solid var(--border-subtle)">
        <th style="padding:4px">Kode</th><th style="padding:4px">Nama</th><th style="padding:4px">Skala</th><th style="padding:4px">Stage</th>
      </tr></thead>
      <tbody>
        <tr><td style="padding:4px">Dom.</td><td style="padding:4px">Domain Count</td><td style="padding:4px">1–20</td><td style="padding:4px">Stage 1</td></tr>
        <tr><td style="padding:4px">Reg.I</td><td style="padding:4px">Regulatory Intensity</td><td style="padding:4px">1–5</td><td style="padding:4px">Stage 1</td></tr>
        <tr><td style="padding:4px">Spec.</td><td style="padding:4px">Specialization Level</td><td style="padding:4px">1–5</td><td style="padding:4px">Stage 1</td></tr>
        <tr><td style="padding:4px">Cmplx</td><td style="padding:4px">Complexity Score</td><td style="padding:4px">1–5</td><td style="padding:4px">Stage 2</td></tr>
        <tr><td style="padding:4px">Inter.</td><td style="padding:4px">Interdependency Count</td><td style="padding:4px">0–20</td><td style="padding:4px">Stage 2</td></tr>
        <tr><td style="padding:4px">Strat.</td><td style="padding:4px">Strategic Impact</td><td style="padding:4px">1–5</td><td style="padding:4px">Stage 3</td></tr>
        <tr><td style="padding:4px">Risk</td><td style="padding:4px">Risk Exposure</td><td style="padding:4px">1–5</td><td style="padding:4px">Stage 3</td></tr>
        <tr><td style="padding:4px">Fin.S</td><td style="padding:4px">Financial Sensitivity</td><td style="padding:4px">0.0–1.0</td><td style="padding:4px">Stage 3</td></tr>
        <tr><td style="padding:4px">FtA</td><td style="padding:4px">Freedom to Act</td><td style="padding:4px">1–5</td><td style="padding:4px">SysExp</td></tr>
        <tr><td style="padding:4px">Reg.E</td><td style="padding:4px">Regulatory Exposure</td><td style="padding:4px">1–5</td><td style="padding:4px">SysExp</td></tr>
        <tr><td style="padding:4px">Rep.R</td><td style="padding:4px">Reputational Risk</td><td style="padding:4px">1–5</td><td style="padding:4px">SysExp</td></tr>
        <tr><td style="padding:4px">ESG</td><td style="padding:4px">ESG Impact</td><td style="padding:4px">1–5</td><td style="padding:4px">SysExp</td></tr>
      </tbody>
    </table>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">4.5 Robustness Tests</h4>
    <p>Engine menjalankan 4 uji ketahanan untuk memastikan model tidak bias:</p>
    <table style="width:100%;font-size:0.72rem;margin:10px 0">
      <thead><tr style="border-bottom:1px solid var(--border-subtle)">
        <th style="text-align:left;padding:6px">Test</th>
        <th style="text-align:left;padding:6px">Mengukur</th>
        <th style="text-align:left;padding:6px">Threshold</th>
      </tr></thead>
      <tbody>
        <tr><td style="padding:6px;font-weight:600">Sensitivity Test</td>
          <td style="padding:6px">Apakah ±10% perubahan input mengubah ranking secara drastis?</td>
          <td style="padding:6px">Rank changes ≤ 2</td></tr>
        <tr><td style="padding:6px;font-weight:600">Extreme Scenario</td>
          <td style="padding:6px">Apakah subdit kecil bisa menyaingi subdit besar hanya karena volume?</td>
          <td style="padding:6px">Top-3 tidak berubah</td></tr>
        <tr><td style="padding:6px;font-weight:600">Correlation Test</td>
          <td style="padding:6px">Apakah Job Size didominasi oleh jumlah L3? (r² dengan L3 count)</td>
          <td style="padding:6px">r² < 0.7</td></tr>
        <tr><td style="padding:6px;font-weight:600">Distribution Test</td>
          <td style="padding:6px">Apakah skor terdistribusi normal (tidak terlalu terkonsentrasi)?</td>
          <td style="padding:6px">CV > 0.15</td></tr>
      </tbody>
    </table>
  `);

  // === BAB 4B: PEDOMAN PENILAIAN SCORING MATRIX ===
  content.innerHTML += buildChapter('bab4b', '4B', 'Pedoman Penilaian Scoring Matrix', `
    <div style="background:rgba(249,115,22,0.06);border:1px solid rgba(249,115,22,0.15);border-radius:10px;padding:14px;margin-bottom:16px">
      <div style="font-weight:700;color:#F97316;font-size:0.8rem;margin-bottom:6px">⚠️ Kode Etik Sidang Kalibrasi</div>
      <div style="font-size:0.72rem;color:var(--text-secondary);line-height:1.6">
        <strong>1. Hukum Pembuktian Terbalik:</strong> Klaim skor tinggi (Level 4–5) otomatis gugur jika tidak disertai bukti dokumen resmi (SOP, RACI, Risk Register, Klausul UU).<br>
        <strong>2. Larangan Horse-Trading:</strong> Evaluator dilarang melakukan kompromi politis (tukar guling nilai antar divisi).<br>
        <strong>3. Anti-Anomali:</strong> Penilaian berdasarkan kondisi operasional normal, BUKAN worst-case scenario langka.
      </div>
    </div>

    <div style="background:rgba(99,102,241,0.06);border:1px solid rgba(99,102,241,0.15);border-radius:10px;padding:14px;margin-bottom:16px">
      <div style="font-weight:700;color:#818CF8;font-size:0.8rem;margin-bottom:6px">📋 Prasyarat Dokumen Pelaksanaan</div>
      <div style="font-size:0.72rem;color:var(--text-secondary);line-height:1.6">
        Sebelum scoring dapat dimulai, unit kerja wajib menyetorkan:<br>
        • Daftar Proses Bisnis L3 yang sudah disahkan<br>
        • Matriks RACI / SIPOC yang menunjukkan interdependensi lintas unit<br>
        • Dokumen SOP/IK yang paling mutakhir<br>
        • Risk Register yang terkalibrasi dengan Matriks Risiko Korporat<br>
        • Peta KPI Cascading untuk memvalidasi dampak strategis
      </div>
    </div>

    ${buildScoringRubric('stage1', 'STAGE 1 — CAPITAL FORMATION (Know-How)', '#818CF8', 'rgba(99,102,241,0.05)', [
    {
      code: '1. Domain Count (Dom.)',
      scale: 'Skala 1–20',
      essence: 'Mengukur "Lebar Keahlian" — berapa banyak disiplin ilmu/fungsi berbeda yang wajib dikuasai agar proses ini selesai end-to-end.',
      levels: [
        { range: '1–2', label: 'Single Discipline', desc: 'Proses self-contained, satu keahlian spesifik + administrasi umum.', example: 'Mempersiapkan Rencana Pekerjaan Rutin, Perekapan Data Kinerja Unit.' },
        { range: '3–5', label: 'Bounded Multi-Discipline', desc: 'Perpaduan 3–5 disiplin tata kelola yang masih berdekatan.', example: 'Identifikasi Risiko Departemen, Penyusunan RKA Unit.' },
        { range: '6–10', label: 'Interdisciplinary', desc: 'Memaksa sintesis antara strategi, compliance, dan analitik data.', example: 'Analisis SWOT/PESTLE, Evaluasi Kesiapan Audit.' },
        { range: '11–15', label: 'Cross-Enterprise', desc: 'Orkestrasi 11+ fungsi lintas direktorat sampai audit/hukum internasional.', example: 'Audit Lingkungan Hidup Terintegrasi, Negosiasi Kontrak PPA.' },
        { range: '16–20', label: 'Enterprise Architect', desc: 'Hanya untuk proses yang melibatkan seluruh fungsi enterprise.', example: 'Integrasi Post-Merger (PMI), Transformasi Digital End-to-End.' }
      ],
      antiBias: 'Dilarang memecah tugas administratif dasar menjadi banyak domain. Hitung domain riil, bukan daftar tugas.'
    },
    {
      code: '2. Regulatory Intensity (Reg.I)',
      scale: 'Skala 1–5',
      essence: 'Mengukur "Kekakuan Aturan" — seberapa ketat proses ini didikte oleh aturan di luar kendali pembuat proses.',
      levels: [
        { range: '1', label: 'Self-Governed', desc: 'Diatur sepenuhnya oleh SOP internal, bisa diubah sendiri.', example: 'Penyusunan Format Laporan Rapat.' },
        { range: '2', label: 'Lightly Regulated', desc: 'Ada kebijakan internal yang mengikat dari level Direksi/Dewan Komisaris.', example: 'Pelaksanaan Program CSR sesuai RJPP.' },
        { range: '3', label: 'Moderately Regulated', desc: 'Tunduk pada regulasi menteri atau aturan asosiasi industri.', example: 'Pengelolaan Limbah B3 sesuai PP.' },
        { range: '4', label: 'Heavily Regulated', desc: 'Diawasi ketat oleh lembaga negara (BPK, OJK, KLHK) dengan audit rutin.', example: 'Penyusunan Laporan Keuangan Audited.' },
        { range: '5', label: 'Critically Regulated', desc: 'Kegagalan berpotensi sanksi hukum pidana atau pencabutan izin operasi.', example: 'Kepatuhan terhadap UU Ketenagakerjaan/K3 Berat.' }
      ],
      antiBias: 'Bedakan antara aturan yang bisa diubah sendiri (SOP internal) vs aturan dari luar (UU, PP, Regulasi Sektoral).'
    },
    {
      code: '3. Specialization Level (Spec.)',
      scale: 'Skala 1–5',
      essence: 'Mengukur "Kedalaman Keahlian & Barrier to Entry" — jika pemegang proses resign, seberapa sulit mencari pengganti?',
      levels: [
        { range: '1', label: 'General Staff', desc: 'Bisa diisi oleh lulusan baru setelah pelatihan on-the-job 1–3 bulan.', example: 'Administrasi Surat Masuk/Keluar.' },
        { range: '2', label: 'Trained Professional', desc: 'Butuh pelatihan formal 6–12 bulan atau sertifikasi internal.', example: 'Operator SCADA/DCS, Analis Data Junior.' },
        { range: '3', label: 'Domain Expert', desc: 'Butuh pengalaman 3+ tahun + sertifikasi profesional yang diakui.', example: 'Internal Auditor Bersertifikasi, Spesialis Pajak.' },
        { range: '4', label: 'Master Practitioner', desc: 'Hanya 2–5 orang di perusahaan yang memenuhi kualifikasi ini.', example: 'Insinyur Turbine Expert, Lead Corporate Strategist.' },
        { range: '5', label: 'Irreplaceable Authority', desc: 'Monopolis pengetahuan di level nasional/industri. Replacement time > 2 tahun.', example: 'Chief Metallurgist untuk Bahan Khusus.' }
      ],
      antiBias: 'Evaluasi kebutuhan prosesnya, BUKAN gelar/senioritas orang yang menjabat saat ini.'
    }
  ])}

    ${buildScoringRubric('stage2', 'STAGE 2 — COGNITIVE TRANSFORMATION (Problem Solving)', '#5E97A5', 'rgba(96,165,250,0.05)', [
    {
      code: '4. Complexity Score (Cmplx)',
      scale: 'Skala 1–5',
      essence: 'Mengukur "Ambiguitas Analitis" — apakah proses bisa diselesaikan dengan rumus pasti (algoritmik) atau butuh pemikiran abstrak?',
      levels: [
        { range: '1', label: 'Routine/Algorithmic', desc: 'SOP sudah 100% mendikte langkah. Tidak ada diskresi analitis.', example: 'Rekap daftar hadir, input data absensi.' },
        { range: '2', label: 'Structured Problem', desc: 'Ada variabel terbatas yang perlu dipertimbangkan, tapi kerangka analisisnya jelas.', example: 'Analisis Varians Anggaran Bulanan.' },
        { range: '3', label: 'Adaptive Analysis', desc: 'Kerangka ada tapi harus disesuaikan case by case. Butuh judgment professional.', example: 'Evaluasi Kelayakan Vendor, Risk Assessment Tingkat Departemen.' },
        { range: '4', label: 'Heuristic/Multi-variable', desc: 'Tidak ada SOP yang cukup. Butuh sintesis dari berbagai sumber + pengalaman.', example: 'Negosiasi Kontrak Multi-Tahun Bernilai Tinggi.' },
        { range: '5', label: 'Creative/Uncharted', desc: 'Belum ada preseden di perusahaan. Membutuhkan inovasi dan thought leadership.', example: 'Desain Model Bisnis Baru, Peta Jalan Net Zero Emission.' }
      ],
      antiBias: 'Volume kerja/kelelahan fisik BUKAN kompleksitas mental. Mengerjakan 100 invoice identik = Skor 1, bukan 5.'
    },
    {
      code: '5. Interdependency Count (Inter.)',
      scale: 'Skala 0–20',
      essence: 'Mengukur "Orkestrasi Lintas Fungsi" — berapa banyak departemen lain yang mutually dependent?',
      levels: [
        { range: '0', label: 'Standalone', desc: 'Proses sepenuhnya intra-departemen, tidak butuh input/output dari unit lain.', example: 'Perekapan Absensi Internal.' },
        { range: '1–3', label: 'Low Dependency', desc: 'Berinteraksi rutin dengan 1–3 unit, tapi bersifat satu arah atau eskalasi.', example: 'Permintaan Anggaran ke Keuangan.' },
        { range: '4–7', label: 'Moderate Dependency', desc: 'Membutuhkan koordinasi dua arah (mutual) dengan 4–7 unit.', example: 'Proses Pengadaan Barang (Teknik + Legal + Finance + Gudang).' },
        { range: '8–12', label: 'High Orchestration', desc: 'Menjadi hub koordinasi bagi 8–12 unit, sering kali cross-directorate.', example: 'Penyusunan RKAP, Integrasi Sistem Manajemen.' },
        { range: '13–20', label: 'Enterprise Hub', desc: 'Proses ini adalah nexus (simpul pusat) yang mengikat hampir seluruh organisasi.', example: 'Audit Korporat Terintegrasi, PMI Merger.' }
      ],
      antiBias: 'Sekadar menembuskan email/CC TIDAK dihitung sebagai interdependensi. Hanya hitung dependensi mutual (saling bergantung aktif).'
    }
  ])}

    ${buildScoringRubric('stage3', 'STAGE 3 — DELEGATED RISK EXPOSURE (Accountability)', '#5E97A5', 'rgba(94,151,165,0.05)', [
    {
      code: '6. Strategic Impact (Strat.)',
      scale: 'Skala 1–5',
      essence: 'Mengukur "Jarak ke Visi Korporat" — apakah proses ini Run the Business atau Change the Business?',
      levels: [
        { range: '1', label: 'Core Operational Support', desc: 'Proses pendukung harian yang esensial tapi tidak langsung menggerakkan KPI strategis.', example: 'Administrasi Surat, Pemeliharaan Kebersihan Kantor.' },
        { range: '2', label: 'Functional Efficiency', desc: 'Meningkatkan efisiensi operasional unit tertentu, berdampak pada KPI operasional.', example: 'Optimasi Jadwal Shift, Digitalisasi Arsip.' },
        { range: '3', label: 'Business Unit Impact', desc: 'Secara langsung mempengaruhi kinerja atau target unit bisnis.', example: 'Negosiasi Harga Jual Energi, Penyusunan RKA Unit.' },
        { range: '4', label: 'Corporate Strategic', desc: 'Tertulis eksplisit di RKAP/RJPP sebagai inisiatif strategis korporat.', example: 'Eksekusi Proyek Pembangkit Baru, Akuisisi Lahan Strategis.' },
        { range: '5', label: 'Transformational', desc: 'Mengubah arah fundamental perusahaan atau model bisnis secara radikal.', example: 'Merger & Akuisisi, Transisi Brown to Green Energy.' }
      ],
      antiBias: 'Tolak argumen efek domino. Jika proses ini gagal dan dampaknya baru terasa setelah 3 langkah kausal, maka skor strategisnya tidak akan 5.'
    },
    {
      code: '7. Risk Exposure (Risk)',
      scale: 'Skala 1–5',
      essence: 'Mengukur "Risiko Fisik & Operasional Murni" — jika proses gagal, seberapa parah kerusakan aset/downtime/ancaman K3?',
      levels: [
        { range: '1', label: 'Negligible Risk', desc: 'Kegagalan hanya berdampak pada keterlambatan administratif internal.', example: 'Kesalahan Format Laporan Internal.' },
        { range: '2', label: 'Minor Disruption', desc: 'Gangguan operasional terbatas di satu unit, bisa diperbaiki dalam hitungan jam.', example: 'Kerusakan Printer Kantor, Gangguan Jaringan LAN Lokal.' },
        { range: '3', label: 'Moderate Operational', desc: 'Downtime signifikan (jam–hari), mempengaruhi beberapa unit. Potensi P3K.', example: 'Kerusakan Conveyor, Kebocoran Pipa Non-Tekanan.' },
        { range: '4', label: 'Major Disruption', desc: 'Downtime panjang (hari–minggu), risiko cedera serius, atau kerugian aset besar.', example: 'Kegagalan Boiler/Turbine, Kecelakaan Kerja Berat.' },
        { range: '5', label: 'Catastrophic/Systemic', desc: 'Risiko fatal (kematian), kerusakan aset masif, atau blackout area luas.', example: 'Ledakan Fasilitas, Blackout Grid Regional.' }
      ],
      antiBias: 'Risiko reputasi, regulasi, dan ESG BUKAN bagian dari indikator ini. Ini murni risiko fisik dan operasional.'
    },
    {
      code: '8. Financial Sensitivity (Fin.S)',
      scale: 'Skala 0.0–1.0',
      essence: 'Mengukur "Otoritas Uang" — seberapa besar kewenangan persetujuan Opex/Capex atau dampak kerugian P&L langsung?',
      levels: [
        { range: '0.0–0.2', label: 'No Direct Authority', desc: 'Tidak ada kewenangan keuangan. Proses administratif murni.', example: 'Penyusunan Notulen Rapat.' },
        { range: '0.3–0.4', label: 'Operational Budget', desc: 'Mengelola anggaran operasional terbatas (< 1% revenue).', example: 'Pengadaan ATK, Pemeliharaan Ringan.' },
        { range: '0.5–0.6', label: 'Departmental Budget', desc: 'Mengelola anggaran departemen signifikan (1–5% revenue).', example: 'Pengadaan Spare Part Utama.' },
        { range: '0.7–0.8', label: 'Strategic Investment', desc: 'Terlibat dalam keputusan investasi besar (5–15% revenue).', example: 'Keputusan Capex Proyek Baru, Kontrak Jangka Panjang.' },
        { range: '0.9–1.0', label: 'Enterprise Financial', desc: 'Menentukan alokasi keuangan level korporat (>15% revenue).', example: 'Keputusan M&A, Penerbitan Obligasi, Dividen Policy.' }
      ],
      antiBias: 'Menjaga aset mahal BUKAN sama dengan mengambil keputusan finansial. Operator mesin Rp 500M ≠ Skor 0.9.'
    }
  ])}

    ${buildScoringRubric('sysexp', 'SYSTEMIC EXPOSURE SCALE (4 Dimensi Kalibrator)', '#F97316', 'rgba(249,115,22,0.05)', [
    {
      code: '9. Freedom to Act (FtA)',
      scale: 'Skala 1–5',
      essence: 'Mengukur "Otonomi Nyata" — seberapa sering pemegang proses bisa eksekusi keputusan tanpa izin dari atas?',
      levels: [
        { range: '1', label: 'Fully Supervised', desc: 'Setiap langkah butuh persetujuan atasan langsung. Nol diskresi.', example: 'Staf Kasir yang setiap transaksi di-approve supervisor.' },
        { range: '2', label: 'Proceduralised', desc: 'Bisa eksekusi selama mengikuti SOP persis. Deviasi apapun butuh approval.', example: 'Operator DCS yang mengikuti manual operasi.' },
        { range: '3', label: 'Guided Autonomy', desc: 'Bebas dalam koridor kebijakan. Boleh improvisasi tapi ada batas atas.', example: 'Supervisor yang bisa menyetujui lembur sampai batas tertentu.' },
        { range: '4', label: 'Strategic Discretion', desc: 'Membuat keputusan lintas fungsi yang mengikat tanpa eskalasi ke Direksi.', example: 'Manajer Departemen, Kepala Unit yang punya DOA sendiri.' },
        { range: '5', label: 'Full Mandate', desc: 'Pemegang otoritas final yang langsung bertanggung jawab ke Dewan/RUPS.', example: 'Direksi, Kepala Satuan Audit Internal.' }
      ],
      antiBias: 'Uji Pembatalan: jika keputusan seseorang sering direvisi/override oleh atasan, maka skor otonomi rendah, bukan tinggi.'
    },
    {
      code: '10. Regulatory Exposure (Reg.E)',
      scale: 'Skala 1–5',
      essence: 'Mengukur "Risiko Hukum Eksternal" — jika gagal, UU mana yang dilanggar dan apa sanksinya?',
      levels: [
        { range: '1', label: 'Internal Only', desc: 'Tidak ada exposure regulasi eksternal. Risiko hanya internal (teguran/SP).', example: 'Kesalahan format laporan internal.' },
        { range: '2', label: 'Minor Compliance', desc: 'Pelanggaran berdampak surat teguran dari instansi, denda administratif kecil.', example: 'Keterlambatan pelaporan SPT Masa.' },
        { range: '3', label: 'Moderate Regulatory', desc: 'Diawasi oleh lembaga sektoral, potensi denda signifikan atau suspensi lisensi parsial.', example: 'Pelanggaran AMDAL, Keterlambatan laporan ke BPK.' },
        { range: '4', label: 'High Regulatory', desc: 'Potensi sanksi berat: denda masif, pencabutan izin parsial, atau investigasi formal.', example: 'Pelanggaran K3 berat, Pelanggaran regulasi OJK/BI.' },
        { range: '5', label: 'Existential Regulatory', desc: 'Potensi sanksi pidana direksi, pencabutan izin operasi total, atau likuidasi paksa.', example: 'Fraud laporan keuangan, Pelanggaran UU Cipta Kerja fatal.' }
      ],
      antiBias: 'Bedakan antara risiko regulasi (Reg.E) dan intensitas regulasi (Reg.I). Reg.I = seberapa ketat aturannya, Reg.E = seberapa parah konsekuensi pelanggarannya.'
    },
    {
      code: '11. Reputational Risk (Rep.R)',
      scale: 'Skala 1–5',
      essence: 'Mengukur "Radius Opini Publik" — seberapa jauh gema kegagalan terdengar?',
      levels: [
        { range: '1', label: 'Internal Only', desc: 'Kegagalan hanya diketahui oleh tim/departemen internal.', example: 'Kesalahan format presentasi internal.' },
        { range: '2', label: 'Intra-Company', desc: 'Diketahui seluruh karyawan, menjadi bahan pembicaraan di internal.', example: 'Sistem penggajian error sebulan.' },
        { range: '3', label: 'B2B / Stakeholder', desc: 'Diketahui klien, vendor, atau mitra bisnis. Mempengaruhi hubungan komersial.', example: 'Kegagalan pemenuhan kontrak penjualan energi.' },
        { range: '4', label: 'Local Public', desc: 'Diketahui masyarakat sekitar/Ring 1, didemo warga, atau masuk media lokal.', example: 'Polusi udara/air yang mengganggu permukiman, kecelakaan K3 publik.' },
        { range: '5', label: 'National/Global Public', desc: 'Masuk media nasional/internasional, viral di publik, atau krisis PR level Menteri.', example: 'Blackout listrik nasional, investigasi fatalitas ganda.' }
      ],
      antiBias: 'Uji "Siapa yang Marah?": Rekan kerja → 1–2, Klien Eksternal → 3, Warga Ring 1 → 4, Netizen se-Indonesia/Menteri → 5.'
    },
    {
      code: '12. ESG Impact (ESG)',
      scale: 'Skala 1–5',
      essence: 'Mengukur "Nilai Keberlanjutan" — apakah proses ini menurunkan jejak emisi, memberdayakan masyarakat, atau menegakkan tata kelola makro?',
      levels: [
        { range: '1', label: 'Negligible', desc: 'Tidak bersinggungan dengan isu ESG. Jejak karbon sebatas penggunaan listrik komputer.', example: 'Penyusunan Format Laporan Rapat, Pembaruan Data Cuti.' },
        { range: '2', label: 'Office Sustainability', desc: 'Kontribusi kecil: pengurangan kertas, penghematan listrik, kesejahteraan dasar karyawan.', example: 'Digitalisasi Arsip (Paperless), MCU Karyawan.' },
        { range: '3', label: 'Operational ESG', desc: 'Bersinggungan dengan emisi/limbah industri, kelola vendor K3/HAM, atau komunitas Ring 1.', example: 'Pemantauan Kualitas Effluent, Due Diligence Vendor K3.' },
        { range: '4', label: 'Core Business Sustainability', desc: 'Driver pencapaian target ESG strategis: Scope 1/2 reduction, CSV, SMAP/ISO 37001.', example: 'Modifikasi Peralatan untuk Efisiensi Energi, Program Desa Binaan.' },
        { range: '5', label: 'Systemic Pivot', desc: 'Menentukan survival perusahaan di era transisi energi. Mengubah model bisnis secara radikal.', example: 'Peta Jalan Net Zero Emission, Early Retirement PLTU, Carbon Trading.' }
      ],
      antiBias: 'Compliance ≠ Value Creation. Jika hanya mematuhi batas aturan, ESG mentok Skor 3. Skor 4–5 hanya untuk Beyond Compliance.'
    }
  ])}
  `);

  // === BAB 5: MODULE 3 ===
  content.innerHTML += buildChapter('bab5', '5', 'Modul 3 — Workload Analysis', `
    <h4 style="color:var(--text-heading);margin-bottom:8px">5.1 Dual-Level Measurement</h4>
    <p>Workload diukur dalam dua level:</p>

    <div style="background:rgba(249,115,22,0.05);border-left:3px solid #F97316;padding:12px;border-radius:0 8px 8px 0;margin:8px 0">
      <div style="font-weight:700;color:#F97316;font-size:0.78rem">Level 1 — Load Index (Relatif)</div>
      <div style="font-family:monospace;font-size:0.72rem;margin:6px 0">Load Index = Σ (Structural Weight × Volume Category)</div>
      <div style="font-size:0.7rem;color:var(--text-muted)">
        <strong>Structural Weight (1–5)</strong>: Kompleksitas struktural proses<br>
        <strong>Volume Category (1–5)</strong>: Frekuensi/volume pelaksanaan proses<br>
        Menghasilkan indeks relatif untuk perbandingan antar subdit.
      </div>
    </div>

    <div style="background:rgba(96,165,250,0.05);border-left:3px solid #5E97A5;padding:12px;border-radius:0 8px 8px 0;margin:8px 0">
      <div style="font-weight:700;color:#5E97A5;font-size:0.78rem">Level 2 — Load Hours (Absolut)</div>
      <div style="font-family:monospace;font-size:0.72rem;margin:6px 0">Load Hours = Σ (Standard Time × Volume per Month)</div>
      <div style="font-size:0.7rem;color:var(--text-muted)">
        <strong>Standard Time (jam)</strong>: Waktu standar per satu kali eksekusi proses<br>
        <strong>Volume/Month</strong>: Frekuensi eksekusi per bulan<br>
        Menghasilkan estimasi jam kerja per bulan per subdit.
      </div>
    </div>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">5.2 Gini Coefficient</h4>
    <p>Mengukur ketimpangan distribusi beban kerja menggunakan koefisien Gini (0–1):</p>
    <table style="width:100%;font-size:0.72rem;margin:10px 0">
      <thead><tr style="border-bottom:1px solid var(--border-subtle)">
        <th style="padding:6px">Gini</th><th style="padding:6px">Label</th><th style="padding:6px">Interpretasi</th>
      </tr></thead>
      <tbody>
        <tr><td style="padding:6px">&lt; 0.2</td><td style="padding:6px;color:#22C55E">Equitable</td><td style="padding:6px">Distribusi sangat merata</td></tr>
        <tr><td style="padding:6px">0.2–0.35</td><td style="padding:6px;color:#22C55E">Moderate</td><td style="padding:6px">Cukup merata, normal</td></tr>
        <tr><td style="padding:6px">0.35–0.5</td><td style="padding:6px;color:#F59E0B">Imbalanced</td><td style="padding:6px">Ada ketimpangan signifikan</td></tr>
        <tr><td style="padding:6px">&gt; 0.5</td><td style="padding:6px;color:#DC2626">Severe</td><td style="padding:6px">Ketimpangan parah, perlu reorganisasi</td></tr>
      </tbody>
    </table>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">5.3 Deteksi Overload/Underload</h4>
    <p>Sistem otomatis mendeteksi subdit dengan beban berlebih atau terlalu rendah:</p>
    <ul>
      <li><strong style="color:#DC2626">Overloaded</strong>: Load Index &gt; 150% dari rata-rata</li>
      <li><strong style="color:#3AB7BF">Underloaded</strong>: Load Index &lt; 50% dari rata-rata</li>
    </ul>
  `);

  // === BAB 6: MODULE 4 ===
  content.innerHTML += buildChapter('bab6', '6', 'Modul 4 — Org Simulator', `
    <h4 style="color:var(--text-heading);margin-bottom:8px">6.1 Tujuan Simulasi</h4>
    <p>Org Simulator memungkinkan pengguna untuk mensimulasikan skenario reorganisasi <strong>sebelum implementasi nyata</strong>. Fitur ini menjawab pertanyaan "What If":</p>
    <ul>
      <li>Apa yang terjadi jika kita memindahkan proses X dari Subdit A ke Subdit B?</li>
      <li>Bagaimana dampaknya terhadap beban kerja dan Job Size?</li>
      <li>Apakah ketimpangan Gini membaik atau memburuk?</li>
    </ul>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">6.2 Cara Menggunakan</h4>
    <ol style="font-size:0.75rem">
      <li>Buka Modul 4 (Org Simulator)</li>
      <li>Pilih proses L3 yang ingin dipindahkan</li>
      <li>Pilih subdit tujuan baru</li>
      <li>Klik "Simulasi" untuk melihat dampaknya</li>
      <li>Bandingkan metrik Before vs After</li>
      <li>Jika hasilnya memuaskan, klik "Apply" untuk menerapkan perubahan</li>
    </ol>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">6.3 Metrik yang Dibandingkan</h4>
    <p>Simulator membandingkan kondisi sebelum dan sesudah untuk:</p>
    <ul>
      <li>Distribusi L3 per subdit</li>
      <li>Job Size Index (Hay Method)</li>
      <li>Load Index per subdit</li>
      <li>Gini Coefficient</li>
    </ul>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">6.4 Cara Membaca Tabel Before vs After</h4>
    <table style="width:100%;font-size:0.72rem">
      <thead><tr><th style="width:25%;text-align:left">Kolom</th><th style="text-align:left">Penjelasan</th></tr></thead>
      <tbody>
        <tr><td><strong>Subdit</strong></td><td>Nama unit kerja (subdivisi) dalam struktur organisasi</td></tr>
        <tr><td><strong>Status</strong></td><td><em>Existing</em> = sudah ada, <em>New</em> = baru dibuat, <em>Removed</em> = dihapus</td></tr>
        <tr><td><strong>L3 Before / After</strong></td><td>Jumlah proses Level 3 yang di-<em>accountable</em>-kan ke Subdit</td></tr>
        <tr><td><strong>Job Size Before / After</strong></td><td>Indeks ukuran jabatan menggunakan Hay Method</td></tr>
        <tr><td><strong>Δ% (Job Size)</strong></td><td>Persentase perubahan Job Size akibat simulasi</td></tr>
        <tr><td><strong>Load Before / After</strong></td><td>Load Index = beban kerja relatif (Σ Structural Weight × Volume Category)</td></tr>
        <tr><td><strong>Δ% (Load)</strong></td><td>Persentase perubahan beban kerja akibat simulasi</td></tr>
      </tbody>
    </table>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">6.5 Teori: Job Size Index — Hay Method</h4>
    <p>Job Size Index dihitung menggunakan adaptasi <strong>Hay Method</strong>, sistem evaluasi jabatan paling banyak digunakan di dunia. Tiga faktor utama:</p>
    <ul>
      <li><strong>🎓 Know-How</strong> — Akumulasi pengetahuan, keterampilan, dan pengalaman yang dibutuhkan.<br><em>Rumus: Σ(Domain × Regulatory Intensity × Specialization)</em></li>
      <li><strong>🧠 Problem Solving</strong> — Tuntutan kognitif untuk menavigasi kompleksitas proses.<br><em>Rumus: AVG(Complexity) × Total Interdependency</em></li>
      <li><strong>📊 Accountability</strong> — Risiko otoritas yang didelegasikan dan dampak keuangan.<br><em>Rumus: Σ(Strategic Impact × Risk × Financial Sensitivity)</em></li>
    </ul>
    <p style="background:rgba(148,163,184,0.06);border-radius:6px;padding:8px;font-size:0.7rem">
      <strong>Formula:</strong> JSI = (Know-How × W₁) + (Problem Solving × W₂) + (Accountability × W₃)<br>
      Default weights: W₁=0.4, W₂=0.3, W₃=0.3 (dapat dikonfigurasi di Module 2)
    </p>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">6.6 Teori: Load Index — Beban Kerja</h4>
    <p>Load Index mengukur beban kerja relatif berdasarkan dua level analisis:</p>
    <ul>
      <li><strong>Level 1 — Relatif:</strong> <code>Load Index = Σ(Structural Weight × Volume Category)</code> — mengukur bobot struktural dan intensitas volume proses (skala 1–5).</li>
      <li><strong>Level 2 — Absolut:</strong> <code>Load Hours = Σ(Standard Time × Volume/Month)</code> — mengukur jam kerja aktual yang dibutuhkan per bulan.</li>
    </ul>
    <p>Jika sebuah proses L3 dipindah ke Subdit lain, Load Index Subdit asal akan <em>berkurang</em> dan Subdit tujuan akan <em>bertambah</em> sebesar kontribusi load proses tersebut.</p>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">6.7 Interpretasi Delta (Δ%)</h4>
    <p>Kolom Δ% menunjukkan persentase perubahan metrik dari kondisi Before ke After:</p>
    <ul>
      <li><strong>0</strong> — Netral: tidak ada perubahan</li>
      <li><strong>▲ +X%</strong> — Naik: Job Size↑ = jabatan makin berat; Load↑ = beban kerja bertambah</li>
      <li><strong>▼ -X%</strong> — Turun: Job Size↓ = jabatan makin ringan; Load↓ = beban kerja berkurang</li>
    </ul>
    <p><em>⚠️ Catatan: Delta bukan selalu berarti "baik" atau "buruk". Mengurangi beban Subdit yang overloaded positif, tetapi menambah beban ke Subdit yang sudah overloaded negatif.</em></p>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">6.8 Threshold & Risk Flags</h4>
    <p>Sistem secara otomatis mendeteksi potensi risiko berdasarkan threshold berikut:</p>
    <table style="width:100%;font-size:0.72rem">
      <thead><tr><th style="text-align:left">Kondisi</th><th style="text-align:left">Threshold</th><th style="text-align:left">Level</th><th style="text-align:left">Makna</th></tr></thead>
      <tbody>
        <tr><td><strong>ACI > 25%</strong></td><td>ACI melebihi 25%</td><td>🔴 Kritis</td><td>Satu Subdit menguasai >25% proses — bottleneck akuntabilitas</td></tr>
        <tr><td><strong>Orphan ↑</strong></td><td>Orphan processes bertambah</td><td>🔴 Kritis</td><td>Ada proses L3 tanpa pemilik — risiko akuntabilitas vacuum</td></tr>
        <tr><td><strong>Gini ↑ > 0.05</strong></td><td>Gini naik lebih dari 0.05</td><td>⚡ Peringatan</td><td>Distribusi beban kerja makin tidak merata</td></tr>
        <tr><td><strong>Load Δ > 50%</strong></td><td>Load Index naik >50%</td><td>⚡ Peringatan</td><td>Subdit mengalami lonjakan beban — risiko burnout</td></tr>
      </tbody>
    </table>
    <p style="font-size:0.7rem"><strong>Referensi Gini:</strong> 0.000–0.200 = Sangat Merata | 0.200–0.350 = Cukup Merata | 0.350–0.500 = Agak Timpang | >0.500 = Sangat Timpang</p>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">6.9 Rekomendasi Tindakan</h4>
    <ul>
      <li><strong>Jika Δ Job Size terlalu tinggi:</strong> Split Subdit untuk distribusi proses kompleks; pindahkan proses scoring tinggi ke Subdit lain; pertimbangkan Subdit baru.</li>
      <li><strong>Jika Load Δ > 50%:</strong> Distribusikan proses volume tinggi ke Subdit underloaded; periksa akurasi Workload Data (Module 3); pertimbangkan otomasi.</li>
      <li><strong>Jika Gini meningkat:</strong> Pindahkan proses dari heavy-loaded ke light-loaded; gunakan Heatmap (Module 3); target Gini &lt; 0.30.</li>
      <li><strong>Jika ACI > 25%:</strong> Identifikasi Subdit konsentrasi tertinggi; split menjadi dua unit fokus; pastikan tidak ada single point of failure.</li>
    </ul>
  `);

  // === BAB 7: RISK SEVERITY INDEX ===
  content.innerHTML += buildChapter('bab7', '7', 'Risk Severity Index', `
    <h4 style="color:var(--text-heading);margin-bottom:8px">7.1 Konsep</h4>
    <p>Risk Severity Index menggabungkan dua dimensi untuk mengidentifikasi subdit yang paling kritis:</p>

    <div style="background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:8px;padding:14px;font-family:monospace;font-size:0.82rem;margin:12px 0;text-align:center;font-weight:700;color:var(--accent-teal)">
      Severity = Probability × Impact × 100
    </div>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">7.2 Komponen</h4>
    <table style="width:100%;font-size:0.72rem;margin:10px 0">
      <thead><tr style="border-bottom:1px solid var(--border-subtle)">
        <th style="text-align:left;padding:6px">Komponen</th>
        <th style="text-align:left;padding:6px">Sumber Data</th>
        <th style="text-align:left;padding:6px">Rumus</th>
      </tr></thead>
      <tbody>
        <tr><td style="padding:6px;font-weight:600">Probability</td>
          <td style="padding:6px">M3 — Workload Analysis</td>
          <td style="padding:6px;font-family:monospace;font-size:0.68rem">(Load Index / Max Load) × 100%</td></tr>
        <tr><td style="padding:6px;font-weight:600">Impact</td>
          <td style="padding:6px">M2 — Job Evaluation</td>
          <td style="padding:6px;font-family:monospace;font-size:0.68rem">(Job Size Index / Max Job Size) × 100%</td></tr>
        <tr><td style="padding:6px;font-weight:600">Severity</td>
          <td style="padding:6px">Kalkulasi Dashboard</td>
          <td style="padding:6px;font-family:monospace;font-size:0.68rem">P × I × 100</td></tr>
      </tbody>
    </table>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">7.3 Status Threshold</h4>
    <table style="width:100%;font-size:0.72rem;margin:10px 0">
      <thead><tr style="border-bottom:1px solid var(--border-subtle)">
        <th style="padding:6px">Severity</th><th style="padding:6px">Status</th><th style="padding:6px">Tindakan</th>
      </tr></thead>
      <tbody>
        <tr><td style="padding:6px">≥ 60</td><td style="padding:6px;color:#DC2626;font-weight:700">🔴 Critical</td><td style="padding:6px">Perlu intervensi segera — redistribusi proses atau penambahan kapasitas</td></tr>
        <tr><td style="padding:6px">40–59</td><td style="padding:6px;color:#F97316;font-weight:700">🟠 High</td><td style="padding:6px">Monitor ketat — evaluasi apakah beban bisa didelegasikan</td></tr>
        <tr><td style="padding:6px">20–39</td><td style="padding:6px;color:#F59E0B;font-weight:700">🟡 Medium</td><td style="padding:6px">Perlu perhatian — pantau tren perubahan</td></tr>
        <tr><td style="padding:6px">&lt; 20</td><td style="padding:6px;color:#22C55E;font-weight:700">🟢 Low</td><td style="padding:6px">Terkendali — lanjutkan monitoring rutin</td></tr>
      </tbody>
    </table>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">7.4 Interpretasi</h4>
    <ul>
      <li><strong>Probability tinggi + Impact tinggi</strong> → Subdit paling kritis, risiko sistemik tertinggi</li>
      <li><strong>Probability tinggi + Impact rendah</strong> → Sibuk tapi dampak terbatas, optimalkan efisiensi</li>
      <li><strong>Probability rendah + Impact tinggi</strong> → Strategis tapi tidak overload, perlu proteksi kualitas</li>
      <li><strong>Probability rendah + Impact rendah</strong> → Operasional stabil, monitoring rutin</li>
    </ul>
  `);

  // === BAB 8: PANDUAN EKSPOR ===
  content.innerHTML += buildChapter('bab8', '8', 'Panduan Ekspor Data', `
    <h4 style="color:var(--text-heading);margin-bottom:8px">8.1 Format Ekspor yang Tersedia</h4>
    <table style="width:100%;font-size:0.72rem;margin:10px 0">
      <thead><tr style="border-bottom:1px solid var(--border-subtle)">
        <th style="padding:6px">Tombol</th><th style="padding:6px">Format</th><th style="padding:6px">Isi</th>
      </tr></thead>
      <tbody>
        <tr><td style="padding:6px;font-weight:600">📄 PDF</td>
          <td style="padding:6px">PDF</td>
          <td style="padding:6px">Laporan ringkasan eksekutif: governance, job evaluation, workload, chart</td></tr>
        <tr><td style="padding:6px;font-weight:600;color:#4ade80">📋 Ownership</td>
          <td style="padding:6px">XLSX</td>
          <td style="padding:6px">Process Ownership Matrix: L3 ID, L1→L2→L3 hierarchy, RACI roles, Direktorat, Status</td></tr>
        <tr><td style="padding:6px;font-weight:600;color:#A5B4FC">📝 Scoring</td>
          <td style="padding:6px">XLSX</td>
          <td style="padding:6px">Scoring Matrix per Subdit: summary sheet + 1 sheet per subdit dengan 12 dimensi skor</td></tr>
        <tr><td style="padding:6px;font-weight:600">📤 Export JSON</td>
          <td style="padding:6px">JSON</td>
          <td style="padding:6px">Seluruh data mentah (proses, scoring, ownership, workload, weights) — untuk backup/restore</td></tr>
        <tr><td style="padding:6px;font-weight:600">📥 Import JSON</td>
          <td style="padding:6px">JSON</td>
          <td style="padding:6px">Memuat kembali data dari file JSON yang diekspor sebelumnya</td></tr>
      </tbody>
    </table>

    <h4 style="color:var(--text-heading);margin-top:16px;margin-bottom:8px">8.2 PDF Uraian Jabatan</h4>
    <p>Di Modul 2 (tab Ranking), setiap subdit memiliki tombol "📄 PDF" untuk mengunduh Uraian Jabatan lengkap berisi:</p>
    <ul>
      <li>Identitas Jabatan (nama, subdit, direktorat, atasan langsung)</li>
      <li>Daftar L3 Process dengan kode dan peran (A/R/C/I)</li>
      <li>Ruang Lingkup Akuntabilitas dan batas otoritas</li>
      <li>Eksposur Dampak (finansial, risiko, ESG)</li>
      <li>Indikator Kompleksitas (domain, interdependensi, regulasi)</li>
      <li>Driver Beban Kerja (volume, SLA)</li>
    </ul>
  `);

  // === BAB 9: GLOSSARIUM ===
  content.innerHTML += buildChapter('bab9', '9', 'Glossarium & Rumus', `
    <table style="width:100%;font-size:0.72rem">
      <thead><tr style="border-bottom:1px solid var(--border-subtle)">
        <th style="text-align:left;padding:6px">Istilah</th>
        <th style="text-align:left;padding:6px">Definisi</th>
      </tr></thead>
      <tbody>
        <tr><td style="padding:6px;font-weight:600">APQC PCF</td><td style="padding:6px">American Productivity & Quality Center — Process Classification Framework. Standar internasional untuk taksonomi proses bisnis.</td></tr>
        <tr><td style="padding:6px;font-weight:600">L1 / L2 / L3</td><td style="padding:6px">Level hirarki proses: L1 = Category, L2 = Process Group, L3 = Activity (unit terkecil yang dikelola).</td></tr>
        <tr><td style="padding:6px;font-weight:600">RACI</td><td style="padding:6px">Responsible, Accountable, Consulted, Informed — matriks penugasan tanggung jawab proses.</td></tr>
        <tr><td style="padding:6px;font-weight:600">ACI</td><td style="padding:6px">Accountability Concentration Index — persentase proses L3 yang terkonsentrasi di satu subdit.</td></tr>
        <tr><td style="padding:6px;font-weight:600">Hay Method</td><td style="padding:6px">Metode evaluasi jabatan dari Hay Group yang menilai Know-How, Problem Solving, dan Accountability.</td></tr>
        <tr><td style="padding:6px;font-weight:600">Job Size Index</td><td style="padding:6px">Skor akhir evaluasi jabatan: KH<sup>α</sup> × PS<sub>eff</sub><sup>β</sup> × AC<sup>γ</sup></td></tr>
        <tr><td style="padding:6px;font-weight:600">Know-How (KH)</td><td style="padding:6px">Modal pengetahuan: AVG(Domain Count + Reg. Intensity + Specialization) per L3</td></tr>
        <tr><td style="padding:6px;font-weight:600">Problem Solving (PS)</td><td style="padding:6px">Transformasi kognitif: AVG(Complexity) × AVG(Interdependency) × √n</td></tr>
        <tr><td style="padding:6px;font-weight:600">Accountability (AC)</td><td style="padding:6px">Eksposur risiko: AVG(FtA × Strategic × Risk × SysExp) × log₂(n+1)</td></tr>
        <tr><td style="padding:6px;font-weight:600">Systemic Exposure</td><td style="padding:6px">4 dimensi tambahan: Freedom to Act, Reg. Exposure, Rep. Risk, ESG Impact</td></tr>
        <tr><td style="padding:6px;font-weight:600">Load Index</td><td style="padding:6px">Indeks beban kerja relatif: Σ(Structural Weight × Volume Category) per subdit</td></tr>
        <tr><td style="padding:6px;font-weight:600">Load Hours</td><td style="padding:6px">Estimasi jam kerja absolut: Σ(Standard Time × Volume/Month) per subdit</td></tr>
        <tr><td style="padding:6px;font-weight:600">Gini Coefficient</td><td style="padding:6px">Ukuran ketimpangan distribusi (0 = sempurna merata, 1 = timpang total)</td></tr>
        <tr><td style="padding:6px;font-weight:600">Severity</td><td style="padding:6px">Risk Severity Index: Probability × Impact × 100</td></tr>
        <tr><td style="padding:6px;font-weight:600">Probability</td><td style="padding:6px">(Load Index / Max Load) × 100% — seberapa besar tekanan kerja</td></tr>
        <tr><td style="padding:6px;font-weight:600">Impact</td><td style="padding:6px">(Job Size / Max Job Size) × 100% — seberapa besar dampak jika gagal</td></tr>
        <tr><td style="padding:6px;font-weight:600">CV (Coefficient of Variation)</td><td style="padding:6px">Rasio standar deviasi terhadap rata-rata — mengukur sebaran data</td></tr>
        <tr><td style="padding:6px;font-weight:600">r² (Coefficient of Determination)</td><td style="padding:6px">Korelasi kuadrat — seberapa besar variabel X menjelaskan variabel Y</td></tr>
      </tbody>
    </table>
  `);

  // Footer
  content.innerHTML += `
    <div style="text-align:center;padding:24px 0;margin-top:24px;border-top:1px solid var(--border-subtle)">
      <div style="font-size:0.75rem;color:var(--text-muted)">📖 Manual Book — Organizational Engineering Engine v2.0</div>
      <div style="font-size:0.65rem;color:var(--text-muted);margin-top:4px">PT Mitra Karya Prima | Dokumen dibuat otomatis oleh sistem</div>
    </div>
  `;

  container.appendChild(content);
}

// Helper to build chapter cards
function buildChapter(id, num, title, contentHTML) {
  return `
    <div class="card" id="${id}" style="margin-bottom:20px">
      <div class="card-header" style="border-bottom:1px solid var(--border-subtle);padding-bottom:10px;margin-bottom:12px">
        <div class="card-title" style="font-size:1rem">
          <span style="background:var(--accent-teal);color:white;padding:2px 10px;border-radius:6px;font-size:0.75rem;margin-right:8px">Bab ${num}</span>
          ${title}
        </div>
      </div>
      <div style="font-size:0.78rem;line-height:1.7;color:var(--text-secondary)">
        ${contentHTML}
      </div>
    </div>
  `;
}

// Build scoring rubric section for a stage
function buildScoringRubric(id, stageTitle, color, bgColor, dimensions) {
  let html = `
    <div id="${id}" style="margin:16px 0">
      <div style="background:${bgColor};border-left:4px solid ${color};padding:10px 14px;border-radius:0 10px 10px 0;margin-bottom:12px">
        <div style="font-weight:700;color:${color};font-size:0.82rem">${stageTitle}</div>
      </div>
  `;

  dimensions.forEach(dim => {
    html += `
      <details style="margin-bottom:10px;border:1px solid var(--border-subtle);border-radius:8px;overflow:hidden">
        <summary style="padding:10px 14px;cursor:pointer;background:var(--bg-surface);font-weight:600;font-size:0.75rem;color:var(--text-heading);display:flex;align-items:center;gap:8px">
          <span style="color:${color}">${dim.code}</span>
          <span style="color:var(--text-muted);font-weight:400;font-size:0.68rem;margin-left:auto">${dim.scale}</span>
        </summary>
        <div style="padding:12px 14px;font-size:0.72rem;line-height:1.6">
          <div style="color:var(--text-secondary);margin-bottom:10px;font-style:italic">${dim.essence}</div>
          <table style="width:100%;border-collapse:collapse;font-size:0.68rem">
            <thead>
              <tr style="border-bottom:1px solid var(--border-subtle)">
                <th style="padding:5px;text-align:left;width:60px">Skor</th>
                <th style="padding:5px;text-align:left;width:130px">Label</th>
                <th style="padding:5px;text-align:left">Kriteria</th>
                <th style="padding:5px;text-align:left;width:200px">Contoh L3</th>
              </tr>
            </thead>
            <tbody>
    `;

    dim.levels.forEach(lv => {
      html += `
              <tr style="border-bottom:1px solid var(--border-subtle)">
                <td style="padding:5px;font-family:monospace;font-weight:700;color:${color}">${lv.range}</td>
                <td style="padding:5px;font-weight:600">${lv.label}</td>
                <td style="padding:5px;color:var(--text-secondary)">${lv.desc}</td>
                <td style="padding:5px;color:var(--text-muted);font-size:0.65rem;font-style:italic">${lv.example}</td>
              </tr>
      `;
    });

    html += `
            </tbody>
          </table>
          <div style="margin-top:8px;background:rgba(220,38,38,0.06);border:1px solid rgba(220,38,38,0.12);border-radius:6px;padding:8px 10px;font-size:0.68rem">
            <strong style="color:#DC2626">⛔ Anti-Bias:</strong> <span style="color:var(--text-secondary)">${dim.antiBias}</span>
          </div>
        </div>
      </details>
    `;
  });

  html += `</div>`;
  return html;
}

// Export manual as PDF
async function exportManualPDF() {
  const { default: jsPDF } = await import('jspdf');
  const { default: html2canvas } = await import('html2canvas');

  const manualEl = document.getElementById('manual-content');
  if (!manualEl) return;

  // Show loading
  const btn = document.querySelector('.btn-primary');
  if (btn) {
    btn.textContent = '⏳ Generating PDF...';
    btn.disabled = true;
  }

  try {
    // Temporarily adjust for PDF rendering
    manualEl.style.width = '900px';
    manualEl.style.background = '#0f172a';
    manualEl.style.padding = '20px';

    const canvas = await html2canvas(manualEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#0f172a',
      logging: false
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageW = 210;
    const pageH = 297;
    const margin = 10;
    const contentW = pageW - margin * 2;
    const imgW = contentW;
    const imgH = (canvas.height * imgW) / canvas.width;

    let position = 0;
    let heightLeft = imgH;

    // Add first page
    pdf.addImage(imgData, 'PNG', margin, margin, imgW, imgH);
    heightLeft -= (pageH - margin * 2);

    // Add subsequent pages
    while (heightLeft > 0) {
      position -= (pageH - margin * 2);
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', margin, position + margin, imgW, imgH);
      heightLeft -= (pageH - margin * 2);
    }

    pdf.save(`OrgEngine_Manual_${new Date().toISOString().slice(0, 10)}.pdf`);

    // Restore styles
    manualEl.style.width = '';
    manualEl.style.background = '';
    manualEl.style.padding = '';
  } catch (e) {
    console.error('PDF generation error:', e);
    alert('Gagal menghasilkan PDF. Silakan coba lagi.');
  }

  if (btn) {
    btn.innerHTML = '📄 Unduh Manual (PDF)';
    btn.disabled = false;
  }
}
