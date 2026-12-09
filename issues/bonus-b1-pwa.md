# [Fase Bonus B1] Konversi ke Aplikasi PWA (Install ke HP & Desktop + Mode Offline)

**Labels:** `bonus`, `pwa`, `offline`, `feature`  
**Nama Branch Wajib:** `bonus-b1-pwa`  
**Target PR:** `main`  
**Estimasi Waktu:** 45–60 menit  
**Prasyarat:** PR #52 (`bonus-flashcard-hafalan`) sudah ter-merge ke `main`

---

## Deskripsi
Mengonversi web **AR Organ Tubuh** menjadi **Progressive Web App (PWA)** penuh sesuai Bonus **B1** di `PLAN.md` (100% gratis, tanpa API/layanan berbayar):
- Bisa di-**Install langsung ke Layar Utama HP Android, iPhone, maupun Desktop Windows/Mac** dan berjalan dalam mode `standalone` (layar penuh tanpa address bar browser layaknya aplikasi asli).
- Bekerja secara **Offline** lewat Service Worker (`sw.js`) yang men-cache *app shell* (HTML, CSS, JS, poster `.webp`) serta men-cache otomatis model 3D `.glb`, audio narasi `.mp3`, dan `<model-viewer>` CDN saat dibuka.
- Dilengkapi tombol **"Pasang Aplikasi" / "Install App"** di beranda (`index.html`) dan status bar adaptif (`<meta name="theme-color">`) mengikuti 3 mode tema (**Terang / Sepia / Gelap**).
- Memenuhi standar lengkap `manifest.json` (ikon 192px, 512px, maskable, shortcuts) sehingga siap dikonversi menjadi file `.apk` Android gratis kapan saja via **PWABuilder.com**.

---

## Poin Perubahan Utama

### 1. Generate Ikon Aplikasi PNG (`img/`)
Buat 3 file ikon PNG tajam yang seragam dengan desain `img/favicon.svg` (latar gradien biru-teal `#2563eb` → `#0d9488` dengan ikon anatomi bersih, **tanpa** meninggalkan skrip generator sementara di dalam repo):
- `img/icon-192.png` (`192×192` px)
- `img/icon-512.png` (`512×512` px)
- `img/apple-touch-icon.png` (`180×180` px untuk iOS Home Screen)

### 2. Lengkapi `manifest.json`
Isi `manifest.json` di root repo dengan format JSON valid:
- `id`: `"/"`
- `name`: `"AR Organ Tubuh — Edukasi Anatomi 3D"`
- `short_name`: `"AR Organ"`
- `description`: `"Media edukasi anatomi organ tubuh manusia interaktif dalam 3D, Augmented Reality (AR), simulasi fisiologi, flashcard, glosarium, dan kuis."`
- `start_url`: `"/"`
- `scope`: `"/"`
- `display`: `"standalone"`
- `orientation`: `"portrait-primary"`
- `background_color`: `"#f1f5f9"`
- `theme_color`: `"#2563eb"`
- `lang`: `"id"`
- `categories`: `["education", "medical"]`
- `icons`:
  - `img/icon-192.png` (`192x192`, `image/png`, `purpose: "any"`)
  - `img/icon-512.png` (`512x512`, `image/png`, `purpose: "any"`)
  - `img/icon-512.png` (`512x512`, `image/png`, `purpose: "maskable"`)
- `shortcuts`: pintasan cepat ke `quiz.html`, `flashcard.html`, `glossary.html`, dan `compare.html`.

### 3. Implementasi Service Worker (`sw.js`)
Isi `sw.js` di root repo (patuhi Standar Kode `PLAN.md`: `const`/`let`, 0 `var`, 0 `console.log`):
- `const CACHE_NAME = "ar-organ-v1";`
- `const CORE_ASSETS = [...]` mencakup:
  - `/`, `/index.html`, `/organ.html`, `/compare.html`, `/quiz.html`, `/glossary.html`, `/flashcard.html`, `/404.html`
  - `/manifest.json`, `/css/style.css`
  - `/js/data.js`, `/js/i18n.js`, `/js/app.js`, `/js/viewer.js`, `/js/compare.js`, `/js/quiz.js`, `/js/glossary.js`, `/js/flashcard.js`
  - `/img/favicon.svg`, `/img/icon-192.png`, `/img/icon-512.png`, `/img/apple-touch-icon.png`
  - `/img/jantung.webp`, `/img/paru-paru.webp`, `/img/otak.webp`, `/img/lambung.webp`, `/img/ginjal.webp`, `/img/hati.webp`
- Event `install`: pre-cache `CORE_ASSETS` lalu panggil `self.skipWaiting()`.
- Event `activate`: hapus semua cache lama yang namanya !== `CACHE_NAME`, lalu panggil `self.clients.claim()`.
- Event `fetch`:
  - Hanya tangani method `GET`.
  - Izinkan origin sendiri (`url.origin === self.location.origin`) dan CDN `model-viewer` (`url.hostname === "ajax.googleapis.com"`).
  - Untuk navigasi (`event.request.mode === "navigate"`): **Network-First with Cache Fallback** (saat online ambil terbaru & simpan ke cache jika `response.status === 200`; saat offline ambil dari cache `event.request`, jika tidak ada fallback ke `caches.match("/index.html")`).
  - Untuk aset statis (`/models/*`, `/audio/*`, `/img/*`, `/css/*`, `/js/*`, dan CDN `model-viewer`): **Cache-First with Network Fill** — **WAJIB** cek `response && response.status === 200` (jangan pernah `cache.put()` status `206 Partial Content` dari Range request MP3 agar tidak error!).

### 4. Meta Tag PWA di Seluruh 7 Halaman HTML
Tambahkan tag berikut di `<head>` seluruh 7 file HTML (`index.html`, `organ.html`, `compare.html`, `quiz.html`, `glossary.html`, `flashcard.html`, `404.html`):
```html
  <meta name="theme-color" content="#2563eb">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <meta name="apple-mobile-web-app-title" content="AR Organ">
  <link rel="manifest" href="manifest.json">
  <link rel="apple-touch-icon" href="img/apple-touch-icon.png">
```
- Pada `index.html`, tambahkan tombol install aplikasi di `.nav-actions` (awalnya `hidden`, akan dimunculkan otomatis oleh JS saat event `beforeinstallprompt` tersedia):
  ```html
  <button id="btn-install-app" class="btn-install" type="button" data-i18n="navInstallApp" hidden>Pasang App</button>
  ```

### 5. Registrasi Service Worker, Tombol Install & Dynamic Theme Color (`js/data.js`, `js/i18n.js`, `css/style.css`, `_headers`)
- Di `js/data.js`:
  - Perbarui `applyTheme(theme)` agar ikut memperbarui `<meta name="theme-color">` (`#2563eb` saat `light`, `#f4ecdc` saat `sepia`, `#0b1120` saat `dark`).
  - Tambahkan `initPwa()`:
    - Daftarkan Service Worker `navigator.serviceWorker.register("sw.js")` pada `window.addEventListener("load", ...)` (hanya jika `"serviceWorker" in navigator` dan `location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1"`).
    - Tangani `beforeinstallprompt`: simpan event ke `deferredInstallPrompt`, tampilkan `#btn-install-app` (`hidden = false`).
    - Saat `#btn-install-app` diklik: panggil `deferredInstallPrompt.prompt()`, tunggu `userChoice`, lalu bersihkan prompt dan sembunyikan tombol jika diterima.
    - Tangani `appinstalled`: sembunyikan `#btn-install-app` dan reset `deferredInstallPrompt = null`.
- Di `js/i18n.js`:
  - Tambahkan kunci terjemahan 1:1 di `I18N.id` dan `I18N.en`:
    - `navInstallApp`: `"Pasang App"` / `"Install App"`
    - `navInstallAria`: `"Pasang AR Organ Tubuh sebagai aplikasi"` / `"Install AR Human Organs as an app"`
- Di `css/style.css`:
  - Tambahkan gaya `.btn-install` yang rapi, kontras WCAG AA, dan serasi dengan `.btn-quiz` / `.btn-ghost` di semua 3 mode tema.
- Di `_headers`:
  - Tambahkan aturan `Cache-Control: no-cache` untuk `/sw.js` dan `/manifest.json` agar pembaruan versi aplikasi selalu cepat terdeteksi browser.

---

## Alur Git & Pull Request (Wajib)
1. Checkout branch baru dari `main`:
   ```bash
   git checkout main && git pull
   git checkout -b bonus-b1-pwa
   ```
2. Kerjakan seluruh file cakupan (`manifest.json`, `sw.js`, `img/icon-192.png`, `img/icon-512.png`, `img/apple-touch-icon.png`, `js/data.js`, `js/i18n.js`, `css/style.css`, `_headers`, 7 file HTML, dan `issues/bonus-b1-pwa.md`).
3. Validasi:
   - Validasi JSON `manifest.json` (`JSON.parse`).
   - Validasi sintaks seluruh 9 file JS (8 file di `js/` + `sw.js`) dengan `node --check`.
   - Pastikan seluruh kunci `I18N.id` & `I18N.en` cocok 1:1, 0 JS `var`, 0 `console.log`, dan 3 file ikon PNG valid (`192x192`, `512x512`, `180x180`).
4. Commit (termasuk `issues/bonus-b1-pwa.md`), push ke branch `bonus-b1-pwa`, dan buat Pull Request ke `main` (sertakan `Closes #<nomor-issue>`).
5. **STOP — Jangan merge sendiri!** Tunggu review dari **Model Reviewer**.

---

## Acceptance Criteria (Untuk Diperiksa Model Reviewer)
- [ ] `manifest.json` valid JSON dengan `name`, `short_name`, `start_url`, `display: "standalone"`, `theme_color`, `background_color`, `shortcuts`, dan 3 ikon PNG valid (`img/icon-192.png` 192×192, `img/icon-512.png` 512×512, `img/apple-touch-icon.png` 180×180).
- [ ] `sw.js` men-cache seluruh *app shell* saat `install`, membersihkan cache lama saat `activate`, memakai Network-First untuk navigasi HTML, dan Cache-First untuk aset statis (`.glb`, `.mp3`, `.webp`, `.css`, `.js`, CDN `model-viewer`) dengan guard `response.status === 200` (aman dari error `206 Partial Content`).
- [ ] Seluruh 7 halaman HTML memiliki `<link rel="manifest">`, `<meta name="theme-color">`, dan meta Apple Web App; `index.html` memiliki `#btn-install-app`.
- [ ] `js/data.js` mendaftarkan `sw.js`, menangani `beforeinstallprompt` & `appinstalled`, serta menyelaraskan `<meta name="theme-color">` pada 3 mode tema.
- [ ] `_headers` menambahkan `Cache-Control: no-cache` untuk `/sw.js` dan `/manifest.json`.
- [ ] Seluruh 9 file JS lolos `node --check`, seluruh kunci `I18N.id` & `I18N.en` cocok 1:1, 0 JS `var`, 0 `console.log`, dan tidak ada skrip sementara di repo.
