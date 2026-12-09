# Panduan Deploy Vaultra ke Vercel + Supabase PostgreSQL

Vaultra dikonfigurasi sebagai monorepo full-stack siap deploy ke **Vercel** (Frontend Vite statis + Express Serverless API di `/api/*`) menggunakan **PostgreSQL (Supabase)**.

---

## 1. Persiapan Database PostgreSQL (Supabase)

1. Buat proyek baru di [Supabase](https://supabase.com/).
2. Buka **Project Settings → Database → Connection string → URI**.
3. Gunakan URL **Transaction Pooler (PgBouncer)** untuk serverless (`port 6543` dengan `?pgbouncer=true&connection_limit=1`) atau direct URI (`port 5432`):
   ```env
   DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
   ```
4. Sinkronkan skema dari lokal sebelum deploy (opsional; `initDb.js` juga melakukan inisialisasi otomatis):
   ```bash
   cd server
   npx prisma db push
   npm run db:seed
   ```

---

## 2. Deploy Full-Stack Monorepo ke Vercel (Direkomendasikan)

1. Push seluruh repositori ke GitHub.
2. Buka [Vercel Dashboard](https://vercel.com/dashboard) → **Add New Project** → pilih repositori `vaultra`.
3. Biarkan **Root Directory** pada `./` (Vercel otomatis membaca `vercel.json` dan menjalankan `npm run vercel-build`).
4. Tambahkan **Environment Variables** wajib di Vercel:
   - **`DATABASE_URL`**: URI koneksi PostgreSQL Supabase Anda.
   - **`JWT_SECRET`**: string rahasia acak minimal 32 karakter (**wajib disetel di produksi**, server akan *fail-fast* jika kosong).
   - **`FRONTEND_URL`** *(opsional jika memakai custom domain)*: mis. `https://vaultra.my.id,https://www.vaultra.my.id`.
5. Klik **Deploy**.

---

## 3. Deploy Frontend Saja (Backend Terpisah)

Jika backend di-host terpisah (VPS / Railway / Render):
1. Set **Root Directory** ke `client`.
2. Tambahkan env **`VITE_API_URL`** mengarah ke URL API backend (mis. `https://api.domain-anda.com/api`).
3. Pastikan domain frontend ditambahkan ke **`FRONTEND_URL`** di environment backend agar lolos kebijakan CORS ketat.

---

## 4. Ringkasan Konfigurasi Deployment

- **`vercel.json` (Root)**: mengarahkan `/api/(.*)` ke `api/index.js` dan seluruh path lain (`/(.*)`) ke `/index.html` untuk History API SPA routing.
- **`api/index.js`**: entry point Express Serverless Function.
- **`server/src/config/initDb.js`**: memastikan tabel `User`, `Item` (`ownerId`), dan `QuickLink` (`userId`) serta indeks tersedia dengan *fast-path check* ringan.
- **`client/src/services/api.js`**: otomatis memakai `/api` relatif saat berjalan di domain produksi.
