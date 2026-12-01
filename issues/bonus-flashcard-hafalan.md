# [Fase Bonus] Mode Flashcard Hafalan Interaktif (Kartu Bolak-Balik 3D Flip — ID / EN)

**Labels:** `bonus`, `feature`, `education`, `ux`  
**Nama Branch Wajib:** `bonus-flashcard-hafalan`  
**Target PR:** `main`  
**Estimasi Waktu:** 60–75 menit  
**Prasyarat:** PR #50 (`bonus-suara-bacakan-natural`) sudah ter-merge ke `main`

---

## Deskripsi
Menambahkan halaman latihan hafalan interaktif **`flashcard.html`** bergaya **kartu bolak-balik (*3D CSS flip*)** yang menggabungkan seluruh **24 bagian anatomi 3D** (`ORGANS[*].hotspots`) dan **24 istilah medis** (`GLOSSARY`) — total **48 kartu belajar** — tanpa hardcode data di HTML dan 100% gratis tanpa API berbayar.

Pengguna dapat membalik kartu untuk menguji ingatan, mendengarkan pengucapan suara natural (MP3 untuk istilah glosarium & fallback pintar untuk bagian anatomi melalui `createNarrationPlayer()`), menandai kartu sebagai **"Sudah Hafal"** atau **"Ulangi Lagi"** (mini *spaced repetition*), mengacak urutan kartu, serta melacak progres hafalan secara otomatis di `localStorage`.

---

## Poin Perubahan Utama

### 1. Halaman Baru `flashcard.html`
- Struktur konsisten dengan `glossary.html` & `quiz.html`:
  - `<head>` lengkap dengan meta SEO/OG, favicon, **skrip inline anti-FOUC 3 mode tema (`dark` / `sepia` / `light`)**, dan `css/style.css`.
  - `<header class="site-header">` berisi tombol kembali ke `index.html`, nama brand (`brandFlashcard`), `#lang-toggle`, dan `#theme-toggle`.
  - `<main class="container flashcard-main">`:
    - Hero ringkas `.flashcard-hero` (judul `<h1>` + deskripsi singkat + statistik hafalan total `#fc-mastered-badge`).
    - Baris kontrol filter `.flashcard-controls`:
      - Pilihan kategori dek (`role="group"`): **Semua (48)**, **Bagian Anatomi (24)**, **Istilah Glosarium (24)**.
      - Dropdown/select filter organ `#fc-organ-select` (Semua Organ + 6 organ yang dirender dinamis oleh JS, mendukung `?organ=<id>`).
      - Tombol `#fc-shuffle` (**Acak**) dan `#fc-reset-progress` (**Reset Hafalan**).
    - Progress bar sesi `.flashcard-progress-wrap` (`#fc-progress-text`, `#fc-session-stats`, `.quiz-bar` + `#fc-bar-fill`).
    - Area kartu 3D `.flashcard-stage` (`#fc-stage`):
      - Elemen kartu interaktif `#fc-card` (`.flashcard-card` dengan `.flashcard-inner`, `.flashcard-face.flashcard-front`, `.flashcard-face.flashcard-back`):
        - **Sisi Depan (`.flashcard-front`):** Badge organ + badge kategori (Bagian 3D / Glosarium), judul/istilah utama (`#fc-front-term`), dan petunjuk klik/Space untuk membalik.
        - **Sisi Belakang (`.flashcard-back`):** Badge organ + judul istilah (`#fc-back-term`), penjelasan/definisi (`#fc-back-desc`), tombol `#fc-speak` (**Dengar** / **Berhenti** — memutar `audio/glossary/<id>-<lang>.mp3` untuk kartu glosarium atau fallback pintar `createNarrationPlayer()` untuk kartu hotspot), serta tautan `#fc-organ-link` ke `organ.html?id=<organId>`.
      - Pastikan tombol di dalam sisi belakang (`#fc-speak`, `#fc-organ-link`) menggunakan `e.stopPropagation()` agar klik tombol tidak ikut membalik kartu!
    - Baris tombol aksi `.flashcard-actions`:
      - `#fc-btn-repeat` (**Ulangi Lagi** — `←`)
      - `#fc-btn-flip` (**Balik Kartu** — `Space`)
      - `#fc-btn-known` (**Sudah Hafal** — `→`)
    - Panel selesai sesi `#fc-complete` (`hidden` saat bermain):
      - Menampilkan ringkasan berapa kartu **Sudah Hafal** dan berapa yang **Perlu Diulang**.
      - Tombol `#fc-review-again` (**Ulangi Kartu Belum Hafal**, otomatis `hidden` jika semua sudah hafal) dan `#fc-restart-deck` (**Ulangi Seluruh Dek**).
    - Petunjuk singkat pintasan keyboard `.flashcard-shortcuts`.
  - `<footer class="site-footer">` & urutan skrip: `js/data.js`, `js/i18n.js`, `js/flashcard.js`.
- **Dilarang hardcode data organ/istilah di HTML.**

### 2. Logika Interaktif `js/flashcard.js`
- Bangun daftar kartu dinamis dari `ORGANS` (24 hotspot dengan `cardKey: "hs:<organId>:<hotspotId>"`) dan `GLOSSARY` (24 istilah dengan `cardKey: "gl:<termId>"`).
- Penyimpanan progres hafalan:
  - Gunakan `localStorage` kunci `"ar-organ-flashcards-known"` (berisi array JSON `cardKey` yang sudah dihafal) dibungkus `try / catch` **plus state in-memory (`Set`)** agar tetap berjalan mulus saat `localStorage` diblokir!
- Filter & URL:
  - Dukung parameter URL `?organ=<organId>` saat halaman dimuat dan perbarui URL dengan `history.replaceState` berbasis `${location.pathname}` dalam `try / catch`.
- Sesi belajar & Mini Spaced Repetition:
  - Mengelola antrean kartu sesi (`sessionQueue`), daftar `knownInSession`, dan `repeatQueue` (kartu yang ditekan "Ulangi Lagi").
  - Tombol **Acak** memakai Fisher-Yates shuffle.
  - Pintasan keyboard (`Space` / `Enter` untuk balik kartu saat fokus tidak berada di `<select>`/`<button>`/`<a>`, `ArrowLeft` untuk Ulangi Lagi, `ArrowRight` untuk Sudah Hafal).
- Integrasi Audio Narasi:
  - Memakai `createNarrationPlayer()` dari `js/data.js`:
    - Untuk kartu glosarium: `audioSrc: "audio/glossary/${card.glossaryId}-${lang}.mp3"` dengan fallback teks.
    - Untuk kartu hotspot: `audioSrc: ""` (langsung pakai fallback smart voice `pickBestSpeechVoice` + `splitSpeechChunks`).
  - Hentikan audio otomatis saat berpindah kartu, ganti filter/dek, ganti bahasa (`ar-lang-change`), `pagehide`, dan `beforeunload`.
- Dukungan Dual Bahasa (`ar-lang-change`):
  - Perbarui seluruh teks kartu aktif, opsi dropdown organ, statistik, dan judul halaman tanpa mereset progres sesi!

### 3. Navigasi & Kunci Terjemahan (`index.html`, `glossary.html`, `js/i18n.js`)
- Tambahkan tautan navigasi `<a class="btn-ghost" href="flashcard.html" data-i18n="navFlashcard">Flashcard</a>` di `.nav-actions` pada `index.html`.
- Tambahkan kunci terjemahan baru yang cocok **1:1** antara `I18N.id` dan `I18N.en` di `js/i18n.js` untuk seluruh label UI halaman Flashcard (`navFlashcard`, `brandFlashcard`, `fcTitle`, `fcHeading`, `fcLead`, `fcMasteredTotal`, `fcDeckAll`, `fcDeckHotspot`, `fcDeckGlossary`, `fcOrganAll`, `fcOrganFilterAria`, `fcShuffle`, `fcResetProgress`, `fcProgress`, `fcSessionStats`, `fcTypeHotspot`, `fcTypeGlossary`, `fcFlipHint`, `fcFlipHintBack`, `fcBtnRepeat`, `fcBtnFlip`, `fcBtnKnown`, `fcSpeak`, `fcStop`, `fcOpenOrgan`, `fcCompleteTitle`, `fcCompleteSummary`, `fcCompletePerfect`, `fcReviewAgain`, `fcRestartDeck`, `fcShortcuts`, `fcCardAria`).

### 4. Styling Kartu 3D Flip & Responsif (`css/style.css`)
- Tambahkan styling khusus Flashcard yang harmonis dengan 3 mode tema (**Terang**, **Sepia**, **Gelap**) dan aksen warna organ (`[data-organ="..."]` + `--organ-accent`):
  - `.flashcard-stage` dengan `perspective: 1100px;`.
  - `.flashcard-inner` dengan `transform-style: preserve-3d; transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);` dan `.flashcard-card.is-flipped .flashcard-inner { transform: rotateY(180deg); }`.
  - `.flashcard-face` dengan `backface-visibility: hidden;` dan `.flashcard-back { transform: rotateY(180deg); }`.
  - Pastikan kontras WCAG AA di ketiga mode tema dan aman pada `@media (prefers-reduced-motion: reduce)`.
  - Responsif rapi pada lebar `360px`, `768px`, dan `1280px` tanpa *horizontal scroll*.

---

## Alur Git & Pull Request (Wajib)
1. Checkout branch baru dari `main`:
   ```bash
   git checkout main && git pull
   git checkout -b bonus-flashcard-hafalan
   ```
2. Kerjakan file cakupan (`flashcard.html`, `js/flashcard.js`, `js/i18n.js`, `css/style.css`, `index.html`, `issues/bonus-flashcard-hafalan.md`).
3. Validasi:
   - Jalankan `node --check` pada seluruh 8 file JS (`data.js`, `i18n.js`, `app.js`, `viewer.js`, `compare.js`, `quiz.js`, `glossary.js`, `flashcard.js`).
   - Pastikan seluruh kunci `I18N.id` dan `I18N.en` cocok 1:1.
   - Pastikan 0 JS `var`, 0 `console.log`, 0 hardcode data organ di HTML.
4. Commit (termasuk `issues/bonus-flashcard-hafalan.md`), push ke branch `bonus-flashcard-hafalan`, dan buat Pull Request ke `main` (sertakan `Closes #<nomor-issue>`).
5. **STOP — Jangan merge sendiri!** Tunggu review dari **Model Reviewer**.

---

## Acceptance Criteria (Untuk Diperiksa Model Reviewer)
- [ ] `flashcard.html` menampilkan 48 kartu dinamis (24 Bagian Anatomi + 24 Istilah Glosarium) dari `js/data.js` tanpa hardcode data di HTML, dilengkapi skrip anti-FOUC 3 mode tema.
- [ ] Animasi balik kartu 3D CSS flip, filter kategori (Semua / Bagian / Glosarium), filter organ (`?organ=<id>` + `history.replaceState` berbasis `${location.pathname}` dalam `try/catch`), acak kartu (Fisher-Yates), dan pintasan keyboard (`Space`, `←`, `→`) berjalan mulus.
- [ ] Progres "Sudah Hafal" tersimpan di `localStorage` (`ar-organ-flashcards-known` dengan `try/catch` + state in-memory) dan mode "Ulangi Kartu Belum Hafal" berfungsi saat sesi selesai.
- [ ] Tombol suara memakai `createNarrationPlayer()` (memutar MP3 natural untuk glosarium & fallback pintar untuk hotspot), tidak ikut membalik kartu saat diklik (`stopPropagation`), dan berhenti bersih saat ganti kartu/bahasa/`pagehide`/`beforeunload`.
- [ ] Mendukung Dual Bahasa (`ID / EN` dengan seluruh kunci 1:1 di `js/i18n.js`), 3 Mode Tema (`Terang`, `Sepia`, `Gelap`), `@media (prefers-reduced-motion: reduce)`, responsif (`360px`, `768px`, `1280px`), serta Standar Kode `PLAN.md` (0 JS `var`, 0 `console.log`).
