# Personal TOEFL Practice Studio

Aplikasi web pribadi untuk persiapan **TOEFL ITP / EPT** berbasis materi di direktori `modul/` dan contoh soal di direktori `latihan/`. Dilengkapi bank soal lokal terstandar (`372` soal), evaluasi jawaban langsung berbahasa Indonesia, pemutar audio **Listening** gratis berbasis Web Speech API, generator soal dinamis **Google Gemini API** dengan fallback lokal otomatis, serta penyimpanan progres lokal persisten (`storage/progress.json`).

---

## Fitur Utama

1. **Tiga Kategori Latihan TOEFL**
   - **Listening Comprehension:** Part A (*Short Conversations*), Part B (*Longer Conversations*), dan Part C (*Talks & Lectures*) dengan pemutar audio multi-speaker berbasis Web Speech API browser (`0.75x`–`1.25x`), pengunci transkrip otomatis sebelum menjawab (*Mode Review Terbuka* opsional), sticky player di desktop untuk Part B/C, serta tombol kontrol cepat di layar mobile.
   - **Structure & Written Expression:** *Incomplete Sentences*, *Written Expression* dengan segmen `[A]–[D]` bergaris bawah yang dapat diklik langsung, serta mode *Pemanasan Dasar* & *Simulasi TOEFL* dari Modul 1–7.
   - **Reading Comprehension:** Tampilan *split-view* bacaan bernomor baris dan pertanyaan terkait (tab cepat di layar kecil), pengaturan ukuran huruf (*Normal / Besar*), serta sorotan kalimat bukti jawaban setelah mengeklik opsi.

2. **Seleksi Multi-Modul & Evaluasi Instan**
   - Pilih **1 modul**, **beberapa modul sekaligus**, atau **seluruh modul aktif**; identitas modul asal (`moduleId`, `moduleName`, `topicTag`, `difficulty`) tetap terjaga di setiap soal dan breakdown hasil.
   - Umpan balik langsung berbahasa Indonesia mencakup aturan grammar/strategi inti, alasan jawaban pilihan pengguna, penjelasan tiap opsi pengecoh, kalimat koreksi lengkap, dan *Cheat Sheet* per modul.

3. **Generator Soal AI (Google Gemini API) + Fallback Lokal**
   - Mendukung pembuatan soal Structure baru, paket bacaan+soal Reading atomik, dan naskah audio+soal Listening baru secara dinamis tanpa mengulang prompt/topik sebelumnya.
   - Menggunakan validasi skema Zod & pemeriksaan konsistensi semantik + fallback otomatis ke **Bank Soal Lokal** bila `GEMINI_API_KEY` belum diisi, timeout, rate limit, atau error API.

4. **Persistensi Progres & Kenyamanan Belajar**
   - Sesi yang diselesaikan otomatis tersimpan secara atomik di `storage/progress.json` lengkap dengan agregat performa per modul (`Modul 1–8`), per kategori, daftar topik yang sering salah, dan halaman review permanen `/results/[sessionId]`.
   - Mendukung **Export JSON**, **Import JSON** (*Gabungkan* / *Timpa*), dan **Reset Progres**.
   - Mode tampilan **Light / Soft Warm Reading**, pengaturan ukuran font Reading (**Normal / Besar**), serta pintasan keyboard opsional (`A–D` / `1–4` untuk memilih jawaban, `←` / `→` atau `Enter` untuk berpindah soal).

---

## Prasyarat

- **Node.js** `v20+` (dikembangkan dan diuji pada Node.js `v25.9.0` & npm `11.12.1`)
- Browser desktop/mobile modern (disarankan **Microsoft Edge** atau **Google Chrome** terbaru agar suara Web Speech API bahasa Inggris berjalan optimal untuk Listening)
- *(Opsional)* API Key **Google Gemini** dari Google AI Studio jika ingin mengaktifkan pembuatan soal AI dinamis.

---

## Instalasi & Menjalankan Aplikasi

1. **Pasang dependensi**

   ```bash
   npm install
   ```

2. **Konfigurasi Environment Variables (Opsional untuk Gemini AI)**

   Salin file contoh [.env.example](.env.example) menjadi `.env.local`:

   ```bash
   copy .env.example .env.local
   ```

   Lalu isi key Anda pada `.env.local` (file ini diabaikan oleh `.gitignore` dan hanya dibaca di server):

   ```env
   GEMINI_API_KEY=isi_api_key_gemini_anda
   GEMINI_MODEL=gemini-4-hydrogen
   ```

   > Tanpa `.env.local`, aplikasi tetap berfungsi normal penuh menggunakan 372 soal Bank Soal Lokal dan fallback otomatis.

3. **Jalankan server development**

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000) di browser.

4. **Build & Jalankan Mode Produksi**

   ```bash
   npm run build
   npm run start
   ```

---

## Skrip Verifikasi & Pengujian

| Perintah | Fungsi |
| :--- | :--- |
| `npm run validate:bank` | Memvalidasi seluruh 5 file JSON bank lokal (`372` soal unik) terhadap aturan skema Zod & duplikasi ID/prompt. |
| `npm run typecheck` | Menjalankan pengecekan tipe TypeScript (`tsc --noEmit`). |
| `npm run lint` | Menjalankan ESLint (Next.js core-web-vitals + React 19 rules). |
| `npm run build` | Membangun bundle produksi (`next build --webpack`). |
| `node scripts/verify-modules.mjs` | Memastikan keutuhan pemetaan `8` modul beserta seluruh `9` referensi file di folder `modul/`. |

---

## Struktur Direktori Proyek

```text
Inggris/
├── modul/                          # Materi pembelajaran sumber (READ-ONLY)
├── latihan/                        # Kumpulan contoh soal sumber (READ-ONLY)
├── scripts/
│   ├── validate-bank.mjs           # Validasi bank soal lokal JSON
│   └── verify-modules.mjs          # Verifikasi keterkaitan modul & file sumber
├── storage/                        # Data runtime lokal (di-ignore di .gitignore)
│   ├── progress.json               # Riwayat sesi & statistik akumulatif
│   └── sessions/                   # State sesi aktif (kunci jawaban aman di server)
└── src/
    ├── app/
    │   ├── page.tsx                # Dashboard statistik, kelemahan, riwayat, & backup JSON
    │   ├── modules/page.tsx        # Halaman ringkasan materi & Cheat Sheet Modul 1–8
    │   ├── setup/page.tsx          # Konfigurasi kategori, multi-modul, kesulitan, & sumber
    │   ├── practice/page.tsx       # Arena latihan Structure, Reading split-view, & Listening
    │   ├── results/[sessionId]/    # Halaman hasil & review permanen tiap sesi
    │   └── api/
    │       ├── session/            # Buat sesi, evaluasi instan (/evaluate), selesai (/complete)
    │       ├── generate/           # Endpoint generator soal Gemini AI + fallback lokal
    │       └── progress/           # Baca, Export/Import JSON, hapus/reset progress.json
    ├── components/
    │   ├── dashboard/              # Tabel riwayat sesi & kontrol backup Export/Import
    │   ├── layout/                 # Navbar & kontrol preferensi tema/font belajar
    │   ├── modules/                # UI penjelajah materi & cheat sheet modul
    │   ├── practice/               # QuestionCard, WrittenExpText, ReadingPane, ListeningPlayer, ExplanationBox
    │   ├── results/                # Wrapper halaman hasil sesi permanen
    │   └── setup/                  # Form pemilihan latihan interaktif
    ├── data/
    │   ├── modules.ts              # Metadata terstruktur Modul 1–8
    │   └── bank/                   # Bank soal lokal JSON (Structure, Reading, Listening)
    └── lib/
        ├── bank/                   # Skema Zod & selektor soal seimbang multi-modul
        ├── generator/              # Gemini Interactions client, prompt builder, validator, & hybrid fallback
        ├── prefs/                  # Penyimpanan preferensi kenyamanan belajar (localStorage)
        ├── session/                # Store sesi aman & helper aksi lanjutan
        ├── storage/                # Repositori atomik storage/progress.json
        ├── tts/                    # Engine Web Speech API multi-speaker
        └── types/                  # Kontrak TypeScript terpadu
```

---

## Menambah Bank Soal Lokal Baru

1. Tambahkan soal sesuai kontrak pada `src/lib/bank/schema.ts` ke salah satu file JSON di `src/data/bank/` (atau buat file baru dan daftarkan di `src/data/bank/index.ts` serta `scripts/validate-bank.mjs`):
   - **Structure:** isi `category: "structure"`, `subType` (`"incomplete_sentence"` atau `"written_expression"` lengkap dengan marker `[[A|...]]`–`[[D|...]]`), `moduleId` (`1..7`), opsi `A–D`, `correct`, dan `explanation` lengkap (`rule`, `correctReason`, `whyWrong` untuk seluruh pengecoh, dan `correction`).
   - **Reading:** tambahkan ke `src/data/bank/reading-bank.json` dalam satu objek `ReadingPassageBundle` (`passageId`, `paragraphs`, `numberedLines`, dan `questions[]` bertautan `readingPassageId`).
   - **Listening:** tambahkan ke `src/data/bank/listening-bank.json` dalam objek `ListeningBundle` (`audioGroupId`, `part`, `turns[]` dengan `voiceRole`, dan `questions[]` bertautan `listeningGroupId`).
2. Pastikan setiap `id` bersifat unik.
3. Jalankan `npm run validate:bank` untuk memverifikasi kelayakan JSON sebelum `npm run build`.

> **Catatan Sumber:** Direktori `modul/` dan `latihan/` bersifat referensi baca-saja (*read-only*) dan tidak diubah oleh aplikasi saat runtime maupun build.
