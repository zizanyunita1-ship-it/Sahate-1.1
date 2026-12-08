# SAHATE — Sadar Hipertensi dan Hidup Sehat

Aplikasi pendamping pengelolaan hipertensi untuk **Pasien**, **Kader**, dan **Perawat**.
Dibangun sebagai aplikasi web statis (HTML + CSS + JavaScript murni) tanpa proses build,
tanpa server, dan tanpa library eksternal. Seluruh data disimpan di `localStorage` peramban.

## Cara Menjalankan

1. Buka folder aplikasi: `C:\Users\Budi\.ms-ad`
2. Klik dua kali **`index.html`** (atau seret ke jendela peramban).
3. Aplikasi langsung terbuka di halaman beranda dalam wadah **produksi kosong**
   (tanpa akun/data contoh).

> Disarankan memakai Chrome, Edge, atau Firefox versi terbaru.
> Ikon dan lagu latar dibuat langsung di peramban, jadi tidak perlu koneksi internet.

## Akun Demo (Mode Uji Coba)

| Peran   | Username  | Kata Sandi   | Nama                  |
|---------|-----------|--------------|-----------------------|
| Pasien  | `pasien`  | `pasien123`  | Siti Aminah           |
| Kader   | `kader`   | `kader123`   | Rina Kurnia           |
| Perawat | `perawat` | `perawat123` | Ns. Dedi Pratama      |

Akun demo hanya tersedia saat mode uji coba aktif. Anda juga dapat memilih peran
di beranda lalu menekan **Daftar** untuk membuat akun baru.
Pendaftaran pasien otomatis membuat data pasien yang terhubung dengan akun tersebut.
Jika kata sandi lupa, gunakan tautan **Lupa kata sandi?** pada halaman masuk
(diperagakan dengan mengatur ulang kata sandi berdasarkan username).

## Alur Singkat

1. **Beranda** — pilih peran (Pasien / Kader / Perawat), lalu **Masuk SAHATE**.
2. **Masuk** — gunakan akun demo di atas atau akun hasil pendaftaran.
3. Setelah masuk, gunakan menu samping (desktop) atau tombol **Menu** (ponsel)
   untuk berpindah antar halaman.

## Fitur Utama

### Pasien
- Dashboard ringkasan kesehatan dan pengingat.
- Skrining: pengetahuan (22 soal), kepatuhan obat (11 soal), self-management (40 soal),
  lengkap dengan **pre test**, **post test**, hasil, dan rekap.
- Data kesehatan + kemampuan aktivitas sehari-hari (ADL).
- Monitoring tekanan darah dengan grafik dan riwayat.
- Obat, pengingat minum obat, dan pencatatan kepatuhan.
- Checklist self-management harian.
- Edukasi: 13 artikel, video animasi kepatuhan obat, dan poster self-management (dapat dicetak).
- Profil dan notifikasi.

### Kader
- Dashboard: jumlah pasien binaan dan peringatan tekanan darah.
- Tambah, ubah, dan kelola data pasien.
- Monitoring tekanan darah pasien.
- Tindak lanjut komunitas: jadwal kunjungan, pencatatan, dan penyelesaian.
- Edukasi dan notifikasi.
- Laporan rentang tanggal dengan ekspor **CSV** dan cetak.

### Perawat
- Dashboard dan data kesehatan pasien.
- Monitoring tanda vital: tekanan darah, nadi, frekuensi napas, SpO₂, suhu.
- Dokumentasi asuhan keperawatan: pengkajian, diagnosis, luaran, intervensi,
  implementasi, evaluasi, status, dan riwayat.
- Tindak lanjut komunitas, edukasi, dan notifikasi.
- Laporan rentang tanggal dengan ekspor **CSV** dan cetak.

## Versi Blogger (Frontend + Backend)

Folder **`blogger/`** berisi paket siap unggah:

| Berkas | Fungsi |
|---|---|
| `blogger/sahate-blogger.html` | Frontend satu berkas untuk Blogger dengan wadah produksi dan uji coba terpisah. |
| `blogger/Code.gs` | Backend Google Apps Script (database Google Sheets + API `ping`/`load`/`save`). |
| `blogger/panduan.md` | Panduan langkah demi langkah instalasi dan penyambungan. |

Buka `blogger/panduan.md` untuk petunjuk lengkap. Ringkasnya:

1. Buat Google Spreadsheet → Extensions → Apps Script → tempel `Code.gs` → ubah `TOKEN` → jalankan `setup()`. Script membuat sheet produksi dan uji coba secara terpisah.
2. Deploy sebagai Web App (`Execute as: Me`, `Who has access: Anyone`) → salin URL `/exec`.
3. Di Blogger, buat **Page** → mode **HTML** → tempel isi `sahate-blogger.html` antara penanda `SAHATE:START` dan `SAHATE:END` → Publish.
4. Di bagian paling atas berkas, atur **KONFIGURASI APLIKASI**:

```js
window.SAHATE_GAS = {
  environment: 'production', // 'production' atau 'trial'
  isPreview: false,           // true = uji coba lokal, false = GAS + Sheets
  apiUrl: 'https://script.google.com/macros/s/XXXX/exec',
  token: 'sahate-2026',
  musicUrl: ''
};
```

5. Buka halaman → aplikasi langsung terhubung ke wadah sesuai environment. Bisa juga lewat **Hubungkan Database** → isi URL + token → **Tes Koneksi** → **Simpan & Hubungkan**.

Dengan `environment: 'trial'`, aplikasi menampilkan banner **MODE UJI COBA**.
`isPreview: true` menyimpan data uji coba lokal; `isPreview: false` memakai sheet
`Data_Uji_Coba`. Produksi gunakan `environment: 'production'`; banner dan tombol
reset data contoh otomatis hilang.

## Catatan Teknis

- **Data** tersimpan di `localStorage` peramban. Menghapus data situs akan mengembalikan
  data demo awal. Data awal dimuat ulang saat penyimpanan kosong.
- **Lagu SAHATE** diputar dari berkas `assets/lagu-sahate.mp3` (Suling Sunda) secara
  berulang selama aplikasi terbuka. Peramban membatasi pemutaran audio otomatis, sehingga
  lagu mulai setelah interaksi pertama pengguna; tombol musik di beranda dan bilah atas
  dapat dipakai untuk menyalakan atau mematikan lagu.
- **Kata sandi demo** disimpan sebagai hash sederhana (bukan kriptografi produksi) karena
  ini adalah prototipe tanpa server.
- **Cetak poster / laporan** memakai dialog cetak peramban (`Ctrl+P` / tombol Cetak).
- **Edukasi** menampilkan sumber sesuai dokumen rancangan (WHO, Kemenkes RI, dan AHA).
  Tab **Infografis** memuat poster yang diekstrak dari dokumen rancangan.
- Aplikasi responsif untuk ponsel dan desktop.

## Struktur Berkas

```
index.html            Halaman masuk aplikasi
css/styles.css        Sistem desain, tata letak, dan gaya responsif
js/data.js            Data demo, kuesioner, penyimpanan, notifikasi, laporan
js/ui.js              Komponen UI, ikon, grafik, modal, musik, video
js/patient.js         Halaman pasien: dashboard, profil, data kesehatan + ADL
js/clinical.js        Monitoring tekanan darah, obat, pengingat, self-management
js/screening.js       Skrining: pre/post test, hasil, rekap
js/education.js       Edukasi, video, poster, notifikasi
js/auth.js            Beranda, masuk, daftar, lupa kata sandi
js/care.js            Dashboard staf, daftar/detail pasien, tambah/ubah/hapus
js/care2.js           Tindak lanjut, asuhan keperawatan, laporan + CSV
js/app.js             Router, penjaga akses, kerangka aplikasi, navigasi
assets/logo.png       Logo SAHATE
assets/lagu-sahate.mp3  Lagu latar SAHATE
assets/design-poster-3.jpg
assets/design-poster-4.jpg  Poster infografis dari dokumen rancangan
```
