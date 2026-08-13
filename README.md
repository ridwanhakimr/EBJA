# EBJA Frontend

Evidence-Based Journal Assessor - Aplikasi web untuk evaluasi proyek jurnal menggunakan metode SAW (Simple Additive Weighting) dengan validasi bukti teknis.

## Teknologi yang Digunakan

- **React 18** - UI library
- **Vite** - Build tool & dev server
- **Supabase** - Backend (PostgreSQL + Auth + Realtime)
- **TailwindCSS** - Utility-first CSS framework
- **Phosphor Icons** - Icon library

## Prasyarat

- Node.js 18+ dan npm
- Akun Supabase (gratis)
- Database sudah di-setup (lihat `/database/README.md`)

## Setup Lokal

### 1. Install Dependencies

```bash
npm install
```

### 2. Konfigurasi Environment Variables

Buat file `.env` di root folder `ebja-frontend`:

```bash
cp .env.example .env
```

Edit `.env` dan isi dengan credentials Supabase Anda:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Cara mendapatkan credentials:**

1. Buka [Supabase Dashboard](https://app.supabase.com)
2. Pilih project Anda
3. Klik **Settings** → **API**
4. Copy **Project URL** dan **anon public key**

### 3. Setup Supabase Storage (untuk Admin Upload PDF)

**PENTING:** Jika admin ingin upload PDF langsung (bukan pakai URL eksternal), bucket storage harus dibuat dulu.

Lihat panduan lengkap di **`SUPABASE_STORAGE_SETUP.md`** untuk:
- Cara membuat bucket `project-pdfs`
- Setup policies (public read + authenticated upload)
- Troubleshooting upload errors

**Alternative tanpa Storage:** Admin bisa langsung input URL eksternal (Google Drive, Dropbox, dll) tanpa upload file.

### 4. Jalankan Development Server

```bash
npm run dev
```

Aplikasi akan berjalan di `http://localhost:5173`

## Test Accounts

Setelah database di-setup dengan seed data, gunakan akun berikut untuk testing:

### Admin
- Email: `admin@himatif.edu`
- Password: (sesuai yang Anda set di Supabase Auth)
- Hak Akses: Tambah proyek, lihat leaderboard, **tidak bisa** evaluasi

### Evaluator
- Email: `evaluator1@himatif.edu`, `evaluator2@himatif.edu`, `evaluator3@himatif.edu`
- Password: (sesuai yang Anda set di Supabase Auth)
- Hak Akses: Evaluasi proyek, lihat leaderboard, **tidak bisa** tambah proyek

## Struktur Folder

```
ebja-frontend/
├── src/
│   ├── components/          # Komponen React
│   │   ├── AdminPanel.jsx   # Form tambah proyek (admin only)
│   │   ├── Header.jsx       # Header dengan user info & logout
│   │   ├── Leaderboard.jsx  # Ranking proyek berdasarkan SAW
│   │   ├── LoginScreen.jsx  # Halaman login
│   │   ├── ProjectList.jsx  # Daftar proyek (evaluator only)
│   │   ├── ReviewForm.jsx   # Form evaluasi 2-tahap
│   │   └── Toast.jsx        # Notifikasi toast
│   ├── contexts/
│   │   └── ToastContext.jsx # Context untuk toast notifications
│   ├── hooks/
│   │   ├── useAuth.js       # Hook untuk autentikasi
│   │   ├── useLeaderboard.js # Hook untuk data leaderboard
│   │   └── useProjects.js   # Hook untuk data proyek
│   ├── lib/
│   │   └── supabase.js      # Supabase client config
│   ├── utils/
│   │   └── helpers.js       # Helper functions (SAW, validasi, dll)
│   ├── App.jsx              # Main app component
│   ├── main.jsx             # Entry point
│   └── index.css            # Global styles + Tailwind
├── .env.example             # Template environment variables
├── tailwind.config.js       # Tailwind configuration
└── package.json             # Dependencies
```

## Fitur Utama

### 1. Role-Based Access Control
- **Admin**: Dapat menambah proyek, tidak bisa evaluasi
- **Evaluator**: Dapat mengevaluasi proyek, tidak bisa menambah proyek

### 2. Two-Stage Evaluation Filter
- **Tahap 1**: Checklist Bukti Teknis (3 item wajib)
  - Data riil tersedia
  - Arsitektur logis
  - Dapat dieksekusi
- **Tahap 2**: Penilaian SAW (5 kriteria, skala 1-5)
  - Relevansi (30%)
  - Kualitas (25%)
  - Inovasi (20%)
  - Kelengkapan Data (15%)
  - Kemudahan Analisis (10%)

### 3. Immutable Evaluations
- Sekali submit, tidak bisa diubah
- Enforced di database level (unique constraint + RLS)

### 4. Real-time Updates
- Leaderboard update otomatis saat ada evaluasi baru
- Proyek baru langsung muncul di list evaluator
- Menggunakan Supabase Realtime subscriptions

### 5. Hard-Fail Barrier
- Evaluasi dengan checklist gagal disimpan tapi **tidak masuk perhitungan rata-rata**
- Ditampilkan sebagai "High Risk" di leaderboard

## Build untuk Production

```bash
npm run build
```

Output ada di folder `dist/`. Deploy ke hosting static (Vercel, Netlify, dll) atau jalankan lokal dengan:

```bash
npm run preview
```

## Troubleshooting

### Error: "Missing Supabase environment variables"

Pastikan file `.env` sudah dibuat dan berisi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.

### Error: "Auth user tidak punya profile"

User sudah signup di Supabase Auth tapi belum ada di tabel `users`. Solusi:

1. Pastikan trigger `on_auth_user_created` sudah dijalankan (lihat `database/06_auth_setup.sql`)
2. Atau link manual dengan:
   ```sql
   SELECT link_test_user_to_auth('email@user.com', 'AUTH_UID_DARI_DASHBOARD');
   ```

### Error: Upload PDF Gagal - "Bucket not found"

Bucket `project-pdfs` belum dibuat di Supabase Storage. Solusi:

1. Baca panduan di `SUPABASE_STORAGE_SETUP.md`
2. Buat bucket dengan nama persis `project-pdfs` (huruf kecil)
3. Set bucket ke Public
4. Tambahkan storage policies

**Alternative:** Gunakan URL eksternal (Google Drive, dll) tanpa upload file.

### Error: Upload PDF Gagal - "Access denied"

Storage policies belum diset. Solusi:

1. Buka Supabase Dashboard → Storage → `project-pdfs` → Policies
2. Tambahkan policy untuk SELECT (public) dan INSERT (authenticated)
3. Lihat contoh SQL di `SUPABASE_STORAGE_SETUP.md`

### Leaderboard tidak update real-time

1. Pastikan Supabase Realtime enabled di dashboard (Database → Replication)
2. Check browser console untuk error subscription
3. Verifikasi RLS policies allow SELECT untuk authenticated users

### Admin bisa evaluasi / Evaluator bisa tambah proyek

RLS policies belum di-setup dengan benar. Re-run `database/04_rls_policies.sql`.

### Admin Panel tidak muncul / CRUD tidak terlihat

1. Pastikan login dengan akun yang punya `role = 'admin'` di tabel `users`
2. Cek browser console untuk error
3. Verifikasi RLS policies untuk tabel `projects` sudah allow admin INSERT/UPDATE/DELETE

## Development Tips

### Hot Reload
Vite secara otomatis reload saat ada perubahan file. Tidak perlu restart server.

### Debug Supabase Queries
Buka Network tab di browser DevTools, filter "supabase.co" untuk lihat semua API calls.

### Test RLS Policies
Login sebagai admin dan evaluator dengan browser berbeda (atau incognito) untuk test access control.

## Referensi

- **PRD**: `../PRD_APP.md` - Spesifikasi lengkap fitur
- **Database Schema**: `../database/README.md` - Setup database
- **Implementation Plan**: `../IMPLEMENTATION_PLAN.md` - Roadmap implementasi
- **AGENTS Context**: `../AGENTS.md` - Konteks untuk AI development

## Kontribusi

Untuk development lebih lanjut, lihat `IMPLEMENTATION_PLAN.md` untuk fase-fase yang belum selesai.

## Lisensi

Proyek internal HIMATIF untuk evaluasi jurnal mahasiswa.
