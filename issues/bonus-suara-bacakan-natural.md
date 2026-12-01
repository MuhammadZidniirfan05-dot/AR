# [Fase Bonus] Upgrade Suara Fitur "Bacakan" & Glosarium ke Audio Natural Berkualitas Penyiar (ID & EN) + Fallback Smart Voice

**Labels:** `bonus`, `audio`, `accessibility`, `ux`  
**Nama Branch Wajib:** `bonus-suara-bacakan-natural`  
**Target PR:** `main`  
**Estimasi Waktu:** 45–60 menit  
**Prasyarat:** PR #48 sudah ter-merge ke `main`

---

## Deskripsi
Mengganti suara bawaan browser (`speechSynthesis`) yang terdengar kaku/seperti robot pada fitur **Bacakan** (`organ.html`) dan **Dengar** (`glossary.html`) dengan **file audio MP3 suara natural berkualitas penyiar/guru** (Bahasa Indonesia & Bahasa Inggris) yang konsisten jernih di seluruh browser dan perangkat (Android, iPhone, Chrome, Edge, Safari, Firefox), dilengkapi **fallback otomatis ke Smart Web Speech Voice** jika audio tidak dapat dimuat.

Pilihan karakter suara narator (disetujui pengguna):
- **Bahasa Indonesia (`id`):** Perempuan ramah & jelas — **`id-ID-GadisNeural`** (`rate="-4%"`)
- **Bahasa Inggris (`en`):** Perempuan ramah & jelas — **`en-US-JennyNeural`** (`rate="-3%"`)

---

## Poin Perubahan Utama

### 1. Generate 60 File Audio MP3 Natural Statis (`audio/`)
Gunakan Python (`D:\laragon\bin\python\python-3.13\python.exe`) dengan paket `edge-tts` (instal jika belum ada; **jangan** commit skrip generator sementara ke repo — simpan skrip sementara di direktori scratch atau hapus setelah selesai):
- **Folder `audio/organs/` (12 file):**
  - Format nama: `audio/organs/<organId>-id.mp3` dan `audio/organs/<organId>-en.mp3`
  - Mencakup 6 organ: `jantung`, `paru-paru`, `otak`, `lambung`, `ginjal`, `hati`.
  - Teks narasi bersumber langsung dari data `ORGANS` di `js/data.js` dan prefiks terjemahan di `js/i18n.js` (nama organ, deskripsi, fungsi utama, fakta menarik, gangguan/penyakit umum, dan cara menjaga kesehatan) dengan tanda baca & jeda kalimat natural.
- **Folder `audio/glossary/` (48 file):**
  - Format nama: `audio/glossary/<termId>-id.mp3` dan `audio/glossary/<termId>-en.mp3`
  - Mencakup seluruh 24 istilah di `GLOSSARY` (`js/data.js`).
  - Teks narasi: `<istilah>. <definisi>` sesuai masing-masing bahasa (`id` & `en`).
- Pastikan seluruh 60 file MP3 berukuran > 0 byte, valid, ringan (~20 KB–300 KB per file), dan tidak ada yang terpotong/kosong.

### 2. Helper Pemutar Audio Natural + Fallback Smart Voice (`js/data.js`)
Tambahkan modul helper narasi terpusat di `js/data.js` agar dipakai bersama oleh `js/viewer.js` dan `js/glossary.js` tanpa duplikasi:
- `pickBestSpeechVoice(lang)`:
  - Memilih suara Web Speech terbaik sesuai bahasa (`id` / `en`) dengan urutan prioritas:
    1. Suara mengandung kata `"Natural"` atau `"Neural"` atau `"Online"` (misal `Microsoft Gadis Online (Natural)`, `Microsoft Jenny Online (Natural)`).
    2. Suara `"Google"` (`Google Bahasa Indonesia`, `Google US English`).
    3. Suara populer natural OS (`Damayanti`, `Samantha`, `Karen`, `Daniel`).
    4. Suara mana pun yang cocok awalan kode bahasanya (`id` / `en`).
- `splitSpeechChunks(text)`:
  - Memecah teks panjang menjadi potongan kalimat maksimal ~180 karakter agar suara fallback tidak terpotong di Chrome (bug ~15 detik pada long utterance).
- `createNarrationPlayer()` (atau `speakWithFallback`):
  - Menyediakan method `play({ audioSrc, fallbackText, lang, onEnd })`, `stop()`, dan `isPlaying()`.
  - Menggunakan `playbackToken` (penghitung sesi) untuk mencegah *race condition* ketika pengguna cepat menekan Berhenti lalu Putar lagi atau mengganti bahasa.
  - Alur pemutaran:
    1. Hentikan pemutaran sebelumnya (`stop()`).
    2. Jika `typeof Audio !== "undefined"` dan `audioSrc` tersedia, buat `new Audio(audioSrc)` (`preload = "auto"`) dan panggil `audio.play()`.
    3. Jika `audio` selesai (`ended`), panggil `onEnd()` hanya jika `token === playbackToken`.
    4. Jika terjadi `error` saat memuat file audio atau `audio.play()` reject (selain `AbortError` karena pengguna menekan stop), **otomatis fallback** ke `window.speechSynthesis` memakai `pickBestSpeechVoice(lang)` + `splitSpeechChunks(fallbackText)` dengan `rate = 0.96` & `pitch = 1.0`.
    5. Jika `stop()` dipanggil, hentikan `Audio` (`pause()`, `currentTime = 0`, bersihkan handler `onended`/`onerror`) **dan** batalkan `window.speechSynthesis.cancel()`.

### 3. Integrasi pada Halaman Detail Organ (`js/viewer.js`)
- Perbarui logika tombol `#btn-tts` di `js/viewer.js`:
  - Tombol `#btn-tts` tetap ditampilkan selama `typeof Audio !== "undefined" || "speechSynthesis" in window` (tidak lagi disembunyikan jika hanya `speechSynthesis` yang absen).
  - Saat diklik:
    - Jika sedang memutar, panggil `narrationPlayer.stop()` dan `resetTtsButton()`.
    - Jika tidak sedang memutar, tentukan bahasa aktif (`const lang = getCurrentLang() === "en" ? "en" : "id"`), path audio `audio/organs/${organ.id}-${lang}.mp3`, dan teks fallback dari `buildNarrationText()`, lalu panggil `narrationPlayer.play(...)`.
  - Pastikan perubahan bahasa (`ar-lang-change`), `pagehide`, dan `beforeunload` selalu memanggil `narrationPlayer.stop()` dan mereset tampilan tombol `#btn-tts`.

### 4. Integrasi pada Halaman Glosarium (`js/glossary.js`)
- Perbarui logika tombol `.glossary-speak-btn` di `js/glossary.js`:
  - `canSpeak` bernilai `true` selama `typeof Audio !== "undefined" || "speechSynthesis" in window`.
  - Saat diklik pada item glosarium:
    - Jika item yang sama sedang diputar, panggil `stopGlossarySpeech()`.
    - Jika item lain atau belum memutar, hentikan suara sebelumnya lalu putar `audio/glossary/${itemText.id}-${lang}.mp3` dengan fallback `${itemText.istilah}. ${itemText.definisi}`.
  - Pastikan perubahan bahasa (`ar-lang-change`), pencarian/filter yang me-render ulang kartu (jangan lupa hentikan suara jika kartu aktif hilang atau panggil `stopGlossarySpeech()`), `pagehide`, dan `beforeunload` menghentikan pemutaran dengan bersih.

### 5. Optimasi Cache Cloudflare Pages (`_headers`)
- Tambahkan aturan cache pada `_headers`:
  ```text
  /audio/*
    Cache-Control: public, max-age=31536000, immutable
  ```

---

## Alur Git & Pull Request (Wajib)
1. Checkout branch baru dari `main`:
   ```bash
   git checkout main && git pull
   git checkout -b bonus-suara-bacakan-natural
   ```
2. Generate seluruh 60 file MP3 natural di `audio/organs/` dan `audio/glossary/`, lalu perbarui `js/data.js`, `js/viewer.js`, `js/glossary.js`, dan `_headers`.
3. Validasi:
   - Pastikan tepat 12 file di `audio/organs/` dan 48 file di `audio/glossary/` (semua file MP3 non-kosong & valid).
   - Validasi sintaks seluruh 7 file JS dengan `node --check`.
   - Pastikan 0 JS `var`, 0 `console.log`, dan seluruh kunci `I18N.id` / `I18N.en` cocok 1:1.
4. Commit (termasuk `issues/bonus-suara-bacakan-natural.md` dan folder `audio/`), push ke branch `bonus-suara-bacakan-natural`, dan buat Pull Request ke `main` (sertakan `Closes #<nomor-issue>`).
5. **STOP — Jangan merge sendiri!** Tunggu review dari **Model Reviewer**.

---

## Acceptance Criteria (Untuk Diperiksa Model Reviewer)
- [ ] Terdapat 12 file audio MP3 valid di `audio/organs/<organId>-<id|en>.mp3` dan 48 file audio MP3 valid di `audio/glossary/<termId>-<id|en>.mp3` menggunakan suara natural `id-ID-GadisNeural` (ID) dan `en-US-JennyNeural` (EN), tanpa file skrip sementara tertinggal di repo.
- [ ] `js/data.js` menyediakan helper pemutar narasi terpusat dengan `<audio>` MP3 utama, proteksi *race condition* (`playbackToken`), serta fallback otomatis ke `speechSynthesis` dengan pemilihan suara pintar (`pickBestSpeechVoice`) dan pemecahan kalimat (`splitSpeechChunks`).
- [ ] `js/viewer.js` (`#btn-tts`) dan `js/glossary.js` (`.glossary-speak-btn`) memutar audio MP3 sesuai organ/istilah & bahasa aktif (`ID` / `EN`), dapat dijeda/dihentikan kapan saja, dan berhenti bersih saat ganti bahasa, `pagehide`, atau `beforeunload`.
- [ ] `_headers` menambahkan aturan cache `/audio/*`.
- [ ] Seluruh 7 file JS lolos `node --check`, 0 JS `var`, 0 `console.log`, dan mematuhi seluruh Standar Kode di `PLAN.md`.
