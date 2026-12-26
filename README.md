# Vaultra - Personal Woodcraft Link & Asset Vault

> **Brankas tautan, catatan cepat, kumpulan file, dan berbagi berbasis grup dalam estetika Woodcraft Atelier.**

[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-purple?logo=vite)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-lightgrey?logo=express)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6-teal?logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/Database-Supabase%20PostgreSQL-3ecf8e?logo=supabase)](https://supabase.com/)
[![VPS / Vercel](https://img.shields.io/badge/Deployment-VPS%20%2F%20Vercel-black?logo=linux)](https://vaultra.my.id/)

---

## Tentang Vaultra

**Vaultra** adalah aplikasi web full-stack untuk menyimpan tautan web, dokumen Google Drive, serta catatan tautan singkat harian dalam ruang kerja bertema **Woodcraft Atelier** (mode Kertas Hangat & Smoked Walnut, tipografi `Fraunces` / `IBM Plex Sans` / `IBM Plex Mono`).

### Arsitektur Ringkas
- **Frontend (`client/`)**: SPA berbasis **React 19**, **Vite 8**, dan **Tailwind CSS v4** dengan routing History API (`/`, `/catatan`, `/file`, `/grup`, `/item/:id`, `/masuk`, `/admin`) serta dukungan kompatibilitas URL hash lama.
- **Backend (`server/` & `api/`)**: REST API berbasis **Express 5** (server Node.js di **VPS** `port 5000` untuk penyimpanan file lokal `UPLOAD_DIR`, juga tersedia entry Vercel di `api/index.js`).
- **Database**: **Prisma ORM 6** yang terhubung ke **PostgreSQL** (lokal atau **Supabase**), dilengkapi inisialisasi tabel/kolom aman (`ensureTablesExist`) saat startup.
- **Target Performa UI**: Responsivitas input instan (`< 16ms` INP), LCP cepat (`< 250ms`), transisi tema cepat (`180ms`), tanpa `transition-all` pada input form, dan tanpa `backdrop-filter: blur` pada overlay modal aktif.

---

## Fitur Utama

- **Beranda Brankas (`/`)**
  - Simpan tautan web & Google Drive dengan deteksi ikon domain bawaan tanpa request eksternal (Google Drive, Docs, Sheets, Slides, GitHub, Figma, YouTube, Notion, dll.).
  - Tampilan **Grid / Daftar Ringkas**, pengurutan (**Terbaru**, **Terlama**, **A-Z**), badge status **Publik / Privat / Grup**, filter visibilitas & grup, sorotan kata kunci pencarian, dan pagination **"Muat Lebih Banyak"**.
  - **Command Palette (`Ctrl+K`)** & **Tempel untuk menambah (`Ctrl/Cmd+V`)**: tempel URL langsung di Beranda untuk membuka form terisi otomatis, serta dukungan impor batch (`/api/items/import`).
  - Hapus optimistik dengan toast **Urungkan** 5 detik dan modal detail ber-**QR Code** (`qrcode.react`) dengan footer sticky & `ErrorBoundary`.
- **Catatan Link (`/catatan`)**
  - Kolom catat cepat satu baris dengan tombol **Tempel**, pemilih visibilitas terpadu (**Publik / Privat / Grup**), pengelompokan kronologis (*Hari Ini*, *Kemarin*, *Sebelumnya*), edit inline, dan undo hapus 5 detik.
  - **Publik + Privat + Grup**: tamu tanpa login dapat melihat dan menambahkan catatan publik; pengguna yang login dapat menyimpan catatan ke **Publik**, **Privat** (terisolasi per akun), atau **Grup**, serta mengedit/menghapus catatan miliknya (admin dapat memoderasi catatan publik).
  - Aksi 1-klik **"Ke Brankas"** untuk mempromosikan catatan berisi URL langsung ke Brankas Utama.
- **Catatan File (`/file`)**
  - Unggah dan kelola kumpulan file di disk lokal VPS (`UPLOAD_DIR`, default `server/uploads/` di luar static public & masuk `.gitignore`) dengan batas **25 MB/file**.
  - Keamanan file: nama file fisik acak (UUID), blocklist ekstensi eksekusi/aktif (`.exe`, `.sh`, `.bat`, `.cmd`, `.msi`, `.ps1`, `.php`, `.js`, `.html`, `.svg`, dll.), guard path traversal, sanitasi `Content-Disposition`, dan akses wajib lewat API (`X-Content-Type-Options: nosniff`).
  - Tamu boleh melihat, pratinjau, & mengunduh file **Publik**; unggah file wajib login. Mendukung pratinjau inline **gambar raster aman & PDF** melalui Blob URL dengan header `Authorization` (JWT tidak pernah lewat URL).
- **Grup Berbagi (`/grup`)**
  - Satu sistem grup terpadu untuk **Brankas Utama (`Item`)**, **Catatan Link (`QuickLink`)**, dan **Catatan File (`FileNote`)**.
  - Pengguna yang login dapat membuat grup (kode/slug unik otomatis + **password minimal 6 karakter** di-hash `bcryptjs`) atau bergabung menggunakan **Nama/Kode Grup + Password**.
  - Pemilik grup dapat menambah anggota via `@username`, mengeluarkan anggota, mengganti password, mengatur **2 toggle izin** (`allowMemberCreate` & `allowMemberManageAll`), atau menghapus grup. Saat grup dihapus, isinya **aman diubah ke Privat** (*fail-closed*, tidak bocor ke publik dan tidak terhapus).
- **Halaman Masuk Interaktif (`/masuk`)**
  - Lampu meja/gantung **`AtelierLamp`** (berbingkai *Violin Luthier Arch*) & tali saklar fisika **`PullCord`** dengan pencahayaan *distance-based inverse-square light falloff* dan petunjuk visual tarik tali saat lampu mati.
  - Dukungan tab **Masuk / Daftar** serta alur penggantian akun *seed admin* awal (`isInitial`) secara otomatis saat login pertama.
- **Manajemen Pengguna Admin (`/admin`)**
  - Khusus role **Admin**: tambah pengguna baru, atur ulang kata sandi, dan hapus akun non-aktif dengan pengaman anti hapus diri sendiri atau admin terakhir.
- **Estetika & Rotasi Waktu Server**
  - **60 animasi loading kayu** (Batch 1–6 di `client/public/loaders/`), **5 varian chrome** (rotasi tiap 5 menit server), dan **10 model kartu/popup kayu** (rotasi tiap 1 menit server).
  - Header `X-Server-Time` dan endpoint `/api/time` untuk sinkronisasi waktu server yang akurat.
- **Keamanan**
  - Middleware JWT terpusat (*fail-fast* jika `JWT_SECRET` kosong di produksi), hashing password `bcryptjs`, CORS allowlist ketat, rate-limiting pada autentikasi/join grup (`authRateLimit`) & tulis (`writeRateLimit`), serta isolasi kepemilikan berbasis `ownerId` / `userId` / keanggotaan grup.

---

## Pintasan Keyboard

| Pintasan | Fungsi |
| :--- | :--- |
| `Ctrl + K` | Buka Command Palette untuk cari tautan dan aksi cepat |
| `/` | Fokus ke kolom pencarian brankas |
| `n` | Tambah tautan baru ke brankas |
| `Ctrl / ⌘ + V` | Tempel URL langsung untuk menambah tautan |
| `g` lalu `b` | Pindah ke Beranda Brankas (`/`) |
| `g` lalu `c` | Pindah ke Catatan Link (`/catatan`) |
| `?` | Buka atau tutup panduan pintasan keyboard |
| `Esc` | Tutup dialog atau bersihkan pencarian |

---

## Struktur Direktori

```text
vaultra/
├── api/
│   └── index.js                     # Entry point Serverless Function Vercel
├── client/                          # Frontend React 19 + Vite 8 + Tailwind CSS v4
│   ├── public/loaders/              # 60 animasi Lottie woodcraft (batch-1..6)
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/               # AdminUsersPanel
│   │   │   ├── auth/                # LoginPage, LoginForm, RegisterForm, SetupAdminForm, AtelierLamp, PullCord
│   │   │   ├── files/               # FilesPage (upload, preview Blob, filter grup)
│   │   │   ├── groups/              # GroupsPage (buat/gabung grup, anggota, izin)
│   │   │   ├── layout/              # Navbar, Sidebar, MobileBottomNav, PageHeader, ErrorBoundary
│   │   │   ├── quicklinks/          # QuickLinksPage, QuickLinksCaptureBar, QuickLinkRow
│   │   │   ├── ui/                  # Toast, VaultraLogo, VisibilityPicker, ShortcutsModal, WoodcraftLoader
│   │   │   └── vault/               # DashboardView, ItemCard, ItemModal, ItemDetailModal, ViewControls, EmptyState
│   │   ├── hooks/                   # useAppRoute, useTheme, useVaultItems, useQuickLinks, useGroups, useWoodBackdrop
│   │   ├── services/                # api.js (Axios + JWT interceptor + Blob file download)
│   │   ├── styles/woodcraft/        # Modular CSS tokens & 10 model kartu/popup kayu
│   │   ├── utils/                   # urlValidation, linkHelpers, clipboardHelper, woodTextures, serverTime
│   │   ├── woodcraft/               # loaderCatalog, chromeVariants, woodBackdrops
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
├── masak/                           # Arsip eksplorasi desain (loaders, login-containers, logos, cards)
├── server/                          # Backend Express 5 + Prisma 6 (PostgreSQL)
│   ├── prisma/
│   │   ├── schema.prisma            # Model User, Item, QuickLink, Group, GroupMember, FileNote
│   │   └── seed.js                  # Seed akun awal & data contoh
│   ├── src/
│   │   ├── config/
│   │   │   ├── fileStorage.js       # Konfigurasi Multer, batas 25 MB, blocklist ekstensi & path guard
│   │   │   ├── initDb.js            # Inisialisasi tabel & kolom migrasi aman
│   │   │   └── loadEnv.js           # Loader environment server/.env
│   │   ├── controllers/             # authController, adminUserController, itemController, quickLinkController, groupController, fileNoteController
│   │   ├── middlewares/             # auth.js, rateLimit.js, errorHandler.js
│   │   ├── routes/                  # authRoutes, itemRoutes, quickLinkRoutes, groupRoutes, fileNoteRoutes
│   │   ├── services/                # itemAccess.js, groupAccess.js
│   │   ├── utils/validators.js      # Validasi ID, URL, username, password, pagination
│   │   ├── prisma.js
│   │   └── server.js
│   ├── tests/
│   │   ├── validators.test.js
│   │   ├── logicAuditFixes.test.js
│   │   ├── serverTimeRotation.test.js
│   │   └── groupAndFileAccess.test.js
│   ├── test-api.js                  # Integration test terisolasi & self-cleaning
│   ├── .env.example
│   └── package.json
├── DESIGN.md                        # Spesifikasi sistem desain Woodcraft Atelier
├── DEPLOY_VERCEL.md                 # Panduan deploy Vercel + Supabase PostgreSQL
├── run_vaultra.bat                  # Script 1-klik lokal (Windows)
├── vercel.json                      # Konfigurasi build & rewrite monorepo Vercel
└── package.json
```

---

## Skema Database (`server/prisma/schema.prisma`)

| Model | Kolom Utama | Keterangan |
| :--- | :--- | :--- |
| **`User`** | `id`, `username` (unique), `password`, `name?`, `role` (`"user"` \| `"admin"`), `isInitial`, `createdAt` | Menyimpan akun pengguna dan status admin awal (`isInitial`) |
| **`Item`** | `id`, `title`, `url`, `creator?`, `ownerId?`, `sourceEmail?`, `isPrivate`, `sharedWith?`, `groupId?`, `createdAt`, `updatedAt` | Menyimpan tautan/aset brankas (publik, privat/`sharedWith`, atau grup) |
| **`QuickLink`** | `id`, `content`, `userId?`, `isPrivate` (default `true`), `groupId?`, `createdAt`, `updatedAt` | Menyimpan catatan tautan cepat (publik, privat per `userId`, atau grup) |
| **`Group`** | `id`, `name`, `code` (unique), `passwordHash`, `ownerId`, `allowMemberCreate`, `allowMemberManageAll`, `createdAt`, `updatedAt` | Menyimpan grup berbagi dengan password `bcryptjs` dan 2 aturan izin anggota |
| **`GroupMember`** | `id`, `groupId`, `userId`, `createdAt` | Relasi keanggotaan unik `(groupId, userId)` dengan `onDelete: Cascade` ke `Group` |
| **`FileNote`** | `id`, `title`, `originalName`, `storedName` (unique), `mimeType`, `sizeBytes`, `ownerId?`, `creator?`, `isPrivate`, `groupId?`, `createdAt`, `updatedAt` | Metadata file fisik yang tersimpan aman di disk VPS (`UPLOAD_DIR`) |

---

## Daftar Endpoint API

### Utilitas & Diagnostik
| Method | Endpoint | Auth | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/time` | Publik | Mengembalikan `serverEpochMs` dan `timestamp` ISO (tanpa query DB) |
| `GET` | `/api/health` | Publik | Cek status konfigurasi & koneksi database (`ok` / `degraded`) |

### Autentikasi & Pengguna (`/api/auth`)
| Method | Endpoint | Auth & Rate Limit | Keterangan |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Publik, `authRateLimit` | Registrasi akun baru |
| `POST` | `/api/auth/login` | Publik, `authRateLimit` | Masuk dan mendapatkan token JWT |
| `GET` | `/api/auth/me` | `requireAuthAllowInitial` | Ambil profil akun aktif |
| `PUT` | `/api/auth/me` | `requireAuth`, `writeRateLimit` | Perbarui profil / kata sandi akun aktif |
| `GET` | `/api/auth/users` | `requireAuth` | Daftar pengguna |
| `POST` | `/api/auth/replace-initial-admin` | `requireAuthAllowInitial` + `requireAdminAllowInitial`, `authRateLimit` | Ganti akun seed admin awal |
| `POST` | `/api/auth/users` | `requireAuth` + `requireAdmin`, `writeRateLimit` | Tambah pengguna baru (Admin) |
| `PATCH` | `/api/auth/users/:id/password` | `requireAuth` + `requireAdmin`, `writeRateLimit` | Reset kata sandi pengguna (Admin) |
| `DELETE` | `/api/auth/users/:id` | `requireAuth` + `requireAdmin`, `writeRateLimit` | Hapus akun pengguna (Admin) |

### Brankas Tautan (`/api/items`)
| Method | Endpoint | Auth & Rate Limit | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/items` | `optionalAuth` | Ambil daftar item brankas (mendukung filter `?groupId=`, pagination) |
| `GET` | `/api/items/:id` | `optionalAuth` | Detail satu item brankas (termasuk akses anggota grup) |
| `POST` | `/api/items` | `optionalAuth`, `writeRateLimit` | Tambah item baru (publik, privat, atau ke grup) |
| `POST` | `/api/items/import` | `optionalAuth`, `writeRateLimit` | Impor banyak item sekaligus |
| `PUT` | `/api/items/:id` | `requireAuth`, `writeRateLimit` | Perbarui item (pemilik/admin/izin grup) |
| `DELETE` | `/api/items/:id` | `requireAuth`, `writeRateLimit` | Hapus item (pemilik/admin/izin grup) |

### Catatan Link (`/api/quick-links`)
| Method | Endpoint | Auth & Rate Limit | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/quick-links` | `optionalAuth` | Ambil catatan publik (+ privat & grup milik akun aktif; mendukung `?groupId=`) |
| `POST` | `/api/quick-links` | `optionalAuth`, `writeRateLimit` | Tambah catatan baru (publik, privat, atau grup) |
| `PUT` | `/api/quick-links/:id` | `requireAuth`, `writeRateLimit` | Edit catatan (pemilik/admin/izin grup) |
| `DELETE` | `/api/quick-links/:id` | `requireAuth`, `writeRateLimit` | Hapus catatan (pemilik/admin/izin grup) |

### Catatan File (`/api/files`)
| Method | Endpoint | Auth & Rate Limit | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/files` | `optionalAuth` | Daftar file (filter `?visibility=`, `?groupId=`, `?q=`, pagination) |
| `POST` | `/api/files` | `requireAuth`, `writeRateLimit` | Unggah 1 file (`multipart/form-data`, field `file`, maks 25 MB) |
| `GET` | `/api/files/:id/download` | `optionalAuth` | Unduh file; tambahkan `?preview=1` untuk inline preview gambar raster/PDF |
| `PUT` | `/api/files/:id` | `requireAuth`, `writeRateLimit` | Ubah judul/visibilitas/`groupId` file (pemilik/admin/izin grup) |
| `DELETE` | `/api/files/:id` | `requireAuth`, `writeRateLimit` | Hapus metadata DB dan file fisik di disk |

### Grup Berbagi (`/api/groups`)
| Method | Endpoint | Auth & Rate Limit | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/groups` | `requireAuth` | Daftar grup yang dimiliki/diikuti akun aktif |
| `POST` | `/api/groups` | `requireAuth`, `writeRateLimit` | Buat grup baru (password min 6 karakter) |
| `POST` | `/api/groups/join` | `requireAuth`, `authRateLimit` | Gabung grup via `identifier` (nama/kode) + `password` |
| `GET` | `/api/groups/:id/members` | `requireAuth` | Lihat daftar anggota grup |
| `POST` | `/api/groups/:id/members` | `requireAuth`, `writeRateLimit` | Tambah anggota via `@username` (pemilik/admin) |
| `DELETE` | `/api/groups/:id/members/:userId` | `requireAuth`, `writeRateLimit` | Keluarkan anggota atau keluar grup sendiri |
| `PUT` | `/api/groups/:id` | `requireAuth`, `writeRateLimit` | Ubah nama, password, & 2 toggle izin grup (pemilik/admin) |
| `DELETE` | `/api/groups/:id` | `requireAuth`, `writeRateLimit` | Hapus grup (isi grup otomatis berubah ke **Privat**) |

---

## Panduan Memulai Lokal

### Prasyarat
- **Node.js 18+** dan **npm**
- **PostgreSQL** (lokal atau [Supabase](https://supabase.com/))

### 1. Konfigurasi Environment (`server/.env`)
Salin `server/.env.example` menjadi `server/.env`:
```env
PORT=5000
NODE_ENV=development

# Direct connection (atau gunakan Supabase Pooler dengan ?pgbouncer=true&connection_limit=1 untuk serverless)
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"

# Wajib disetel di produksi (minimal 32 karakter acak)
JWT_SECRET="ganti_dengan_secret_acak_panjang"

# Opsional: daftar origin frontend yang diizinkan (dipisah koma)
FRONTEND_URL="http://localhost:5173"

# Opsional: lokasi penyimpanan file fisik Catatan File di VPS (default: server/uploads)
# Pastikan folder ini memiliki izin tulis dan masuk jadwal backup bersama PostgreSQL
UPLOAD_DIR="./uploads"
```

### 2. Sinkronisasi Database & Seed
```bash
cd server
npm install
npx prisma db push
npm run db:seed
```

### 3. Jalankan Server & Client
- **Windows (1-klik)**: jalankan `run_vaultra.bat` (otomatis membuka server port `5000` dan client port `5173`).
- **Manual**:
  ```bash
  # Terminal 1 (Backend - port 5000)
  cd server && npm run dev

  # Terminal 2 (Frontend - port 5173)
  cd client && npm install && npm run dev
  ```

Buka **`http://localhost:5173`** di browser.

### 4. Pengujian & Build via CLI
```bash
# Unit test validator, logic audit & rotasi waktu server (tanpa koneksi DB)
cd server && npm run test:unit

# Integration test API terisolasi & self-cleaning (membutuhkan DATABASE_URL aktif)
cd server && node test-api.js

# Jalankan seluruh test (unit + integration)
cd server && npm test

# Production build frontend
cd client && npm run build
```

---

## Daftar Script NPM

- **Root (`package.json`)**:
  - `npm run client:dev` — jalankan dev server frontend
  - `npm run server:dev` — jalankan dev server backend (`nodemon`)
  - `npm run test:unit` — jalankan semua unit test server (`validators`, `logicAuditFixes`, `serverTimeRotation`, `groupAndFileAccess`)
  - `npm run build` — install & build frontend
- **Server (`server/package.json`)**: `start`, `dev`, `test`, `test:unit`, `db:push`, `db:generate`, `db:seed`
- **Client (`client/package.json`)**: `dev`, `build`, `preview`

---

## Akun Default (Hasil Seed)

| Role | Username | Password | Keterangan |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Akun seed awal (`isInitial: true`, wajib diganti saat login pertama) |
| **User** | `user` | `user123` | Pengguna standar |

---

## Dokumentasi Terkait & Deployment

- **Panduan Deploy Vercel + Supabase**: [DEPLOY_VERCEL.md](./DEPLOY_VERCEL.md)
- **Spesifikasi Sistem Desain Woodcraft Atelier**: [DESIGN.md](./DESIGN.md)
