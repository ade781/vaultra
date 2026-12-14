# Vaultra - Personal Woodcraft Link & Asset Vault

> **Brankas tautan pribadi, catatan cepat terisolasi per akun, dan manajemen akses berbagi dengan estetika Woodcraft Atelier.**

[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-purple?logo=vite)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-lightgrey?logo=express)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6-teal?logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/Database-Supabase%20PostgreSQL-3ecf8e?logo=supabase)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Deployment-Vercel%20Serverless-black?logo=vercel)](https://vercel.com/)

---

## Tentang Vaultra

**Vaultra** adalah aplikasi penyimpanan tautan web, dokumen Google Drive, dan catatan singkat harian dalam ruang kerja bergaya **Woodcraft Atelier** (mode Kertas Hangat & Smoked Walnut, tipografi `Fraunces` / `IBM Plex Sans` / `IBM Plex Mono`).

Aplikasi dirancang dengan target performa ketat: responsivitas input instan (`< 16ms` INP), LCP cepat (`< 250ms`), nol `backdrop-filter: blur` pada form aktif, serta validasi keamanan menyeluruh.

---

## Fitur Utama

- **Beranda Brankas (`/`)**
  - Simpan tautan web & Google Drive dengan deteksi ikon domain bawaan tanpa request eksternal (Google Drive, Docs, Sheets, Slides, GitHub, Figma, YouTube, Notion, dll.).
  - Tampilan **Grid / Daftar Ringkas**, pengurutan (**Terbaru**, **Terlama**, **A-Z**), sorotan kata kunci pencarian, dan pagination **"Muat Lebih Banyak"**.
  - **Tempel untuk menambah**: tekan `Ctrl/Cmd+V` berisi URL di Beranda untuk langsung membuka form terisi otomatis.
  - Hapus optimistik dengan toast **Urungkan** 5 detik dan modal detail ber-**QR Code** (`qrcode.react`) yang dibungkus `ErrorBoundary`.
- **Catatan Link (`/catatan`)**
  - Kolom catat cepat satu baris dengan tombol **Tempel**, pengelompokan kronologis (Hari Ini, Kemarin, Sebelumnya), edit inline, dan undo hapus 5 detik.
  - **Publik + Opsi Privat**: tamu tanpa login dapat melihat dan menambahkan catatan publik; pengguna yang login dapat memilih catatan **Publik** atau **Privat** (terisolasi per akun), serta mengedit/menghapus catatan miliknya (admin dapat memoderasi catatan publik).
  - Aksi 1-klik **"Ke Brankas"** untuk mempromosikan catatan berisi URL langsung ke Brankas Utama.
- **Halaman Masuk Interaktif (`/masuk`)**
  - Lampu meja/gantung **`AtelierLamp`** & tali saklar fisika **`PullCord`** dengan pencahayaan *distance-based inverse-square light falloff* (paling hangat/terang di dekat bohlam lalu meluruh semakin redup menuju gelap).
  - Dukungan tab **Masuk / Daftar** dan alur penggantian akun *seed admin* awal otomatis.
- **Manajemen Pengguna Admin (`/admin`)**
  - Khusus role **Admin**: tambah pengguna baru, atur ulang kata sandi, dan hapus akun non-aktif dengan pengaman anti hapus diri sendiri atau admin terakhir.
- **Keamanan & Performa**
  - Middleware JWT terpusat (*fail-fast* jika `JWT_SECRET` kosong di produksi), CORS ketat, rate-limiting pada endpoint autentikasi & tulis, serta kepemilikan item berbasis `ownerId`.
  - Routing SPA berbasis History API (`/`, `/catatan`, `/item/:id`, `/masuk`, `/admin`) dengan kompatibilitas mundur URL hash lama.

---

## Struktur Direktori

```text
vaultra/
├── api/
│   └── index.js                     # Entry point Serverless Function Vercel
├── client/                          # Frontend React 19 + Vite 8 + Tailwind CSS v4
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/               # AdminUsersPanel
│   │   │   ├── auth/                # LoginPage, LoginForm, RegisterForm, SetupAdminForm, AtelierLamp, PullCord
│   │   │   ├── layout/              # Navbar, Sidebar, MobileBottomNav, PageHeader, ErrorBoundary
│   │   │   ├── quicklinks/          # QuickLinksPage, QuickLinkRow
│   │   │   ├── ui/                  # Toast, VaultraLogo, ShortcutsModal
│   │   │   └── vault/               # DashboardView, ItemCard, ItemModal, ItemDetailModal, ViewControls, EmptyState
│   │   ├── hooks/                   # useAppRoute, useTheme, useVaultItems
│   │   ├── services/                # api.js (Axios + JWT interceptor)
│   │   ├── styles/woodcraft/        # Modular CSS tokens & tema Woodcraft Atelier
│   │   ├── utils/                   # urlValidation, linkHelpers, clipboardHelper, woodTextures
│   │   ├── woodcraft/               # Komponen & utilitas estetika Woodcraft
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
├── server/                          # Backend Express 5 + Prisma 6 (PostgreSQL)
│   ├── prisma/
│   │   ├── schema.prisma            # Model User, Item (ownerId), QuickLink (userId)
│   │   └── seed.js                  # Seed akun awal & data contoh
│   ├── src/
│   │   ├── config/initDb.js         # Inisialisasi tabel & kolom migrasi aman
│   │   ├── controllers/             # authController, itemController, quickLinkController
│   │   ├── middlewares/             # auth.js, rateLimit.js, errorHandler.js
│   │   ├── routes/                  # authRoutes, itemRoutes, quickLinkRoutes
│   │   ├── utils/validators.js      # Validasi ID, URL, username, password, pagination
│   │   ├── prisma.js
│   │   └── server.js
│   ├── tests/                       # Unit test (validators.test.js, logicAuditFixes.test.js, serverTimeRotation.test.js)
│   ├── test-api.js                  # Integration test terisolasi & self-cleaning
│   └── package.json
├── DESIGN.md                        # Spesifikasi sistem desain Woodcraft Atelier
├── DEPLOY_VERCEL.md                 # Panduan deploy Vercel + Supabase PostgreSQL
├── run_vaultra.bat                  # Script 1-klik lokal (Windows)
├── vercel.json                      # Konfigurasi monorepo Vercel
└── package.json
```

---

## Panduan Memulai Lokal

### Prasyarat
- Node.js 18+
- Database PostgreSQL (lokal atau [Supabase](https://supabase.com/))

### 1. Konfigurasi Environment (`server/.env`)
Salin `server/.env.example` menjadi `server/.env`:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"
JWT_SECRET="ganti_dengan_secret_acak_panjang"
FRONTEND_URL="http://localhost:5173"
```

### 2. Sinkronisasi Database & Seed
```bash
cd server
npm install
npx prisma db push
npm run db:seed
```

### 3. Jalankan Server & Client
- **Windows (1-klik)**: jalankan `run_vaultra.bat`
- **Manual**:
  ```bash
  # Terminal 1 (Backend - port 5000)
  cd server && npm run dev

  # Terminal 2 (Frontend - port 5173)
  cd client && npm install && npm run dev
  ```

Buka **`http://localhost:5173`**.

### 4. Pengujian & Build via CLI
```bash
# Unit test validator & JWT guard (tanpa koneksi DB)
cd server && npm run test:unit

# Integration test API terisolasi (membutuhkan DATABASE_URL aktif)
cd server && node test-api.js

# Production build frontend
cd client && npm run build
```

---

## Akun Default (Hasil Seed)

| Role | Username | Password | Keterangan |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Akun seed awal (wajib diganti saat login pertama) |
| **User** | `user` | `user123` | Pengguna standar |

---

## Deploy ke Vercel

Panduan lengkap deploy monorepo (Frontend + Serverless API + Supabase PostgreSQL) tersedia di [DEPLOY_VERCEL.md](./DEPLOY_VERCEL.md).
