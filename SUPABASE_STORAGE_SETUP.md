# Supabase Storage Setup Guide

## Cara Membuat Bucket untuk Upload PDF

Admin panel memerlukan bucket Supabase Storage bernama `project-pdfs` untuk upload file PDF. Ikuti langkah berikut:

### 1. Buka Supabase Dashboard

1. Login ke [Supabase Dashboard](https://app.supabase.com)
2. Pilih project Anda
3. Di sidebar kiri, klik **Storage**

### 2. Buat Bucket Baru

1. Klik tombol **"New bucket"**
2. Isi form dengan:
   - **Name**: `project-pdfs` (HARUS persis seperti ini, huruf kecil)
   - **Public bucket**: **Centang/Enable** (agar file bisa diakses publik)
   - **File size limit**: 10MB (optional, sesuaikan kebutuhan)
   - **Allowed MIME types**: `application/pdf` (optional, untuk keamanan)
3. Klik **"Create bucket"**

### 3. Setup Policies (Storage Policies) - PENTING!

**Error `400 Bad Request`** saat upload berarti bucket sudah ada tapi **policies belum diset**. Ini langkah paling penting!

#### Cara Setup via SQL Editor (Termudah dan Tercepat):

1. Di Supabase Dashboard, klik **SQL Editor** di sidebar kiri
2. Klik **"New query"**
3. Copy paste SQL berikut:

```sql
-- Policy 1: Semua orang bisa membaca/download PDF
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'project-pdfs');

-- Policy 2: Hanya authenticated users yang bisa upload
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'project-pdfs');

-- Policy 3 (Optional): Allow update untuk authenticated users
CREATE POLICY "Authenticated users can update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'project-pdfs');

-- Policy 4 (Optional): Allow delete untuk authenticated users
CREATE POLICY "Authenticated users can delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'project-pdfs');
```

4. Klik **"Run"** atau tekan `Ctrl+Enter`
5. Jika berhasil, akan muncul "Success. No rows returned"

#### Atau via Dashboard UI (Alternatif):

1. Di halaman Storage, klik bucket `project-pdfs`
2. Klik tab **"Policies"**
3. Klik **"New policy"**
4. Pilih **"For full customization"** (jangan pilih template)
5. Buat 2 policy:

**Policy 1 - Public Read:**
- Policy name: `Public read access`
- Policy command: `SELECT`
- Target roles: `public`
- USING expression: `bucket_id = 'project-pdfs'`

**Policy 2 - Authenticated Upload:**
- Policy name: `Authenticated users can upload`
- Policy command: `INSERT`
- Target roles: `authenticated`
- WITH CHECK expression: `bucket_id = 'project-pdfs'`

### 4. Verifikasi Setup

Setelah setup selesai, cek:

1. **Bucket Name**: Harus persis `project-pdfs` (huruf kecil, dash bukan underscore)
2. **Public Access**: Pastikan toggle "Public" dalam keadaan ON
3. **Policies**: Di tab Policies, harus ada minimal 2 policies:
   - 1 policy untuk `SELECT` (read)
   - 1 policy untuk `INSERT` (upload)

### 5. Test Upload

Login sebagai admin dan coba:
1. Pilih file PDF (max 10MB)
2. Isi form proyek
3. Klik "Tambah Proyek"
4. Jika berhasil, tidak ada error dan proyek muncul di daftar

---

## Troubleshooting

### Error: "Bucket not found"

**Penyebab:** Bucket belum dibuat atau nama salah

**Solusi:**
- Buat bucket dengan nama persis `project-pdfs` (huruf kecil semua)
- Cek typo: harus pakai dash `-` bukan underscore `_`

### Error: "400 Bad Request" atau "Access denied"

**Penyebab:** Policies belum diset atau salah

**Solusi:**
1. Buka Storage → `project-pdfs` → Policies
2. Pastikan ada minimal 2 policies (SELECT dan INSERT)
3. Jika tidak ada, jalankan SQL di atas via SQL Editor
4. Jika sudah ada tapi masih error, **hapus semua policies** lalu buat ulang dengan SQL di atas

### Error: "new row violates row-level security"

**Penyebab:** Policy untuk INSERT belum ada atau salah target role

**Solusi:**
- Pastikan policy INSERT menarget role `authenticated` (bukan `anon`)
- WITH CHECK expression harus: `bucket_id = 'project-pdfs'`

### Upload berhasil tapi URL tidak bisa diakses (404)

**Penyebab:** Bucket masih private atau policy SELECT belum ada

**Solusi:**
1. Set bucket ke **Public** di dashboard
2. Pastikan ada policy untuk SELECT dengan target `public`

### Error: "File too large"

**Penyebab:** File PDF > 10MB (limit di kode)

**Solusi:**
- Kompres PDF menggunakan tool online
- Atau ubah limit di `AdminPanel.jsx:47` (tidak disarankan untuk performa)

---

## Alternative: Tanpa Upload File (Lebih Mudah)

Jika tidak ingin ribet setup storage bucket, Anda masih bisa menggunakan **URL eksternal**:

### Cara Upload via Google Drive:

1. Upload PDF ke Google Drive
2. Klik kanan file → Share → Change to "Anyone with the link"
3. Copy link yang didapat
4. Paste di field "Draft Jurnal (PDF)" di admin panel
5. **Jangan** pilih file upload - langsung paste URL

### Cara Upload via Dropbox/OneDrive:

1. Upload PDF ke Dropbox/OneDrive
2. Generate public/share link
3. Paste di field "Draft Jurnal (PDF)"

Aplikasi akan prioritaskan file upload, tapi jika tidak ada file, akan gunakan URL yang diinput manual.

---

## FAQ

**Q: Apakah PDF wajib?**  
A: Tidak, field PDF opsional. Yang wajib hanya "Judul Proyek" dan "Link Bukti Teknis"

**Q: Apakah harus setup storage jika pakai URL eksternal?**  
A: Tidak, storage hanya diperlukan jika ingin upload file langsung dari admin panel

**Q: Kenapa harus public bucket?**  
A: Agar evaluator bisa membaca PDF tanpa login. Jika private, hanya yang login bisa akses.

**Q: Apakah aman bucket public?**  
A: Ya, selama policy INSERT hanya untuk `authenticated`, publik hanya bisa read, tidak bisa upload file random.

**Q: Bisa pakai bucket name lain?**  
A: Bisa, tapi harus ubah kode di `AdminPanel.jsx:67` dan `AdminPanel.jsx:87`. Tidak disarankan.
