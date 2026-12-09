# Implementation Roadmap: Personal TOEFL Practice Web Application

Dokumen ini menyusun rencana teknis (**Tahap 4**) dan peta pengerjaan bertahap (**Tahap 5–7**) berdasarkan [PRD.md](file:///C:/Users/ANDRA/Documents/Inggris/PRD.md) serta keputusan teknis yang telah disepakati. Roadmap dirancang modular agar proyek dapat dikerjakan, diuji, dan diverifikasi **per bagian** secara bertahap.

---

## 1. Ringkasan Keputusan Arsitektur Terkonfirmasi

| Komponen | Keputusan Final | Alasan Teknis |
| :--- | :--- | :--- |
| **Framework & Bahasa** | **Next.js (App Router) + TypeScript + Tailwind CSS** | Full-stack dalam satu project (`Node.js v25.9.0` & `npm` sudah tersedia di workspace); memisahkan UI klien dari API route server. |
| **AI Question Generator** | **Google Gemini API** (server-side via `.env.local`) + **Fallback Bank Lokal** | Menjaga `GEMINI_API_KEY` tetap rahasia di server; memanfaatkan *Structured JSON Output* + validator skema agar konsisten dan aman dari error/offline. |
| **Audio Listening (TTS)** | **Web Speech API (`window.speechSynthesis`)** — 100% Gratis | Tanpa biaya API eksternal maupun server TTS tambahan; mendukung kontrol kecepatan (`0.75x`–`1.25x`), antrean multi-turn speaker, dan aturan transkrip tersembunyi sebelum menjawab. |
| **Penyimpanan Progres** | **Local JSON Store (`storage/progress.json`) via Next.js API + Export/Import JSON** | Tahan terhadap *clear cache* browser, tidak memerlukan instalasi database atau kompilasi *native C++ addon* di Windows/Node v25, mudah diaudit, serta siap dipindahkan lewat Export/Import JSON. |
| **Penanganan Sumber** | **Normalisasi Penuh + Kurasi Listening Starter + Pelengkapan 4 Opsi Reading** | Mempertahankan `modul/` & `latihan/` tetap *read-only*, melengkapi opsi yang kurang di sumber dengan flag metadata transparan, memisahkan mode *Pemanasan* vs *Simulasi TOEFL*, dan membangun bank awal Listening Part A/B/C. |

---

## 2. Rancangan Struktur Direktori & Arsitektur Kode

> **Aturan Mutlak:** Folder `modul/` dan `latihan/` tetap **read-only** (tidak diubah, dipindah, atau dihapus). Seluruh kode aplikasi dan data hasil normalisasi hidup di folder aplikasi tersendiri.

```text
c:\Users\ANDRA\Documents\Inggris\
├── modul/                          # [READ-ONLY] Materi asli (8 MD + 1 TXT)
├── latihan/                        # [READ-ONLY] Sumber latihan asli (HTML, PDF, TXT, JPEG)
├── PRD.md                          # Spesifikasi produk & hasil inspeksi sumber
├── ROADMAP.md                      # Dokumen roadmap pengerjaan bertahap ini
├── .env.example                    # Template GEMINI_API_KEY & GEMINI_MODEL
├── .env.local                      # [GITIGNORED] API key lokal pengguna
├── package.json
├── tsconfig.json
├── next.config.ts
├── storage/                        # [GITIGNORED runtime data]
│   └── progress.json               # Riwayat sesi, akurasi per modul/topik, statistik kelemahan
└── src/
    ├── app/
    │   ├── layout.tsx              # Shell layout, navigasi global, tipografi nyaman belajar
    │   ├── page.tsx                # Halaman Dashboard (statistik, riwayat, materi lemah, quick start)
    │   ├── setup/
    │   │   └── page.tsx            # Halaman Pemilihan Latihan (kategori, modul, level, jumlah, sumber)
    │   ├── practice/
    │   │   └── page.tsx            # Halaman Pengerjaan Soal (Structure, Reading split-view, Listening player)
    │   ├── results/
    │   │   └── [sessionId]/page.tsx # Halaman Hasil Latihan, breakdown modul, & review pembahasan/transkrip
    │   ├── modules/
    │   │   └── page.tsx            # Halaman Ringkasan Materi & Cheat Sheet Modul 1–8 (Study Reference)
    │   └── api/
    │       ├── generate/route.ts   # POST: Generate soal via Gemini API + Zod validator + local fallback
    │       ├── session/route.ts    # POST: Susun paket soal (Lokal / Hybrid / AI) & validasi jawaban aman
    │       └── progress/route.ts   # GET/POST/DELETE: Baca, simpan, ekspor, & reset progress.json
    ├── data/
    │   ├── modules.ts              # Metadata terstruktur Modul 1–8 + catatan noun/verb + prompt context
    │   ├── bank/
    │   │   ├── structure-html.json # 60 soal kaya metadata dari HTML Set A & B (Modul 1–3)
    │   │   ├── structure-modul.json# Ekstraksi latihan Modul 1–7 (Level Pemanasan & Level Simulasi)
    │   │   ├── structure-udayana.json # 40 soal Section 1–2 dari toefl_answer_key (1).html
    │   │   ├── reading-bank.json   # 6 bacaan lengkap / 60 soal (Modul 8 Bioluminescence + 5 passage PDF)
    │   │   └── listening-bank.json # Starter bank Listening terkurasi (Part A, Part B, Part C)
    ├── lib/
    │   ├── types/
    │   │   └── toefl.ts            # Kontrak tipe data terpadu (Question, PassageBundle, ListeningItem, Session)
    │   ├── bank/
    │   │   └── selector.ts         # Filter berdasarkan kategori, multi-modul, level, & anti-duplikasi
    │   ├── generator/
    │   │   ├── gemini-client.ts    # Pemanggilan Google Gemini API dengan timeout & error handling
    │   │   ├── prompt-builder.ts   # Pembentuk prompt berbasis materi modul & gaya contoh latihan
    │   │   ├── validator.ts        # Skema Zod & cek konsistensi kunci/pembahasan/baris Reading
    │   │   └── hybrid-service.ts   # Orkestrator AI + automatic fallback ke Bank Lokal
    │   ├── tts/
    │   │   └── web-speech.ts       # Engine antrean Web Speech API (Speaker 1, Speaker 2, Narrator, speed)
    │   └── storage/
    │       └── progress-repo.ts    # Atomic read/write storage/progress.json + agregasi topik lemah
    └── components/
        ├── layout/                 # Navbar, Theme/ReadingModeToggle, StatusBadge
        ├── setup/                  # CategorySelector, ModuleMultiSelect, SessionConfigForm
        ├── practice/
        │   ├── QuestionCard.tsx    # Wrapper kartu soal dengan badge modul & tipe soal
        │   ├── OptionList.tsx      # Tombol A–D interaktif + shortcut keyboard
        │   ├── WrittenExpText.tsx  # Kalimat dengan segmen [A]–[D] bergaris bawah yang bisa diklik
        │   ├── ExplanationBox.tsx  # Pembahasan terstruktur (status, alasan pilihan, aturan, distraktor, koreksi)
        │   ├── ReadingPane.tsx     # Panel bacaan bernomor baris/paragraf untuk split-view
        │   ├── ListeningPlayer.tsx # Pemutar audio multi-speaker, speed control, & pengunci transkrip
        │   └── CheatSheetDrawer.tsx# Panel lipat ringkasan aturan dari modul terkait
        ├── dashboard/              # StatCards, ModuleAccuracyChart, WeakTopicsCard, RecentSessions
        └── results/                # ScoreBreakdown, ReviewList, ExportImportControls
```

---

## 3. Skema Data Terstandar (Core Contracts)

Agar soal dari bank lokal maupun hasil generate Gemini API dapat diproses oleh satu UI dan satu evaluator yang seragam, seluruh entitas memakai kontrak berikut:

```typescript
type ToeflCategory = 'listening' | 'structure' | 'reading';
type DifficultyLevel = 'dasar' | 'menengah' | 'simulasi';
type OptionKey = 'A' | 'B' | 'C' | 'D';

interface BaseQuestion {
  id: string;
  category: ToeflCategory;
  subType:
    | 'incomplete_sentence'
    | 'written_expression'
    | 'warmup_drill'
    | 'listening_part_a'
    | 'listening_part_b'
    | 'listening_part_c'
    | 'reading_comprehension';
  moduleId: number;          // 1..8 (atau 0 untuk catatan dasar)
  moduleName: string;        // Identitas modul asal selalu dipertahankan
  topicTag: string;          // Mis. "Subject-Verb Agreement", "Vocabulary in Context"
  difficulty: DifficultyLevel;
  source: 'local_curated' | 'local_udayana' | 'local_modul' | 'ai_generated';
  sourceFile?: string;
  optionsCompletedByApp?: boolean; // Penanda khusus untuk 4 soal PDF Reading minus opsi

  prompt: string;            // Kalimat soal / pertanyaan
  options: Record<OptionKey, string>;
  correct: OptionKey;

  explanation: {
    rule: string;            // Konsep / aturan bahasa Inggris (Bahasa Indonesia)
    correctReason: string;   // Mengapa opsi benar adalah yang tepat
    whyWrong: Partial<Record<OptionKey, string>>; // Penjelasan alasan salah tiap distraktor
    correction?: string;     // Kalimat utuh yang sudah benar (Structure & Written Expression)
  };
}
```

- **Reading Bundle:** `ReadingPassageBundle` mengelompokkan `passageId`, `title`, `paragraphs: string[]` (bernomor baris/kalimat), dan array `questions: BaseQuestion[]` agar bacaan dan soal selalu tampil & di-generate sebagai satu kesatuan atomik.
- **Listening Script Bundle:** `ListeningBundle` mengelompokkan `audioGroupId`, `part: 'A' | 'B' | 'C'`, `title`, `turns: { speaker: string; voiceRole: 'male_1' | 'female_1' | 'male_2' | 'narrator'; text: string }[]`, `keyEvidenceText?: string`, dan `questions: BaseQuestion[]`.

---

## 4. Peta Ketergantungan Antar Bagian

```mermaid
flowchart TD
    B0["Bagian 0: Setup Next.js & Struktur Dasar"] --> B1["Bagian 1: Ekstraksi & Normalisasi Modul 1-8"]
    B1 --> B2["Bagian 2: Kurasi & Normalisasi Bank Soal Lokal"]
    B2 --> B3["Bagian 3: Mesin Latihan Structure & Reading + Evaluasi Instan"]
    B2 --> B4["Bagian 4: Listening Audio Player (Web Speech API)"]
    B1 --> B5["Bagian 5: Gemini AI Generator + Validator + Fallback Lokal"]
    B3 --> B5
    B4 --> B5
    B3 --> B6["Bagian 6: Persistensi progress.json, Dashboard & Halaman Hasil"]
    B4 --> B6
    B5 --> B6
    B6 --> B7["Bagian 7: Penyempurnaan UI/UX & Mode Belajar Nyaman"]
    B7 --> B8["Bagian 8: Pengujian End-to-End & Dokumentasi Final"]
```

---

## 5. Rincian Pengerjaan Per Bagian (Executable Checklist)

Setiap bagian di bawah ini dirancang sebagai satu unit kerja mandiri yang menghasilkan output terverifikasi sebelum lanjut ke bagian berikutnya.

---

### Bagian 0 — Inisialisasi Proyek & Konfigurasi Environment
**Tujuan:** Menyiapkan fondasi aplikasi Next.js + TypeScript + Tailwind CSS tanpa mengganggu isi folder `modul/` dan `latihan/`.
- **Prasyarat:** Node.js `v25.9.0` & `npm` siap.
- **Tugas:**
  1. Inisialisasi proyek Next.js (App Router, TypeScript, Tailwind CSS, `src/` directory) di workspace `c:\Users\ANDRA\Documents\Inggris` (gunakan instalasi aman yang tidak menimpa/mengubah `modul/`, `latihan/`, `PRD.md`, dan `ROADMAP.md`).
  2. Pasang dependensi inti yang ringan: `zod` (validasi skema AI & bank soal), `lucide-react` (ikon UI bersih), `@google/genai` (SDK resmi Google Gemini API).
  3. Buat `.env.example` berisi `GEMINI_API_KEY=` dan `GEMINI_MODEL=gemini-4-hydrogen` (atau model terkonfigurasi), serta pastikan `.gitignore` mengecualikan `.env.local`, `storage/progress.json`, `.next/`, dan `node_modules/`.
  4. Buat kerangka `src/lib/types/toefl.ts` dan `src/app/layout.tsx` dengan navigasi dasar (*Dashboard*, *Mulai Latihan*, *Materi Modul*).
- **Kriteria Selesai (DoD):**
  - `npm run dev` dan `npm run build` sukses tanpa error TypeScript.
  - Seluruh file di `modul/` dan `latihan/` terverifikasi utuh.

---

### Bagian 1 — Ekstraksi & Normalisasi Pengetahuan Modul (`modul/`)
**Tujuan:** Mengubah materi 8 modul Markdown + catatan `.txt` menjadi metadata terstruktur untuk pemilih modul, *Cheat Sheet*, dan bahan *grounding* AI Generator.
- **Prasyarat:** Bagian 0 selesai.
- **Tugas:**
  1. Buat skrip atau modul kurasi untuk memetakan `modul/modul_dasar_materi_1..8.md` dan `modul/1. noun...txt` ke `src/data/modules.ts`.
  2. Setiap entri modul menyimpan: `moduleId (1..8)`, `slug`, `title`, `supportedCategories`, `summary`, `cheatSheetSections` (aturan cepat, rumus seperti *Cek Tetangga*, *Connector = Verb - 1*, *5 Aturan Listening Part A*), dan `aiPromptContext` (ringkasan padat konsep yang boleh diuji).
  3. Buat halaman `/modules` agar pengguna dapat membaca ringkasan aturan per modul secara cepat.
- **Kriteria Selesai (DoD):**
  - Semua 8 modul terdaftar lengkap beserta keterkaitannya ke kategori *Listening*, *Structure*, dan *Reading*.
  - Halaman `/modules` menampilkan ringkasan & *cheat sheet* tiap modul dengan rapi.

---

### Bagian 2 — Kurasi & Normalisasi Bank Soal Lokal
**Tujuan:** Membangun bank soal lokal terstandar (`src/data/bank/`) yang valid, bebas duplikasi, dan siap menjadi sumber utama maupun fallback AI.
- **Prasyarat:** Bagian 1 selesai.
- **Tugas (dapat dipecah menjadi sub-tugas 2A, 2B, 2C):**
  1. **2A — Bank Structure & Written Expression:**
     - Konversi 60 soal dari `latihan_interaktif_toefl_gabungan_30_soal.html` dan `latihan_interaktif_toefl_modul_1_3-v2.html` ke `structure-html.json` (pertahankan `whyWrong`, `rule`, `correction`).
     - Ekstrak soal Level 3 (Simulasi TOEFL A/B/C/D) dari Modul 1–7 (`70` soal) ke `structure-modul.json` dengan melengkapi analisis distraktor `whyWrong` per opsi A–D agar setara kualitasnya dengan HTML Set A & B.
     - Normalkan soal Level 1–2 dari Modul 1–7 (`110` soal) sebagai level `dasar` (format *Pemanasan* 2–4 opsi atau konversi bersih ke 4 opsi A–D yang konsisten).
     - Ekstrak 40 soal Udayana (Q1–15 *Incomplete Sentences* & Q16–40 *Written Expression*) dari `toefl_answer_key (1).html` ke `structure-udayana.json` serta lengkapi penanda `[A]–[D]` pada nomor yang belum lengkap di naskah (seperti Q19, Q31, Q32) agar UI klik segmen bekerja konsisten.
  2. **2B — Bank Reading Comprehension:**
     - Ekstrak bacaan *Bioluminescence* (10 soal) dari Modul 8 + 5 bacaan lengkap (50 soal) dari `TOEFL_ITP_Reading_50_Soal_dan_Kunci_Jawaban.pdf` ke `reading-bank.json`.
     - Lengkapi 3 pilihan pengecoh wajar untuk **soal nomor 10, 15, 26, dan 44** sesuai konteks bacaan dan kunci jawaban resmi pada PDF, dengan menyertakan flag `optionsCompletedByApp: true` dan `whyWrong` tiap opsi.
     - Format teks bacaan menjadi array paragraf/baris bernomor konsisten sehingga rujukan baris/kalimat di soal cocok 100%.
  3. **2C — Bank Listening Comprehension (Starter Bank Kurasi Baru):**
     - Susun `listening-bank.json` berisi paket starter terkurasi sesuai pola ETS & Modul 8:
       - **Part A (Short Conversations):** minimal **16 soal** (mencakup *second speaker focus*, *similar sounds*, *negatives & double negatives*, *agreement expressions*, *idiomatic expressions*).
       - **Part B (Longer Conversations):** **2 percakapan panjang** × 4 soal = **8 soal**.
       - **Part C (Talks & Lectures):** **2 kuliah singkat/pengumuman** × 4 soal = **8 soal**.
     - Setiap item dilengkapi `turns[]` multi-speaker, opsi A–D, kunci jawaban, transkrip penanda bukti, dan pembahasan Bahasa Indonesia.
  4. **Skrip Validasi Bank Lokal:** Buat `scripts/validate-bank.ts` (atau test) untuk memastikan 100% soal memenuhi skema Zod (`options` A–D lengkap, `correct` valid, `explanation` tidak kosong).
- **Kriteria Selesai (DoD):**
  - Skrip validasi bank lokal lulus `100%` (0 error) untuk seluruh file JSON di `src/data/bank/`.

---

### Bagian 3 — Mesin Sesi Latihan Inti, Seleksi Modul & Evaluasi Instan (Structure & Reading)
**Tujuan:** Menghadirkan alur inti memilih latihan dan mengerjakan soal *Structure* serta *Reading* dengan evaluasi instan dan pembahasan lengkap.
- **Prasyarat:** Bagian 2 selesai.
- **Tugas:**
  1. **Halaman Pemilihan Latihan (`/setup`):**
     - Pilih kategori (*Listening*, *Structure & Written Expression*, *Reading*).
     - Pilih cakupan modul: 1 modul, multi-modul (checkbox), atau *Pilih Semua Modul*, dengan informasi jumlah soal lokal tersedia & badge topik.
     - Pilih tingkat kesulitan (`Dasar`, `Menengah`, `Simulasi TOEFL`, atau `Campuran`), jumlah soal/bacaan, dan sumber soal (`Bank Lokal` / `Generate AI` / `Otomatis`).
  2. **Logika Selektor Multi-Modul (`src/lib/bank/selector.ts`):**
     - Menggabungkan soal dari modul-modul yang dipilih secara proporsional tanpa mengulang soal dalam satu sesi dan tetap mempertahankan label `moduleId` + `moduleName` pada setiap kartu soal.
  3. **Halaman Pengerjaan Soal (`/practice`) — Structure & Reading:**
     - Komponen `WrittenExpText`: menampilkan segmen `[A]–[D]` bergaris bawah yang dapat diklik langsung.
     - Komponen `ReadingPane`: tampilan *split-view* (panel bacaan bernomor baris di kiri yang dapat di-scroll independen + panel pertanyaan di kanan; responsif bertumpuk di mobile).
     - Komponen `ExplanationBox`: aktif seketika saat pengguna memilih jawaban, menampilkan status Benar/Salah, sorotan kunci, alasan jawaban pilihan pengguna, aturan inti bahasa Inggris, alasan kesalahan opsi pengecoh lain, dan kalimat koreksi.
     - Komponen `CheatSheetDrawer`: tombol buka/tutup ringkasan materi modul yang sedang diujikan.
     - Navigasi soal (*Sebelumnya*, *Berikutnya*, daftar lompat nomor, *Selesaikan Sesi*).
- **Kriteria Selesai (DoD):**
  - Sesi latihan multi-modul untuk *Structure* dan *Reading* berjalan end-to-end dari `/setup` hingga evaluasi instan tiap soal dan ringkasan skor akhir sementara.

---

### Bagian 4 — Listening Comprehension Player & Integrasi Web Speech API (Gratis)
**Tujuan:** Mengaktifkan kategori *Listening Comprehension* dengan pemutar audio multi-speaker berbasis browser TTS gratis serta pengamanan aturan visibilitas transkrip.
- **Prasyarat:** Bagian 2C & Bagian 3 selesai.
- **Tugas:**
  1. Bangun `src/lib/tts/web-speech.ts`:
     - Memuat daftar `speechSynthesis.getVoices()` berbahasa Inggris (`en-US`, `en-GB`, dll.) secara asinkron dengan pembersihan listener yang aman.
     - Memetakan peran `female_1`, `male_1`, `male_2`, dan `narrator` ke voice berbeda bila tersedia di Windows/Chrome/Edge; jika browser hanya menyediakan 1 voice Inggris, bedakan karakter pembicara melalui penyesuaian `pitch` dan `rate` yang natural.
     - Mendukung pemutaran berurutan antar `turns[]` (jeda alami antar pembicara), pause/resume, stop saat pindah soal/unmount, dan pengatur kecepatan (`0.75x`, `0.9x`, `1.0x`, `1.15x`, `1.25x`).
  2. Bangun komponen `ListeningPlayer.tsx`:
     - Menampilkan indikator *Part A/B/C*, indikator pembicara yang sedang berbicara (mis. *"Woman sedang berbicara..."*) tanpa membocorkan teks dialog.
     - Tombol Play/Pause, Ulangi Audio (dengan penghitung pemutaran), dan pemilih kecepatan.
     - **Pengunci Transkrip:** Transkrip **tersembunyi secara default** sebelum pengguna menjawab; otomatis tersedia setelah jawaban diklik (atau jika pengguna mengaktifkan *Mode Review Terbuka* secara eksplisit), lengkap dengan sorotan kalimat bukti jawaban.
     - Tangani kasus browser/OS tanpa voice TTS dengan pesan informatif dan tombol fallback tampilkan naskah darurat.
  3. Untuk *Part B & Part C* (1 audio untuk 3–4 soal berurutan), tampilkan audio player di panel atas/kiri agar tetap menetap saat pengguna berpindah antar 4 soal terkait.
- **Kriteria Selesai (DoD):**
  - Soal Listening Part A, B, dan C dapat diputar audionya, kecepatan berubah real-time/per putaran, pergantian suara pembicara bekerja, dan transkrip tidak bocor sebelum menjawab.

---

### Bagian 5 — Generator Soal AI (Google Gemini API) + Validator + Fallback Lokal
**Tujuan:** Mengaktifkan fitur utama pembuatan soal baru yang tidak berulang, tetap setia pada materi modul, dan tahan terhadap kegagalan API.
- **Prasyarat:** Bagian 1, 2, 3, dan 4 selesai.
- **Tugas:**
  1. Implementasi `src/lib/generator/prompt-builder.ts`:
     - Menyuntikkan `aiPromptContext` dari modul-modul terpilih + contoh pola soal dari bank `latihan/` + daftar `recentPrompts/avoidTopics` agar tidak menghasilkan kalimat/konsep berulang.
     - Memaksa instruksi 8 aturan kualitas PRD (1 jawaban benar mutlak, tidak mengarang konsep di luar modul, pembahasan Bahasa Indonesia rinci untuk seluruh opsi A–D).
     - Prompt khusus per kategori:
       - *Structure:* seimbang antara *Incomplete Sentences* & *Written Expression* (wajib menyertakan penanda `[A]..[D]` yang valid dan `correction`).
       - *Reading:* menghasilkan 1 bacaan akademik TOEFL (~250–350 kata) beserta seluruh paket pertanyaannya dalam **1 respons atomik**.
       - *Listening:* menghasilkan naskah dialog/monolog `turns[]` + soal sesuai strategi Part A/B/C Modul 8.
  2. Implementasi `src/lib/generator/gemini-client.ts` & `validator.ts`:
     - Panggil Gemini API via `@google/genai` di server route `/api/generate` menggunakan `responseMimeType: "application/json"` dan skema JSON terstruktur.
     - Validasi output dengan Zod + pemeriksaan logika tambahan (mis. pada *Written Expression* keempat label `[A]–[D]` benar-benar muncul di kalimat; pada *Reading* semua soal merujuk ke teks yang baru dihasilkan; kunci jawaban ada di A–D; `whyWrong` minimal berisi alasan semua opsi pengecoh).
     - Batasi timeout (mis. 20–25 detik) dan maksimal 1x retry jika JSON invalid.
  3. Implementasi `src/lib/generator/hybrid-service.ts`:
     - Jika `GEMINI_API_KEY` kosong, API error (`401/429/500`), timeout, atau validasi gagal: **fallback otomatis** mengambil soal yang sesuai cakupan modul/kategori dari `src/data/bank/` serta mengembalikan `fallbackNotice` untuk ditampilkan rapi di UI.
  4. Tambahkan tombol **"Generate Kumpulan Soal Baru"** langsung di akhir sesi & di halaman `/setup`.
- **Kriteria Selesai (DoD):**
  - Dengan `GEMINI_API_KEY` valid: menghasilkan soal baru orisinal untuk *Structure*, *Reading* (passage+soal sinkron), dan *Listening* (naskah+soal siap TTS).
  - Tanpa `GEMINI_API_KEY` atau saat API disimulasikan gagal: aplikasi tetap berjalan mulus menggunakan Bank Soal Lokal dengan notifikasi yang jelas.

---

### Bagian 6 — Persistensi Progres (`progress.json`), Dashboard & Halaman Hasil
**Tujuan:** Menyimpan seluruh riwayat latihan dan analitik kelemahan belajar secara persisten di komputer lokal.
- **Prasyarat:** Bagian 3, 4, dan 5 selesai.
- **Tugas:**
  1. Bangun `src/lib/storage/progress-repo.ts` & API `/api/progress`:
     - Simpan data ke `storage/progress.json` dengan inisialisasi otomatis jika file belum ada dan penulisan atomik (*write temp + rename*).
     - Skema menyimpan `sessions[]` (tanggal, kategori, modul terpilih, kesulitan, sumber, skor, akurasi, daftar soal & jawaban pengguna untuk review) serta agregat `moduleStats` dan `topicWeaknesses`.
     - Sediakan endpoint/fungsi **Export JSON** dan **Import JSON** sebagai backup manual.
  2. Bangun Halaman **Hasil Latihan (`/results/[sessionId]`)**:
     - Ringkasan skor, jumlah benar & salah, persentase akurasi.
     - Breakdown performa per modul dan per `topicTag` dalam sesi tersebut.
     - Rekomendasi modul/materi yang perlu dipelajari ulang.
     - Daftar review lengkap per soal (termasuk tombol buka transkrip Listening & pembahasan), serta tombol **"Latih Ulang Soal Salah"** dan **"Generate Paket Baru"**.
  3. Bangun Halaman **Dashboard (`/`)**:
     - Ringkasan aktivitas belajar global (total soal dikerjakan, rata-rata akurasi, jumlah sesi).
     - Kartu akurasi per kategori TOEFL & per Modul 1–8.
     - Widget **"Fokus Perbaikan (Materi Sering Salah)"** dengan tombol pintas langsung berlatih modul tersebut.
     - Tabel/daftar riwayat sesi terbaru dengan tautan menuju halaman review `/results/[sessionId]`.
- **Kriteria Selesai (DoD):**
  - Sesi yang diselesaikan tersimpan di `storage/progress.json`, tetap muncul setelah reload/restart `npm run dev`, dan Export/Import JSON bekerja tanpa kehilangan data.

---

### Bagian 7 — Penyempurnaan UI/UX & Kenyamanan Belajar
**Tujuan:** Memastikan antarmuka nyaman dipakai belajar dalam durasi lama di desktop maupun perangkat mobile.
- **Prasyarat:** Bagian 6 selesai.
- **Tugas:**
  1. Poles tipografi, kontras warna yang ramah mata (opsi mode tampilan *Light / Soft Warm Reading*), ukuran font teks Reading yang bisa diatur (*Normal / Besar*).
  2. Tambahkan pintasan keyboard opsional (`A`/`B`/`C`/`D` atau `1–4` untuk memilih opsi, `Enter`/`ArrowRight` untuk soal berikutnya) dengan indikator kecil yang tidak mengganggu.
  3. Optimalkan layout responsif (mobile sticky controls untuk *ListeningPlayer* dan tab berganti cepat antara teks & soal untuk *Reading* di layar kecil).
- **Kriteria Selesai (DoD):**
  - Pengalaman belajar mulus di lebar desktop (`1280px+`) maupun mobile (`375px`), tanpa teks terpotong atau overflow horizontal.

---

### Bagian 8 — Pengujian Menyeluruh, Validasi Kualitas & Dokumentasi Final
**Tujuan:** Memverifikasi seluruh fungsionalitas aplikasi dan melengkapi dokumentasi penggunaan.
- **Prasyarat:** Bagian 0–7 selesai.
- **Tugas:**
  1. **Verifikasi Otomatis & Fungsional (Tahap 6):**
     - Jalankan validasi bank soal (`scripts/validate-bank.ts`), validasi TypeScript (`tsc --noEmit`), dan production build (`npm run build`).
     - Uji manual/E2E pada browser:
       - Latihan *Structure* (single modul, multi-modul, all modul; *Incomplete* & *Written Expression*; evaluasi instan).
       - Latihan *Reading* (5 passage PDF + Modul 8 + 1 sesi AI generated; pastikan baris/fakta sinkron).
       - Latihan *Listening* (Part A, B, C; kontrol kecepatan; transkrip tersembunyi sebelum jawab & terbuka setelah jawab).
       - Uji fallback AI saat `GEMINI_API_KEY` dikosongkan.
       - Uji simpan/muat ulang `storage/progress.json` dan Export/Import JSON.
     - Verifikasi ulang bahwa seluruh file di `modul/` dan `latihan/` tidak berubah sedikit pun.
  2. **Dokumentasi Final (Tahap 7 — `README.md`):**
     - Panduan prasyarat (`Node.js`), instalasi (`npm install`), konfigurasi `.env.local` untuk `GEMINI_API_KEY`, cara menjalankan aplikasi (`npm run dev`), penjelasan struktur folder, dan panduan cara menambah bank soal lokal baru.
- **Kriteria Selesai (DoD):**
  - Semua uji build & verifikasi fungsional lulus; `README.md` lengkap dan akurat; `modul/` & `latihan/` tetap 100% asli.

---

## 6. Urutan Eksekusi yang Disarankan

Untuk memulai implementasi berikutnya, eksekusi dapat dijalankan bertahap per perintah:
1. **Sesi Kerja 1:** Bagian 0 + Bagian 1 *(Fondasi Next.js & ekstraksi materi Modul 1–8)*
2. **Sesi Kerja 2:** Bagian 2 *(Normalisasi seluruh Bank Soal Lokal + skrip validasi)*
3. **Sesi Kerja 3:** Bagian 3 *(Halaman Setup & Practice Arena untuk Structure dan Reading)*
4. **Sesi Kerja 4:** Bagian 4 *(Listening Player & Web Speech API TTS)*
5. **Sesi Kerja 5:** Bagian 5 *(Integrasi Gemini API Generator + Validator + Fallback Lokal)*
6. **Sesi Kerja 6:** Bagian 6 *(Dashboard, Halaman Hasil, & `storage/progress.json`)*
7. **Sesi Kerja 7:** Bagian 7 + Bagian 8 *(Polish UI/UX, Pengujian Menyeluruh, & `README.md`)*
