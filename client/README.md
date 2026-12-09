# Vaultra Client (Frontend)

Antarmuka web **Vaultra** berbasis React 19, Vite 8, dan Tailwind CSS v4 dengan sistem desain **Woodcraft Atelier** (Warm Parchment Light Mode & Smoked Walnut Dark Mode).

## Fitur Utama Frontend
- **Beranda Brankas (`/`)**: tampilan Grid / Daftar Ringkas, pengurutan Terbaru / Terlama / A-Z, sorotan kata kunci pencarian, ikon domain bawaan tanpa request eksternal, paste-to-add (`Ctrl/Cmd+V`), hapus optimistik dengan Undo 5 detik, dan pagination *"Muat Lebih Banyak"*.
- **Catatan Link (`/catatan`)**: antarmuka catat cepat terisolasi per akun dengan tombol Tempel, pengelompokan kronologis, edit inline, serta aksi 1-klik **"Ke Brankas"**.
- **Halaman Masuk (`/masuk`)**: lampu interaktif `AtelierLamp` & fisika tali `PullCord` dengan *distance-based light falloff*, tab Masuk/Daftar, dan setup admin awal.
- **Manajemen Pengguna (`/admin`)**: panel khusus Admin untuk menambah akun, reset kata sandi, dan menghapus pengguna.
- **Aksesibilitas & Performa**: pola *stretched link* tanpa elemen interaktif bersarang, target sentuh minimal 44px, pintasan keyboard (`/` `n` `g b` `g c` `?` `Esc`), `ErrorBoundary`, serta nol `backdrop-filter: blur` dan nol `transition-all` pada input form.

## Menjalankan Secara Lokal
```bash
cd client
npm install
npm run dev
```
Aplikasi berjalan di `http://localhost:5173` dan terhubung ke backend `http://localhost:5000/api` (atau nilai `VITE_API_URL` di `client/.env`).

## Build Produksi
```bash
npm run build
```
Output produksi berada di `client/dist/`.
