# Woodcraft Lottie Animation Preferences (`masak/`)

Standar wajib saat membuat atau merevisi batch animasi Lottie di folder `masak/`:

1. **Detail Tinggi & Banyak Animasi (Anti-Pasif)**
   - Target per file: `layers >= 36`, `groups >= 160`, `strokes >= 130`, `keyframes >= 600` (ukuran wajar `~130–220 KB`).
   - Minimal **`>= 85%` layer aktif bergerak** (bukan sekadar objek diam dengan 1–2 partikel). Tambahkan gerak sekunder alami (getaran bodi, ayunan uap/cahaya, pantulan mikro, riak, remah/partikel hidup).
   - Durasi standar **`270–300` frame (`4.5–5.0s @ 60 fps`)** dengan loop mulus.

2. **Pola Cerita & Variasi Konsep**
   - Untuk tema berkonsep *Before → After* (acuan terbaik: `batch-9`), buat perubahan visual permukaan/status yang jelas lewat **aksi/alat aktif** lalu *reset* mulus.
   - Dalam 1 batch, setiap animasi harus terasa **berbeda siluet, sudut pandang/komposisi, palet material, dan mekanisme gerak utamanya**—jangan seperti 10 *reskin*.
   - Hindari konsep fantasi kecuali diminta secara eksplisit.

3. **Kompatibilitas `lottie_light` & Kualitas Teknis**
   - Kanvas `200×200`, `60 fps`, `ddd: 0`, `assets: []`, hanya shape layer `ty: 4`.
   - **Dilarang** memakai `Diagonal Gleam` atau mask (`hasMask: true`).
   - Setiap layer struktural yang berputar **wajib** memiliki anchor (`a`) non-nol tepat di titik engsel/poros.

4. **Packaging & Audit CLI Wajib**
   - Setiap batch di `masak/loaders/batch-N/` wajib disertai `index.html` (galeri), `bundle.js` (offline `window.MASAK_LOTTIE_BUNDLE`), dan pembaruan ringkasan di `masak/loaders/README.md`.
   - Sebelum selesai, wajib jalankan audit Node CLI untuk memastikan: `badColors === 0`, `nonMono === 0`, `gleams === 0`, `masks === 0`, `indexed=10 | missing=0`, dan `node -c bundle.js` exit `0`.
