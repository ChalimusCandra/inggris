# Product Requirements Document (PRD): Personal TOEFL Practice Web Application

- **Nama Proyek:** Personal TOEFL Practice Web Application
- **Versi Dokumen:** 1.1 (Keputusan Teknis Tahap 3 Terkonfirmasi)
- **Direktori Kerja Utama:** `c:\Users\ANDRA\Documents\Inggris`
- **Target Ujian Acuan:** TOEFL ITP / EPT Kampus (mengacu pada materi & pola soal UPT Bahasa Udayana pada direktori sumber, dengan target skor 450+)
- **Status Proyek:** Tahap 1–3 Selesai → Peta Eksekusi Bertahap tersedia di `ROADMAP.md` (Siap masuk Tahap 4 & 5 per bagian)

---

## 1. Ringkasan Eksekutif & Tujuan Produk

### 1.1 Latar Belakang
Persiapan menghadapi TOEFL ITP / EPT membutuhkan latihan yang terarah berdasarkan konsep tata bahasa, strategi membaca, dan kepekaan menyimak. Saat ini, direktori kerja `Inggris` sudah menyimpan berbagai modul pembelajaran terstruktur (`modul/`) dan kumpulan soal/kunci jawaban (`latihan/`), termasuk dua prototipe kuis HTML statis interaktif. Namun, materi dan soal tersebut masih tersebar di berbagai format file (Markdown, TXT, HTML statis, PDF, dan gambar tangkapan layar), belum mencakup seluruh modul secara merata, belum memiliki pemutar audio Listening, belum bisa menghasilkan soal baru secara berulang, serta belum menyimpan riwayat dan progres belajar.

### 1.2 Tujuan Utama Produk
Membangun aplikasi web pribadi yang sederhana, bersih, dan terstruktur untuk persiapan TOEFL dengan kemampuan:
1. Mengorganisasi latihan berdasarkan tiga kategori TOEFL ITP (**Listening Comprehension**, **Structure and Written Expression**, dan **Reading Comprehension**) serta cakupan **satu modul, beberapa modul, atau seluruh modul**.
2. Memberikan **evaluasi jawaban instan** dan **pembahasan berbahasa Indonesia** yang menjelaskan konsep/aturan bahasa Inggris serta alasan benar/salah pada setiap pilihan jawaban.
3. Menghasilkan **paket soal baru secara berulang** (AI-assisted generation) yang tetap setia pada aturan di `modul/` dan pola di `latihan/`, dengan **fallback otomatis ke bank soal lokal** apabila API tidak tersedia.
4. Menyediakan latihan **Listening Comprehension berbasis audio** (multi-speaker, pengaturan kecepatan, dan transkrip tersembunyi hingga soal dijawab).
5. Menyimpan **riwayat dan statistik progres belajar** lokal untuk mengidentifikasi topik/materi yang masih lemah.

### 1.3 Prinsip Batasan Sumber (Non-Destructive Rule)
Seluruh file sumber asli di dalam folder `modul/` dan `latihan/` bersifat **read-only** dan **tidak boleh diubah, dipindahkan, atau dihapus** oleh aplikasi maupun selama proses pengembangan.

---

## 2. Hasil Inspeksi Repositori & Analisis Konten (Tahap 1 & Tahap 2)

### 2.1 Kondisi Environment Workspace
Hasil pemeriksaan pada direktori `c:\Users\ANDRA\Documents\Inggris`:
- **Struktur proyek saat ini:** Hanya berisi folder `modul/` dan `latihan/`. Belum terdapat kode sumber aplikasi (`package.json`, `.git`, `.env`, backend, maupun database belum ada).
- **Tooling & Runtime yang tersedia di OS (Windows):**
  - `Node.js` `v25.9.0` & `npm`
  - `Python` `3.12.3` (`py`)
  - `Git`
  - `pnpm` tidak terpasang.

### 2.2 Inventaris Folder `modul/` (9 File)
Seluruh materi pembelajaran disusun dalam Bahasa Indonesia dengan pendekatan bertahap ("Belajar dari Nol") yang memadukan referensi *Betty Azar*, *Raymond Murphy*, *Deborah Phillips (Longman)*, dan pola soal **UPT Bahasa Udayana**.

| No | Nama File | Format | Baris | Topik Utama | Struktur Latihan Bawaan |
| :--- | :--- | :---: | :---: | :--- | :--- |
| 0 | `1. noun (kata benda) bisa objek ata.txt` | TXT | 13 | Catatan pribadi: fungsi *noun* & aturan *modal + verb murni* | Tidak ada (catatan ringkas) |
| 1 | `modul_dasar_materi_1_parts_of_speech_dan_word_forms (1).md` | MD | 438 | *Parts of Speech*, *Word Forms*, *Modal vs. Linking Verb*, Teknik Cek Tetangga, *Suffixes* | **30 soal** (Level 1: detektor akhiran 1–10; Level 2: pilih kata dalam kurung 11–20; Level 3: simulasi A/B/C/D 21–30) + kunci & pembahasan |
| 2 | `modul_dasar_materi_2_kalimat_dasar_tenses_dan_subject_verb_agreement.md` | MD | 376 | Anatomi kalimat, 5 bentuk *verb*, 30 *irregular verbs*, dasar *S-V Agreement*, 5 *tenses* utama, *Active vs. Passive* | **30 soal** (Level 1, Level 2, Level 3) + kunci & pembahasan |
| 3 | `modul_dasar_materi_3_appositives_participles_dan_connectors.md` | MD | 385 | Induk vs anak kalimat, *Appositives*, *Participles* (`V-ing`/`V3`), Rumus `Connector = Verb - 1`, *Relative Clauses* | **30 soal** (Level 1: Benar/Salah 1–10; Level 2: pilihan cepat 11–20; Level 3: simulasi A/B/C/D 21–30) + kunci & pembahasan |
| 4 | `modul_dasar_materi_4_subject_verb_agreement.md` | MD | 344 | Aturan `-s`, *uncountable & irregular plurals*, jebakan *prepositional phrases*, *expressions of quantity*, *indefinite pronouns*, *inverted subjects*, `either/neither` | **30 soal** (Level 1, Level 2, Level 3) + kunci & pembahasan |
| 5 | `modul_dasar_materi_5_pronouns_dan_articles.md` | MD | 207 | 5 kolom *Pronouns*, *pronoun reference*, `its/it's`, `their/there`, *Articles* (`a, an, the`) | **20 soal** (Level 1: pilih dalam kurung 1–10; Level 2: simulasi A/B/C/D 11–20) + kunci & pembahasan |
| 6 | `modul_dasar_materi_6_parallel_structure_dan_comparison.md` | MD | 178 | *Parallel Structure* (*coordinate*, *paired conjunctions*, *comparison*), 3 tingkat *Comparison* & 4 jebakan | **20 soal** (Level 1: koreksi cepat 1–10; Level 2: simulasi A/B/C/D 11–20) + kunci & pembahasan |
| 7 | `modul_dasar_materi_7_prepositions_gerunds_word_order_dan_diction.md` | MD | 186 | *Gerund vs. Infinitive*, *Prepositions & Collocations*, *Indirect Questions*, posisi `enough`, *Diction* | **20 soal** (Level 1: koreksi cepat 1–10; Level 2: simulasi A/B/C/D 11–20) + kunci & pembahasan |
| 8 | `modul_dasar_materi_8_strategi_cepat_reading_comprehension_dan_listening.md` | MD | 183 | Strategi *Reading* (50 soal/55 menit) & Strategi *Listening* (Part A 30 soal, Part B 8 soal, Part C 12 soal) | **10 soal** Simulasi Mini Reading (*Bioluminescence*) + kunci & pembahasan. **Tidak ada latihan soal Listening.** |

**Temuan Penting Heterogenitas Modul:**
- Tidak semua modul memiliki format latihan yang seragam: Modul 1–4 memiliki **3 level (30 soal)**, Modul 5–7 memiliki **2 level (20 soal)**, sedangkan Modul 8 berbentuk panduan strategi + **10 soal mini Reading**.
- Pada Level 1 & 2 beberapa modul, format latihan berupa isian kelas kata, pilihan 2–3 kata dalam kurung, atau penentuan *Benar/Salah* — bukan format 4 opsi `(A)–(D)`. Hanya level simulasi TOEFL di tiap modul (total 10 soal/modul pada Modul 1–7) yang murni menggunakan format `(A)–(D)`.

### 2.3 Inventaris Folder `latihan/` (9 File)

| File / Subfolder | Format | Isi Aktual | Catatan Teknis & Celah (*Gaps*) |
| :--- | :---: | :--- | :--- |
| `latihan/latihan_interaktif_toefl_gabungan_30_soal.html` | HTML | Prototipe kuis interaktif **Set A (30 soal)**: Modul 1 (10), Modul 2 (10), Modul 3 (10). Terdiri dari 18 *Incomplete Sentences* & 12 *Written Expression*. | Sudah memiliki UI kartu soal, filter modul, filter salah saja, acak urutan, *cheat-sheet*, dan penjelasan terstruktur (`whyWrong`, `rule`, `correction`). Masih statis (*hardcoded* JS) & belum ada `localStorage`. |
| `latihan/latihan_interaktif_toefl_modul_1_3-v2.html` | HTML | Prototipe kuis interaktif **Set B (30 soal berbeda)**: Modul 1 (10), Modul 2 (10), Modul 3 (10). Terdiri dari 15 *Incomplete Sentences* & 15 *Written Expression*. | Struktur data identik dengan Set A; cocok dijadikan skema standar pembahasan soal *Structure & Written Expression*. |
| `latihan/toefl_answer_key (1).html` | HTML | Kunci jawaban & trik **UPT Bahasa Udayana**: Section 1 (Q1–15 *Incomplete Sentences*), Section 2 (Q16–40 *Written Expression*), Section 3 (Q1–50 *Reading*). | Q1–15 lengkap dengan 4 opsi & trik. Q16–40 memiliki kalimat & koreksi (beberapa nomor seperti Q19, Q31, Q32 tidak menyertakan semua penanda `[A]–[D]`). Q1–50 Reading hanya memuat ringkasan pertanyaan & jawaban benar tanpa teks bacaan maupun 4 opsi lengkap. |
| `latihan/structure writing/ilovepdf_merged (11).pdf` | PDF (14 hal) | Ekspor PDF gabungan dari `toefl_answer_key (1).html` (hal. 1–9 Section 1–2; hal. 10–14 Section 3). | Sumber duplikat dalam bentuk PDF; dapat diabaikan untuk ekstraksi data karena versi HTML-nya lebih terstruktur. |
| `latihan/reading/TOEFL_ITP_Reading_50_Soal_dan_Kunci_Jawaban.pdf` | PDF (16 hal) | **5 teks bacaan lengkap + 50 soal + kunci jawaban + pembahasan Bahasa Indonesia + label materi**: *Native American Agriculture* (Q1–10), *Marianne Moore* (Q11–20), *Fish Locomotion* (Q21–30), *Children and Mathematics* (Q31–40), *Botany: The Study of Plants* (Q41–50). | Sangat bernilai untuk bank soal Reading. **Gap sumber tercatat di hal. 1 PDF:** soal nomor **10, 15, 26, dan 44** tidak mencantumkan 4 pilihan jawaban A–D pada naskah sumber (hanya kunci & pembahasan). |
| `latihan/listening/latihan listening.txt` | TXT | 1 baris tautan eksternal Scribd (`Listening-Practice-Set-1-Pembekalan`). | Tidak ada teks soal/transkrip lokal. |
| `latihan/listening/WhatsApp Image 2026-11-20 at 21.46.25*.jpeg` (3 file) | JPEG | Tangkapan layar tabel "Jawaban Soal TOEFL" nomor 1–38 (hanya huruf jawaban A–D, sebagian bertanda `*`). | **Gap Kritis:** Tidak ada file audio, tidak ada transkrip percakapan/kuliah, tidak ada teks pertanyaan, dan tidak ada opsi A–D. |

### 2.4 Pemetaan Hubungan Materi ↔ Kategori TOEFL

| Kategori TOEFL ITP | Modul Referensi | Aset Latihan Tersedia | Tingkat Kesiapan Bank Lokal |
| :--- | :--- | :--- | :--- |
| **Structure & Written Expression** | Modul 1–7 + catatan `.txt` | 60 soal kaya metadata (HTML Set A & B), 40 soal Udayana (`toefl_answer_key`), ~170 soal latihan bertahap di Modul 1–7 | **Tinggi** (Modul 1–3 sudah sangat siap; Modul 4–7 perlu diekstrak/dilengkapi metadata `whyWrong` per opsi) |
| **Reading Comprehension** | Modul 8 (Bagian 1 & 3) | 10 soal simulasi *Bioluminescence* (Modul 8) + 50 soal / 5 bacaan lengkap (PDF Reading, minus opsi di 4 nomor) | **Sedang–Tinggi** (6 bacaan / 60 soal siap diekstrak setelah melengkapi/menandai 4 soal yang kurang opsi) |
| **Listening Comprehension** | Modul 8 (Bagian 2 — strategi Part A/B/C saja) | **Kosong** (hanya URL Scribd & screenshot huruf jawaban 1–38) | **Rendah (Gap Kritis)** — Memerlukan kurasi bank soal Listening lokal baru (naskah + soal) dan/atau pembuatan naskah AI + sintesis TTS |

---

## 3. Target Pengguna & Persona

- **Pengguna Utama:** Pelajar/mahasiswa pribadi (single user) yang sedang mempersiapkan ujian TOEFL ITP / EPT kampus dengan target skor 450+.
- **Kebutuhan Pengguna:**
  - Belajar bertahap per modul maupun campuran lintas modul.
  - Memahami *alasan* di balik jawaban benar dan salah dalam Bahasa Indonesia yang membumi (seperti gaya modul 1–8).
  - Tidak cepat menghafal kunci jawaban karena bisa men-generate soal baru berkali-kali.
  - Melatih telinga untuk Listening meskipun belum memiliki kumpulan audio latihan lokal.

---

## 4. Kebutuhan Fungsional (Functional Requirements)

### 4.1 Manajemen Cakupan & Pemilihan Sesi Latihan (`FR-1`)
1. Pengguna dapat memilih salah satu dari tiga kategori TOEFL:
   - **Listening Comprehension**
   - **Structure and Written Expression**
   - **Reading Comprehension**
2. Pengguna dapat memilih cakupan modul:
   - **Satu modul tertentu** (mis. hanya Modul 4: *Subject-Verb Agreement*).
   - **Beberapa modul sekaligus** (mis. Modul 1, 3, dan 6).
   - **Seluruh modul yang tersedia** (paket gabungan lengkap).
3. **Pelestarian Identitas Modul:** Ketika beberapa modul atau seluruh modul digabungkan dalam satu sesi, setiap butir soal tetap membawa dan menampilkan metadata modul asalnya (`moduleId`, `moduleName`, `topicTag`) sehingga pengguna tahu konsep modul mana yang sedang diuji dan statistik kelemahan per modul dapat dihitung.
4. Pengguna dapat mengatur parameter sesi:
   - **Tingkat kesulitan** (bila tersedia/relevan, mis.: *Dasar/Pemanasan*, *Menengah*, *Simulasi Standar TOEFL*).
   - **Jumlah soal** (pilihan cepat seperti `5`, `10`, `15`, `20`, `30`, atau input kustom; untuk Reading berbasis jumlah bacaan/paket soal).
   - **Mode sumber soal:** *Bank Soal Lokal*, *Generate Soal Baru (AI)*, atau *Otomatis (AI dengan fallback lokal)*.
5. Pengguna dapat menekan **"Buat / Generate Paket Soal Baru"** kapan saja setelah selesai atau ingin mengulang topik yang sama tanpa mendapatkan soal yang identik.

### 4.2 Sistem Pengerjaan & Evaluasi Jawaban Instan (`FR-2`)
1. Setiap soal minimal memuat:
   - Teks pertanyaan yang jelas (atau pemutar audio + pertanyaan pada Listening; teks bacaan + pertanyaan pada Reading).
   - **4 pilihan jawaban** (`A`, `B`, `C`, `D`) dengan tepat **1 jawaban benar**.
   - Catatan adaptasi bank lokal: soal latihan Level 1–2 di Modul 1–7 yang bukan berformat 4 opsi dapat dikonversi menjadi format 4 opsi A–D atau ditempatkan pada mode *Pemanasan Dasar* khusus.
2. Saat pengguna mengeklik salah satu pilihan jawaban:
   - Sistem **langsung mengevaluasi** jawaban pada saat itu juga (tanpa menunggu sesi berakhir).
   - Menampilkan indikator status **Benar** atau **Salah** secara jelas.
   - Menyorot/menandai pilihan jawaban yang **benar** dan pilihan yang **dipilih pengguna**.
   - Menampilkan **panel pembahasan berbahasa Indonesia sederhana** yang wajib mencakup:
     1. Alasan mengapa pilihan yang dipilih pengguna benar atau salah.
     2. Penjelasan konsep/aturan bahasa Inggris yang sedang diuji (sejalan dengan istilah dan teknik di modul, mis. *Cek Tetangga*, *Coret Frasa Preposisi*, *Rumus Connector = Verb - 1*, atau teknik *Scanning* Reading / *Second Speaker* Listening).
     3. Penjelasan kesalahan pada pilihan pengecoh lainnya (*distractor analysis* untuk A, B, C, D).
     4. Kalimat lengkap yang benar (khusus kategori *Structure & Written Expression*).
   - **Larangan:** Pembahasan tidak boleh hanya berbunyi *"Jawaban benar adalah B"* tanpa penjelasan alasan linguistiknya.
3. Menyediakan navigasi soal (Berikutnya, Sebelumnya, lompat nomor via indikator progres) dan opsi fitur bantu opsional (*Cheat Sheet* ringkasan aturan dari modul terkait yang bisa dibuka/tutup).

### 4.3 Sistem Generator Soal Baru & Fallback Lokal (`FR-3`)
1. **Prinsip Generasi:** Soal yang dihasilkan bukan sekadar mengacak urutan soal lama atau mengganti urutan opsi A–D, melainkan membuat butir soal baru dengan variasi konteks kalimat, kosakata akademik/kampus, dan pola pengecoh yang mengacu pada:
   - Materi konsep di folder `modul/` (sebagai batas kebenaran konsep).
   - Gaya, struktur, tingkat kompleksitas, dan karakteristik pengecoh di folder `latihan/` (sebagai acuan format).
2. **Delapan Aturan Kualitas Generator:**
   - **(R1)** Soal wajib relevan dengan modul yang dipilih.
   - **(R2)** Soal hanya menguji konsep yang benar-benar tercantum pada materi modul terkait.
   - **(R3)** Anti-duplikasi dalam satu sesi (dan menghindari stem kalimat yang mirip dengan riwayat sesi terakhir).
   - **(R4)** Variasi konteks, kosakata, struktur kalimat, dan pola pertanyaan.
   - **(R5)** Kunci jawaban tunggal yang valid dan cocok dengan salah satu opsi A–D.
   - **(R6)** Konsistensi penuh antara teks soal, kunci jawaban, penjelasan opsi yang dipilih, penjelasan distraktor, dan kalimat koreksi.
   - **(R7)** Bebas ambiguitas (tidak boleh ada dua opsi yang sama-sama gramatikal/benar).
   - **(R8)** Tidak mengarang konsep di luar sumber jika materi modul terbatas untuk kombinasi tertentu.
3. **Arsitektur Hybrid & Fallback:**
   - **Primary Mode (AI API):** Generator dipanggil melalui backend/server route menggunakan API key dari environment variables. Output AI wajib melalui **Schema & Consistency Validator** sebelum ditampilkan ke pengguna.
   - **Fallback Mode (Local Bank):** Jika API key belum diatur, koneksi gagal, API mengalami *rate limit/timeout*, atau output gagal validasi setelah batas percobaan ulang, sistem secara otomatis mengambil soal dari **Bank Soal Lokal** dan menampilkan notifikasi status yang transparan kepada pengguna (mis. *"Mode Bank Lokal aktif — AI generator tidak tersedia"*).

### 4.4 Kebutuhan Khusus Per Kategori TOEFL (`FR-4`)

#### A. Listening Comprehension
1. Mendukung struktur **TOEFL ITP Listening Comprehension**:
   - **Part A — Short Conversations:** Dialog singkat dua pembicara (Pembicara 1 & Pembicara 2) diikuti pertanyaan narator (fokus pada strategi Modul 8: *Second Speaker*, *Similar Sounds*, *Negative & Double Negative*, *Agreement Expressions*, *Idioms/Inference*).
   - **Part B — Longer Conversations:** Percakapan panjang dua pembicara dengan 3–4 pertanyaan berurutan mengikuti alur percakapan.
   - **Part C — Talks and Lectures:** Monolog kuliah singkat / pengumuman akademik satu pembicara dengan 3–4 pertanyaan berurutan.
2. **Pemutar Audio & TTS:**
   - Menyediakan kontrol pemutaran (*Play/Pause*, ulangi audio / replay counter, *progress bar*, dan **pengaturan kecepatan audio** seperti `0.75x`, `0.9x`, `1.0x`, `1.15x`, `1.25x`).
   - Membedakan karakter suara antar pembicara (mis. suara pria/wanita atau dua profil suara berbeda + suara narator) serta mendukung variasi aksen bahasa Inggris yang relevan (diutamakan *North American English* untuk TOEFL ITP, dengan opsi aksen lain bila didukung engine TTS).
   - Naskah percakapan/monolog harus memiliki metadata pembicara terstruktur (mis. `[{ speaker: "Woman", voiceRole: "female_1", text: "..." }, ...]`).
3. **Aturan Visibilitas Transkrip:**
   - Transkrip audio **TIDAK boleh langsung ditampilkan** sebelum pengguna menjawab soal, kecuali pengguna secara eksplisit mengaktifkan mode bantuan/review.
   - Setelah pengguna menjawab soal (atau setelah sesi selesai pada mode simulasi), pengguna dapat membaca transkrip lengkap disertai penanda bagian kalimat kunci yang menjawab pertanyaan tersebut.

#### B. Structure and Written Expression
1. Mendukung dua format resmi TOEFL ITP Section 2:
   - **Incomplete Sentences:** Kalimat dengan bagian rumpang (`______`) + 4 opsi pengisi `(A)–(D)`.
   - **Written Expression (Error Identification):** Kalimat lengkap dengan 4 kata/frasa bergaris bawah berlabel `[A]`, `[B]`, `[C]`, `[D]` yang dapat diklik langsung pada kalimat maupun melalui tombol pilihan A–D.
2. Cakupan topik mengikuti seluruh materi aktual di `modul/` (antara lain *Parts of Speech & Word Forms*, *Modal vs. Linking Verb*, *Tenses & Irregular Verbs*, *Active vs. Passive Voice*, *Appositives*, *Participles & Reduced Clauses*, *Adverb/Adjective/Noun Clauses & Connectors*, *Subject–Verb Agreement*, *Pronouns & Articles*, *Parallel Structure & Comparison*, *Prepositions & Collocations*, *Gerunds & Infinitives*, *Word Order*, dan *Diction*) tanpa membatasi pengembangan variasi topik yang selaras dengan modul.
3. Pembahasan wajib menyertakan aturan grammar inti, alasan tiap opsi, contoh ringkas bila membantu pemahaman, dan kalimat utuh hasil koreksi.

#### C. Reading Comprehension
1. Menampilkan teks bacaan akademik berbahasa Inggris secara berdampingan (*split-pane* di desktop: bacaan di panel kiri dengan penomoran paragraf/baris agar rujukan seperti *"in line 12"* mudah dilacak; soal di panel kanan) dan nyaman digulir di layar kecil.
2. Setiap teks bacaan berpasangan dengan **satu paket beberapa pertanyaan** (mis. 4–10 soal per teks) yang dapat mencakup:
   - *Main Idea / Topic*
   - *Factual Detail* & *Negative Detail (`NOT` / `EXCEPT`)*
   - *Vocabulary in Context*
   - *Inference*
   - *Pronoun Reference*
   - *Author's Purpose / Tone*
   - *Organization of Ideas / Line Reference*
3. **Koherensi Generasi Atomik:** Pada mode *Generate Soal Baru*, teks bacaan dan seluruh daftar pertanyaannya wajib dihasilkan bersama-sama dalam **satu permintaan/kesatuan konteks** (disertai pencocokan nomor baris/kalimat aktual setelah teks terbentuk) sehingga tidak pernah terjadi pertanyaan merujuk baris atau fakta yang tidak ada dalam teks.

---

## 5. Kebutuhan Antarmuka Pengguna (UI/UX)

Aplikasi dirancang dengan tampilan bersih, fokus pada keterbacaan teks panjang (tipografi nyaman, kontras lembut untuk sesi belajar lama, responsif desktop/mobile).

### 5.1 Peta Halaman Utama
1. **Dashboard**
   - Kartu ringkasan statistik belajar: total soal dikerjakan, rata-rata akurasi (%), total sesi selesai.
   - Breakdown akurasi per kategori TOEFL & per modul (Modul 1–8).
   - Panel **"Materi yang Perlu Dipelajari Ulang"** (otomatis menyorot modul/topik dengan akurasi terendah atau kesalahan terbanyak).
   - Daftar **riwayat sesi latihan** terakhir (klik untuk meninjau ulang hasil & pembahasan).
   - Tombol akses cepat mulai latihan per kategori.
2. **Halaman Pemilihan Latihan (*Practice Setup*)**
   - Pemilih kategori (*Listening*, *Structure & Written Expression*, *Reading*).
   - Pemilih cakupan modul (checklist 1 modul, multi-modul, atau tombol "Pilih Semua Modul") lengkap dengan indikator jumlah soal bank lokal & topik yang tercakup.
   - Pengaturan tingkat kesulitan, jumlah soal, dan sumber soal (AI Generate / Bank Lokal).
   - Preview ringkas konfigurasi sebelum tombol **"Mulai Latihan"**.
3. **Halaman Pengerjaan Soal (*Practice Arena*)**
   - Header progres ringkas (nomor soal saat ini, indikator jawaban benar/salah sementara, status sumber soal AI/Lokal, tombol buka/tutup *Cheat Sheet* materi).
   - Area soal adaptif per kategori:
     - *Listening:* pemutar audio kustom + pengatur kecepatan + toggle sembunyikan/tampilkan transkrip (terkunci sebelum jawab).
     - *Structure:* tampilan kalimat jelas dengan garis bawah interaktif `[A]–[D]` untuk *Written Expression*.
     - *Reading:* layout dua kolom (bacaan dengan nomor baris/paragraf + kartu pertanyaan).
   - Tombol opsi A–D dengan umpan balik instan & panel pembahasan terstruktur di bawah soal.
   - Navigasi *Sebelumnya*, *Berikutnya*, dan *Selesaikan Sesi*.
4. **Halaman Hasil Latihan (*Session Summary*)**
   - Skor ringkas: total soal, jumlah benar, jumlah salah, dan persentase akurasi.
   - Rincian performa per modul dan per tipe/sub-topik soal dalam sesi tersebut.
   - Rekomendasi materi modul yang perlu ditinjau ulang.
   - Daftar tinjauan tiap soal (termasuk transkrip penuh Listening dan pembahasan lengkap).
   - Aksi lanjutan: **"Generate Soal Baru (Cakupan Sama)"**, **"Latih Ulang Soal yang Salah"**, atau **"Kembali ke Dashboard"**.

---

## 6. Riwayat & Progres Belajar (`FR-5`)

### 6.1 Data yang Disimpan
1. **Riwayat Sesi (`SessionRecord`):**
   - `sessionId`, `timestamp` (tanggal & waktu)
   - `category` (`listening` | `structure` | `reading`)
   - `selectedModules` (array ID modul)
   - `difficulty` & `sourceMode` (`local` | `ai` | `hybrid`)
   - `totalQuestions`, `correctCount`, `wrongCount`, `accuracyPct`
   - `questionIds` & ringkasan jawaban pengguna (untuk mode review)
2. **Statistik Topik/Kelemahan (`TopicStat`):**
   - Akumulasi jumlah percobaan & jumlah salah per `moduleId` dan `topicTag` (mis. *Appositives*, *Subject-Verb Agreement*, *Vocabulary in Context*, *Listening Part A - Negatives*).

### 6.2 Strategi Penyimpanan Tahap Awal
- Memprioritaskan penyimpanan lokal yang sederhana tanpa kewajiban login/autentikasi pengguna.
- Opsi implementasi akan diputuskan pada Tahap 3 (antara `localStorage`/`IndexedDB` browser dengan fitur ekspor/impor JSON cadangan, atau penyimpanan file JSON/SQLite lokal pada backend).

---

## 7. Kebutuhan Teknis & Arsitektur (`NFR`)

### 7.1 Prinsip Arsitektur Modular
Aplikasi harus memisahkan tanggung jawab ke dalam lapisan yang jelas agar mudah dirawat dan dikembangkan:
1. **Source Materials (`modul/`, `latihan/`):** Direktori sumber asli yang tidak dimodifikasi.
2. **Content & Bank Data Layer (`data/`):** Representasi terstruktur (JSON/TypeScript) hasil ekstraksi modul (ringkasan aturan per modul untuk konteks prompt & *cheat sheet*) serta Bank Soal Lokal yang sudah dinormalisasi.
3. **Generator & Validation Engine (`lib/generator/`):**
   - Menyusun *prompt* berbasis materi modul yang dipilih.
   - Mengirim permintaan ke penyedia AI melalui endpoint backend.
   - Memvalidasi skema JSON, keunikan soal, konsistensi kunci jawaban & pembahasan, serta melakukan fallback otomatis ke Bank Soal Lokal jika terjadi kegagalan.
4. **Listening Audio/TTS Layer (`lib/tts/`):** Abstraksi pemutar audio & sintesis suara multi-speaker agar mudah diganti antara TTS browser dan API TTS eksternal.
5. **Storage Layer (`lib/storage/`):** Abstraksi penyimpanan riwayat dan progres belajar.
6. **UI Components Layer (`components/`):** Komponen reusable (*QuestionCard*, *ExplanationBox*, *AudioPlayer*, *ReadingPane*, *ModulePicker*, *StatsOverview*).

### 7.2 Persyaratan Keamanan & Keandalan
- **Manajemen API Key:** Semua API key (LLM maupun Cloud TTS) wajib disimpan di environment variables (mis. `.env.local`) dan hanya diakses dari sisi server/backend — **tidak pernah diekspos ke kode frontend/browser**.
- **Validasi Jawaban:** Kunci jawaban dan evaluasi dijaga secara konsisten melalui struktur state/API aplikasi yang aman dari manipulasi tidak sengaja saat sesi berjalan.
- **Penanganan Kegagalan API:** Timeout terkontrol, pesan error ramah pengguna, dan fallback mulus ke bank soal lokal.
- **Dokumentasi:** Wajib menyertakan panduan instalasi, konfigurasi `.env`, skrip ekstraksi/sinkronisasi bank soal jika ada, dan cara menjalankan aplikasi di lokal.

---

## 8. Batasan, Risiko, dan Penanganan Gap Sumber

| Risiko / Gap Ditemukan | Dampak | Strategi Mitigasi di Produk |
| :--- | :--- | :--- |
| **Folder `latihan/listening/` belum memiliki audio, transkrip, maupun teks soal** | Bank soal Listening lokal awal kosong jika hanya mengandalkan folder tersebut | Membangun bank soal Listening awal terkurasi (naskah + soal + kunci + pembahasan Bahasa Indonesia sesuai aturan Modul 8) **dan** mendukung generator AI + pemutar TTS multi-speaker |
| **4 soal PDF Reading (No. 10, 15, 26, 44) tidak memiliki teks opsi A–D di file sumber** | Tidak dapat langsung ditampilkan sebagai soal 4 opsi tanpa pelengkapan | Menandai 4 butir soal tersebut secara eksplisit saat normalisasi bank lokal: melengkapi 3 distraktor wajar dengan penanda asal *"opsi dilengkapi"*, atau mengeksklusikannya dari mode standar hingga dikonfirmasi pengguna |
| **Reading di `toefl_answer_key (1).html` (5 passage) tidak memiliki teks bacaan lengkap** | Tidak cukup dijadikan soal Reading tanpa teks bacaan | Digunakan hanya sebagai referensi pola soal & pembahasan ringkas, bukan dimasukkan mentah sebagai bank soal Reading aktif |
| **Latihan Level 1–2 di Modul 1–7 menggunakan format beragam (isian/2-pilihan/Benar-Salah)** | Berbeda dengan standar pilihan ganda A–D TOEFL | Dipisahkan ke mode *Pemanasan Dasar* atau dikonversi menjadi pilihan ganda 4 opsi pada Bank Soal Lokal |
| **Modul 4–7 belum memiliki file HTML interaktif seperti Modul 1–3** | Perlu normalisasi materi pembahasan opsi (`whyWrong`) untuk Modul 4–7 | Mengekstrak 10 soal simulasi tiap Modul 4–7 dan melengkapi analisis distraktor tiap opsi sesuai format Set A & B |
| **Kualitas/variasi suara TTS browser (`Web Speech API`) bergantung OS** | Variasi aksen atau perbedaan karakter suara antar pembicara bisa terbatas di sebagian browser | Menyediakan abstraksi TTS agar dapat memakai Web Speech API sebagai mode gratis/offline sekaligus mendukung API TTS berkualitas tinggi sebagai opsi |

---

## 9. Tahapan Pengerjaan & Status Saat Ini

Sesuai arahan proyek bertahap:
- [x] **Tahap 1 — Repository Inspection:** Memeriksa seluruh isi direktori `Inggris`, format file (`MD`, `TXT`, `HTML`, `PDF`, `JPEG`), dan kondisi runtime lokal (`Node.js v25.9.0`, `npm`, `Python 3.12.3`).
- [x] **Tahap 2 — Content Analysis:** Memetakan 9 file di `modul/` dan 9 file di `latihan/`, menganalisis skema soal, mengidentifikasi heterogenitas modul dan *gap* pada Reading/Listening.
- [x] **Tahap 3 — Requirement Clarification:** Keputusan teknis dan penanganan *gap* sumber telah dikonfirmasi pengguna (lihat Bagian 10).
- [ ] **Tahap 4 — Technical Design & Roadmap Execution (`ROADMAP.md`):** Arsitektur modular dan pembagian bagian pengerjaan telah dirinci di `ROADMAP.md`.
- [ ] **Tahap 5 — Implementation:** Pembangunan bertahap per bagian sesuai `ROADMAP.md` (Bagian 0 s.d. Bagian 7).
- [ ] **Tahap 6 — Testing & Validation:** Pengujian menyeluruh (Bagian 8 pada `ROADMAP.md`).
- [ ] **Tahap 7 — Documentation:** Penyusunan `README.md` instalasi, konfigurasi `.env.local`, dan panduan penggunaan.

---

## 10. Keputusan Teknis Terkonfirmasi (Hasil Tahap 3)

Berikut keputusan final yang disepakati sebagai dasar rancangan dan implementasi di `ROADMAP.md`:

| No | Area Keputusan | Pilihan Terkonfirmasi | Implikasi Teknis & Catatan |
| :---: | :--- | :--- | :--- |
| 1 | **Stack Teknologi Web** | **Next.js (App Router + TypeScript + Tailwind CSS)** | UI dan backend API routes berjalan dalam satu proyek lokal (`Node.js v25.9.0` + `npm`), menjaga API key tetap di sisi server. |
| 2 | **AI Provider Generator Soal** | **Google Gemini API** (`GEMINI_API_KEY` di `.env.local`) | Dipanggil melalui server route dengan *Structured JSON Output* + validator skema, dan otomatis fallback ke Bank Soal Lokal jika key belum diatur atau API gagal. |
| 3 | **Audio Listening & TTS** | **Web Speech API (Gratis / Browser-Native)** | Memanfaatkan `window.speechSynthesis` tanpa biaya API, mendukung kontrol kecepatan (`0.75x`–`1.25x`), pembedaan peran pembicara via pilihan voice Inggris + *pitch/rate*, dan aturan transkrip tersembunyi hingga menjawab. |
| 4 | **Penyimpanan Riwayat & Progres** | **Local JSON File Store (`storage/progress.json`) via API + Export/Import JSON** | Dipilih sebagai opsi lokal terbaik: bebas risiko hilang saat *clear cache* browser, bebas masalah kompilasi native addon Windows pada Node.js v25, mudah diinspeksi, dan portabel lewat ekspor/impor JSON. |
| 5 | **Penanganan Gap & Variasi Sumber** | **Kurasi & Normalisasi Terstruktur ("Buatkan Semua")** | (a) 4 soal Reading PDF tanpa opsi (No. 10, 15, 26, 44) dilengkapi 3 distraktor wajar berlabel `optionsCompletedByApp: true`; (b) Latihan Level 1–2 Modul 1–7 dipetakan ke mode *Pemanasan Dasar* atau dinormalisasi ke 4 opsi, terpisah dari mode *Simulasi TOEFL (Level 3)*; (c) Disusun bank soal Listening awal terkurasi (Part A/B/C) sesuai pola Modul 8 lengkap dengan naskah, opsi A–D, dan pembahasan Bahasa Indonesia. |

---

## 11. Kriteria Keberhasilan (Acceptance Criteria)

Implementasi dinyatakan memenuhi kebutuhan PRD apabila:
1. Seluruh file di `modul/` dan `latihan/` tetap utuh tanpa perubahan hash/isi.
2. Pengguna dapat memilih salah satu dari 3 kategori TOEFL dan cakupan 1 modul, multi-modul, atau semua modul, dengan identitas modul asal tetap terlihat pada setiap soal.
3. Setiap klik jawaban langsung menampilkan status Benar/Salah, menandai kunci jawaban, dan menyajikan pembahasan Bahasa Indonesia yang menjelaskan aturan inti serta alasan salah setiap pengecoh.
4. Generator mampu menghasilkan soal baru (bukan sekadar acak urutan) yang bebas duplikasi dalam sesi, tervalidasi skemanya, dan **otomatis fallback ke bank soal lokal** saat API key kosong atau API gagal.
5. Kategori *Listening* memutar audio dengan kontrol kecepatan dan variasi suara pembicara, serta menyembunyikan transkrip sampai pengguna menjawab (kecuali mode review diaktifkan).
6. Kategori *Reading* selalu menghasilkan teks bacaan dan seluruh soalnya dalam satu kesatuan konteks sehingga tidak ada referensi baris/fakta yang tidak sesuai teks.
7. Riwayat sesi, akurasi per modul/kategori, dan daftar materi yang paling sering salah tersimpan dan tampil di Dashboard setelah aplikasi dimuat ulang.
