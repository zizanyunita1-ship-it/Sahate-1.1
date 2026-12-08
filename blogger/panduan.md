# Panduan Instalasi SAHATE di Blogger

Panduan ini menjelaskan cara memasang **SAHATE** di Blogger dan menghubungkannya ke
**Google Apps Script + Google Sheets** sebagai database.

---

## 1. Isi Paket

| Berkas | Fungsi |
|---|---|
| `sahate-blogger.html` | Frontend lengkap dalam satu berkas (HTML + CSS + JS + logo), dengan environment produksi dan uji coba. |
| `Code.gs` | Backend Google Apps Script: API `ping`, `load`, `save` dan penyimpanan ke Google Sheets. |
| `panduan.md` | Dokumen ini. |

Ringkasan cara kerja:

```
Pengguna → halaman Blogger (sahate-blogger.html)
               │  Uji coba     : data dummy di localStorage / sheet uji coba
               │  Produksi     : JSONP load + POST save ke sheet produksi
              ▼
        Web App Apps Script (Code.gs)
              ▼
         Google Sheets (sheet produksi dan sheet uji coba yang terpisah)
```

Seluruh database disimpan sebagai satu JSON yang dipecah menjadi beberapa sel
(maksimal 40.000 karakter per sel).

---

## 2. Prasyarat

- Akun Google.
- Blog di Blogger.
- Google Spreadsheet (gratis).
- Peramban modern (Chrome, Edge, Firefox, atau Safari terbaru).
- Koneksi internet untuk Mode Live.

---

## 3. Menyiapkan Backend (Google Apps Script)

### Langkah 3.1 — Buat Spreadsheet

1. Buka [sheets.google.com](https://sheets.google.com) dan buat spreadsheet baru.
2. Beri nama, misalnya **SAHATE Database**.
3. Tidak perlu membuat sheet manual; `setup()` akan membuatnya.

### Langkah 3.2 — Buka Apps Script

1. Dari spreadsheet, klik menu **Extensions → Apps Script**.
2. Editor Apps Script akan terbuka dengan berkas `Code.gs` kosong.

### Langkah 3.3 — Tempel kode backend

1. Hapus seluruh isi `Code.gs` di editor.
2. Buka berkas `Code.gs` dari paket ini, salin **seluruh isinya**, lalu tempel.
3. Ubah baris token:

```js
var CFG = {
  TOKEN: 'sahate-2026',   // ganti dengan token rahasia Anda
  ...
};
```

Gunakan token yang sulit ditebak, misalnya `sahate-2026-ubah-ini-9f3k`.
Token yang sama nanti dimasukkan ke aplikasi.

4. Simpan dengan **Ctrl+S** (atau ikon simpan).

### Langkah 3.4 — Jalankan setup()

1. Pada bagian atas editor, pilih fungsi **`setup`** dari dropdown.
2. Klik **Run**.
3. Saat diminta izin:
   - **Review permissions** → pilih akun Google Anda.
   - Jika muncul “Google hasn’t verified this app”, klik **Advanced** →
     **Go to (nama project) (unsafe)** → **Allow**.
4. Buka kembali spreadsheet. Akan muncul empat sheet:
    - **Data_Produksi** dan **Meta_Produksi** — hanya data pasien asli.
    - **Data_Uji_Coba** dan **Meta_Uji_Coba** — hanya data pengujian.
5. Jika berhasil, log akan menampilkan “SAHATE siap…”.

> `setup()` hanya perlu dijalankan sekali. Menjalankannya lagi tidak menghapus data,
> tetapi mereset nomor revisi.

### Langkah 3.5 — Deploy sebagai Web App

1. Klik **Deploy → New deployment**.
2. Klik ikon gerigi di sebelah “Select type” → pilih **Web app**.
3. Isi:
   - **Description**: `SAHATE API v1`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
4. Klik **Deploy**.
5. Salin **Web app URL**. Bentuknya:

```
https://script.google.com/macros/s/AKfycb.../exec
```

URL harus berakhiran **`/exec`** (bukan `/dev`).

> Setiap kali `Code.gs` diubah, buka **Deploy → Manage deployments → Edit (ikon pensil)
> → Version: New version → Deploy** agar perubahan aktif.

### Langkah 3.6 — Uji backend dari peramban

Buka alamat berikut (ganti URL dan token):

```
https://script.google.com/macros/s/XXXX/exec?action=ping&token=TOKEN_ANDA
```

Jika berhasil, muncul JSON seperti:

```json
{"ok":true,"app":"SAHATE","revision":0,"updatedAt":null,"time":"..."}
```

Jika muncul “Token API tidak valid”, periksa `TOKEN` di `Code.gs` dan parameter `token`.
Jika muncul halaman login Google, berarti akses Web App belum diset **Anyone**.

---

## 4. Menjalankan Mode Uji Coba

1. Buka `sahate-blogger.html` dengan klik dua kali (tanpa server).
2. Untuk file Blogger, ubah konfigurasi menjadi `environment: 'trial'` dan
   `isPreview: true`, lalu buka ulang halaman. Aplikasi menampilkan tanda besar
   **MODE UJI COBA**.
3. Aplikasi memakai data contoh di wadah lokal uji coba.
4. Masuk dengan akun demo:

| Peran | Username | Kata Sandi |
|---|---|---|
| Pasien | `pasien` | `pasien123` |
| Kader | `kader` | `kader123` |
| Perawat | `perawat` | `perawat123` |

5. Di halaman beranda ada status **Mode Uji Coba** dan tombol
   **Hubungkan Database**.
6. Data uji coba lokal disimpan di `localStorage` dengan kunci khusus uji coba.
   Tombol **Muat ulang data contoh** hanya tersedia di mode ini.

> Anda bisa mengubah data, mencatat tekanan darah, mengisi skrining, dan lain-lain
> tanpa backend. Semua perubahan hanya tersimpan di perangkat.

### Mengatur lagu (opsional)

Build Blogger sudah menyertakan loop lagu SAHATE dalam
`assets/lagu-sahate-blogger.m4a`, sehingga hasil `sahate-blogger.html` dan
`snippet-blogger.txt` dapat langsung memutar lagu tanpa URL eksternal. Peramban
tetap memerlukan interaksi pertama pengguna sebelum audio diputar.

Jika ingin memakai lagu lain, Blogger tidak menyimpan berkas audio, jadi audio
harus di-host terpisah dan memiliki **URL langsung** ke berkas (bukan halaman
unduhan).

Pilihan hosting:

- GitHub Pages / repository publik (raw file).
- Netlify, Cloudflare Pages, atau hosting statis lain.
- Google Drive **hanya jika** tautan langsungnya benar-benar memutar audio.
  Untuk berkas besar, Drive sering menampilkan halaman konfirmasi, sehingga tidak
  cocok sebagai `<audio>`.

Setelah mendapat URL langsung (berakhiran `.mp3`), buka **Koneksi Database** di
aplikasi, isi kolom **URL Lagu MP3**, lalu simpan. Tombol musik akan muncul dan
lagu diputar berulang setelah interaksi pertama pengguna.

Jika kolom lagu dikosongkan, tombol musik otomatis disembunyikan.

### Sumber edukasi dan infografis

Artikel edukasi menampilkan sumber yang tercantum pada dokumen rancangan
(WHO, Kemenkes RI, dan AHA). Tab **Infografis** juga memuat poster yang
diekstrak dari dokumen rancangan dan ikut disematkan saat build.

---

## 5. Memasang Frontend di Blogger

### Cara A — Halaman Blogger (disarankan)

1. Buka dashboard Blogger → **Pages** → **New page**.
2. Beri judul, misalnya `SAHATE`.
3. Ubah editor ke **HTML view** (bukan Compose).
   - Di editor Blogger lama: tab **HTML**.
   - Di editor baru: ikon `<>` / **HTML view**.
4. Buka `sahate-blogger.html` dengan editor teks (Notepad++, VS Code, atau Notepad).
5. Salin bagian dari penanda:

```
<!-- ======================= SAHATE:START ======================= -->
   ... seluruh isi aplikasi ...
<!-- ======================== SAHATE:END ========================= -->
```

Anda juga boleh menyalin **seluruh isi berkas** (termasuk `<!DOCTYPE html>`);
Blogger akan mengabaikan tag dokumen yang tidak diperlukan.

6. Tempel di editor HTML Blogger.
7. Klik **Publish**.
8. Buka halaman tersebut melalui **View**.
9. Tambahkan tautan halaman ke menu blog bila perlu.

Aplikasi memakai lapisan **full-screen** dengan `z-index` sangat tinggi, sehingga
header, sidebar, dan footer tema Blogger tertutup sepenuhnya. Halaman terasa seperti
aplikasi mandiri.

**Penting:**

- Jangan berpindah ke **Compose** setelah menempel kode; editor Compose dapat
  mengubah/menghapus tag `<script>` dan `<style>`.
- Jika perlu mengedit lagi, kembali ke **HTML view**.
- Simpan salinan `sahate-blogger.html` sebagai cadangan.
- Jika tema menampilkan judul halaman di belakang aplikasi, tidak masalah karena
  tertutup overlay. Untuk hasil terbaik, pilih tata letak halaman **full width**
  atau sembunyikan judul halaman lewat pengaturan tema.

### Cara B — Gadget HTML/JavaScript (alternatif)

1. Blogger → **Layout** → **Add a Gadget**.
2. Pilih **HTML/JavaScript**.
3. Tempel isi yang sama (dari `SAHATE:START` sampai `SAHATE:END`).
4. Simpan.
5. Buka blog; overlay akan menutupi seluruh tampilan termasuk gadget itu sendiri.

Cara A lebih rapi karena aplikasi punya URL halaman sendiri.

### Jika paste ditolak atau terpotong

- Pastikan memakai **HTML view**, bukan Compose.
- Coba salin hanya bagian di antara penanda `SAHATE:START` dan `SAHATE:END`.
- Jika editor terasa berat karena berkas ±629 KB, gunakan Cara B (gadget) atau
  kompres/minify CSS/JS terlebih dahulu.
- Jangan mengunggah `index.html` lama; gunakan `sahate-blogger.html` ini.

---

## 6. Menghubungkan Aplikasi ke Backend

1. Buka halaman SAHATE di Blogger.
2. Di beranda, klik **Hubungkan Database** (atau tombol **Preview** di bilah atas
   setelah masuk, atau **Koneksi Database** di menu samping/drawer).
3. Isi:
   - **URL Web App Apps Script** → URL yang berakhiran `/exec`.
   - **Token API** → sama dengan `TOKEN` di `Code.gs`.
   - **URL Lagu MP3** → opsional.
4. Klik **Tes Koneksi**. Jika berhasil, muncul revisi dan waktu pembaruan.
5. Klik **Simpan & Hubungkan**.
6. Status berubah menjadi **Database produksi terhubung** atau
   **Database uji coba terhubung**, sesuai konfigurasi.
7. Lakukan perubahan (mis. tambah tekanan darah). Tunggu ±2 detik.
8. Buka spreadsheet → sheet **Data_Produksi** atau **Data_Uji_Coba**;
   akan ada baris berisi potongan JSON.
9. Buka aplikasi di perangkat/browser lain dengan URL yang sama, masuk, dan data
   akan dimuat dari server.

### Mengubah pengaturan kemudian

- Klik **Koneksi Database** di bilah atas/sidebar, atau
- **Koneksi Database** di sidebar (desktop) / menu drawer (ponsel), atau
- Status **Mode Uji Coba / Database terhubung** di beranda.

### Mode uji coba dengan Google Sheets

Untuk menyimpan data uji coba ke Google Sheets, gunakan konfigurasi
`environment: 'trial'` dan `isPreview: false`. Aplikasi akan memakai sheet
**Data_Uji_Coba** dan **Meta_Uji_Coba**, bukan sheet produksi. Tombol untuk kembali
ke penyimpanan lokal hanya tersedia di mode uji coba.

> Jangan mengubah `environment` menjadi `production` untuk pengujian. Nilai
> `production` selalu menunjuk ke wadah pasien asli.

---

## 7. Konfigurasi Aplikasi di Dalam Berkas

Di bagian **paling atas** `sahate-blogger.html` / `snippet-blogger.txt`, tepat setelah
penanda `SAHATE:START`, ada blok **KONFIGURASI APLIKASI**:

```js
/* Default wajib produksi. Gunakan trial hanya untuk pengujian. */
window.SAHATE_GAS = {
  environment: 'production', // 'production' atau 'trial'
  isPreview: false,    // true = lokal uji coba, false = memakai GAS + Sheets
  apiUrl: 'https://script.google.com/macros/s/XXXX/exec',
  token: 'sahate-2026',
  musicUrl: ''         // URL MP3 langsung (opsional)
};
```

Aturannya sederhana:

| `environment` | `isPreview` | Hasil |
|---|---|---|
| `trial` | `true` | **Mode Uji Coba lokal** — data contoh, tanpa server. |
| `trial` | `false` | **Mode Uji Coba online** — memakai sheet `Data_Uji_Coba`. |
| `production` | `false` | **Mode Produksi** — memakai sheet `Data_Produksi`. |

- `apiUrl` wajib berakhiran **`/exec`** dan Web App harus di-deploy dengan akses
  **Anyone**.
- `token` harus sama persis dengan `CFG.TOKEN` di `Code.gs`.
- Jika produksi belum terhubung, aplikasi hanya memakai wadah lokal produksi
  yang kosong; data contoh tidak dibuat dan tidak dikirim.
- `musicUrl` opsional; kosongkan bila tidak memakai lagu.

Nilai dari blok berkas **diutamakan**. Dialog **Koneksi Database** tetap bisa
dipakai untuk mengubah URL/token/lagu pada perangkat itu; pengaturannya disimpan di
`localStorage` terpisah untuk produksi dan uji coba.

---

## 8. Akun Demo (Mode Uji Coba Saja)

| Peran | Username | Kata Sandi | Nama |
|---|---|---|---|
| Pasien | `pasien` | `pasien123` | Siti Aminah |
| Kader | `kader` | `kader123` | Rina Kurnia |
| Perawat | `perawat` | `perawat123` | Ns. Dedi Pratama |

Akun demo hanya dibuat saat `environment: 'trial'`. Pada produksi, panel akun demo
dan tombol reset data contoh disembunyikan. Buat akun pasien nyata lewat tombol
**Daftar** setelah koneksi produksi berhasil.

---

## 9. Struktur API

### `GET ?action=ping&token=...`

Mengecek koneksi dan revisi.

```json
{ "ok": true, "app": "SAHATE", "revision": 12, "updatedAt": "2026-12-03T08:00:00.000Z" }
```

### `GET ?action=load&token=...&callback=namaCallback`

Memuat seluruh database. Jika `callback` diisi, respons dibungkus JSONP
(`namaCallback({...})`) agar tidak terkena batasan CORS.

```json
{ "ok": true, "db": { "users": [], "patients": [], "...": [] }, "revision": 12, "updatedAt": "..." }
```

### `POST` (body JSON, `Content-Type: text/plain`)

```json
{
  "action": "save",
  "token": "TOKEN_ANDA",
  "db": { "users": [], "patients": [], "...": [] },
  "baseRevision": 12,
  "client": "c_abc123"
}
```

Respons:

```json
{ "ok": true, "revision": 13, "updatedAt": "2026-12-03T08:01:00.000Z" }
```

Catatan:

- `baseRevision` dikirim untuk informasi/audit; penyimpanan bersifat
  **last-write-wins** (tulisan terakhir menang).
- Aplikasi mengirim ulang tanpa membaca respons jika peramban memblokir CORS
  (`mode: no-cors`). Penulisan tetap diproses oleh Apps Script.

---

## 10. Keamanan dan Batasan

Ini adalah **prototipe** yang cocok untuk demo, tugas, atau pilot terbatas.

- **Token API terlihat di HTML publik.** Token hanya penghalang sederhana, bukan
  autentikasi kuat. Jangan gunakan untuk data medis nyata tanpa pengamanan tambahan.
- **Kata sandi** disimpan sebagai hash sederhana non-kriptografis di database JSON.
  Untuk produksi, gunakan autentikasi server yang layak (mis. Firebase Auth,
  Supabase, atau backend khusus).
- **Satu database bersama.** Semua peran membaca/menulis JSON yang sama.
  Hindari mengedit bersamaan dari banyak perangkat; tulisan terakhir menang.
- **Kuota Google.** Apps Script dan Google Sheets memiliki kuota harian. Untuk
  pengguna banyak, pertimbangkan database sungguhan.
- **Privasi.** Jangan memasukkan data pasien nyata tanpa persetujuan, kewajiban
  kerahasiaan, dan kepatuhan regulasi yang berlaku.
- **Berkas audio** di-host di pihak ketiga; pastikan Anda memiliki hak penggunaan.

---

## 11. Pemecahan Masalah

| Gejala | Penyebab & solusi |
|---|---|
| “Token API tidak valid” | `TOKEN` di `Code.gs` berbeda dengan yang di aplikasi. Samakan keduanya, lalu deploy versi baru. |
| “Gagal memuat database” | Web App belum di-deploy dengan akses **Anyone**, URL salah, atau bukan `/exec`. Uji dengan `?action=ping`. |
| Tes koneksi berhasil, simpan gagal | CORS pembacaan respons diblokir; aplikasi otomatis mengirim ulang. Tunggu ±2 detik lalu muat ulang. Pastikan deployment versi terbaru. |
| Data tidak muncul di perangkat lain | Pastikan environment dan token benar, lalu tunggu sinkronisasi. Produksi memakai **Data_Produksi/Meta_Produksi**; uji coba memakai **Data_Uji_Coba/Meta_Uji_Coba**. |
| Data kembali ke versi lama | Dua perangkat menulis bersamaan (last-write-wins). Muat ulang halaman sebelum mengedit. |
| Perubahan `Code.gs` tidak aktif | Deploy ulang: **Manage deployments → Edit → New version → Deploy**. |
| Halaman Blogger menampilkan header/footer tema | Overlay tidak termuat. Pastikan skrip tidak dihapus (gunakan HTML view/gadget), lalu refresh keras (Ctrl+F5). |
| Tampilan menempel di tengah/terpotong | Ada CSS tema dengan `transform` pada elemen induk. Cara termudah: pasang lewat **Pages** (Cara A) atau sembunyikan header/sidebar tema. |
| Lagu tidak berbunyi | URL bukan tautan langsung MP3, atau peramban memblokir autoplay. Klik sekali di halaman, lalu tekan tombol musik. Cek volume. |
| Tombol musik tidak ada | `musicUrl` kosong. Isi URL MP3 di dialog Koneksi Database. |
| Ingin mengosongkan database produksi | Cadangkan dulu, lalu jalankan `resetDatabase()` di Apps Script. |
| Ingin mengosongkan database uji coba | Jalankan `resetTrialDatabase()` di Apps Script. |
| Ingin kembali ke data demo | Pastikan **MODE UJI COBA**, lalu buka Koneksi Database → **Muat ulang data contoh**. |

---

## 12. Daftar Uji Setelah Instalasi

- [ ] Halaman Blogger terbuka penuh tanpa header/footer tema.
- [ ] Saat uji coba, banner **MODE UJI COBA** terlihat.
- [ ] Login `pasien / pasien123` berhasil.
- [ ] Dashboard, monitoring TD, skrining, edukasi, profil terbuka.
- [ ] Login `kader / kader123` dan `perawat / perawat123` berhasil.
- [ ] **Tes Koneksi** menampilkan revisi.
- [ ] **Simpan & Hubungkan** berhasil; status menjadi “Database terhubung”.
- [ ] Tambah tekanan darah → tunggu 2 detik → sheet yang sesuai environment terisi.
- [ ] Buka di perangkat lain → data yang sama muncul.
- [ ] Ekspor CSV dan cetak laporan berfungsi.
- [ ] Lagu (jika diisi) berbunyi dan dapat dimatikan.
- [ ] Pada produksi, banner uji coba dan tombol reset demo tidak terlihat.

---

## 13. Perawatan

- **Mengubah frontend:** edit `sahate-blogger.html` langsung, atau ubah sumber di
  folder aplikasi lalu jalankan `blogger/_build/build.ps1` untuk membangun ulang.
- **Mengubah backend:** edit `Code.gs` di Apps Script, simpan, lalu deploy versi baru.
- **Cadangan:** unduh sheet **Data_Produksi** secara berkala (File → Download → CSV/XLSX),
  dan simpan salinan `sahate-blogger.html`.
- **Reset total produksi:** kosongkan sheet **Data_Produksi**, jalankan
  `resetDatabase()`. Untuk uji coba gunakan `resetTrialDatabase()`,
  lalu muat ulang aplikasi.

---

## 14. Lisensi dan Kredit

Aplikasi SAHATE dibuat untuk pendampingan hipertensi di komunitas.
Logo dan konten edukasi berasal dari dokumen desain SAHATE.
Lagu latar adalah berkas yang disediakan pengguna; pastikan hak penggunaannya.
### Sinkronisasi pasien ke dashboard petugas

Pada Mode Live, login pasien dan pengiriman data kesehatan, tekanan darah,
skrining, obat, atau self-management otomatis mencatat aktivitas pasien ke
database. Dashboard kader dan perawat memuat ulang database secara otomatis
setiap 15 detik, serta menyediakan tombol **Segarkan data** pada daftar pasien.
Daftar pasien menampilkan status **Sudah login**, **Menunggu verifikasi**, atau
**Belum masuk**, waktu aktivitas terakhir, pencarian, filter status, dan detail
pasien. Pasien hanya dapat mengakses data miliknya sendiri; petugas hanya dapat
melihat pasien dalam cakupan binaannya.

Video edukasi garam, video **Aktif Bergerak, Jantung Lebih Sehat**, dan video
**Fitur Obat & Kepatuhan** yang
disematkan hanya tersedia untuk role **Pasien** pada menu
**Edukasi → Video Animasi**. Video animasi bawaan sebelumnya sudah dihapus dari
tampilan fitur tersebut.
