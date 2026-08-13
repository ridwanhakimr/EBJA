# EBJA - Evidence-Based Journal Assessor

Aplikasi web untuk evaluasi proyek jurnal akademik menggunakan metode SAW (Simple Additive Weighting) dengan validasi bukti teknis berbasis distributed evaluation system.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19.2-blue)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.3-06B6D4)

## 📖 Tentang Proyek

EBJA adalah sistem penilaian jurnal mahasiswa yang dirancang untuk menghilangkan bias subjektivitas dalam pemilihan objek penelitian. Sistem ini menggunakan metode SAW (Simple Additive Weighting) dengan filter ganda untuk memastikan objektifitas penilaian.

### Fitur Utama

- **Role-Based Access Control**: Pemisahan akses admin dan evaluator
- **Two-Stage Evaluation**: Ceklis bukti teknis + penilaian SAW
- **Immutable Evaluations**: Penilaian tidak dapat diubah setelah submit
- **Real-time Leaderboard**: Update otomatis saat ada penilaian baru
- **Multi-Evaluator System**: Agregasi penilaian dari multiple evaluator
- **Evidence-Based Validation**: Hard-fail barrier untuk proyek tanpa bukti teknis

## 🛠️ Tech Stack

| Teknologi | Versi | Fungsi |
|-----------|-------|--------|
| **React** | 19.2 | UI Framework |
| **Vite** | 8.2 | Build Tool & Dev Server |
| **Supabase** | 2.112 | Backend (PostgreSQL + Auth + Realtime) |
| **TailwindCSS** | 4.3 | CSS Framework |
| **Phosphor Icons** | 2.1 | Icon Library |
| **oxlint** | 1.75 | Fast Linter |

## 🚀 Quick Start

### Prasyarat

- Node.js 18+ dan npm
- Akun Supabase (gratis di [supabase.com](https://supabase.com))
- Git (untuk clone repository)

### 1. Clone Repository

```bash
git clone https://github.com/ridwanhakimr/EBJA.git
cd EBJA
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Database

Jalankan SQL scripts di folder `/database` secara berurutan:

```bash
# Di Supabase SQL Editor, jalankan file-file ini:
1. database/01_create_tables.sql
2. database/02_add_constraints.sql
3. database/03_create_views.sql
4. database/04_rls_policies.sql
5. database/05_seed_data.sql (optional)
6. database/06_auth_setup.sql
```

Lihat dokumentasi lengkap di [`database/README.md`](./database/README.md)

### 4. Konfigurasi Environment

Buat file `.env` dari template:

```bash
cp .env.example .env
```

Edit `.env` dengan credentials Supabase Anda:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

**Cara mendapatkan credentials:**

1. Buka [Supabase Dashboard](https://app.supabase.com)
2. Pilih project → Settings → API
3. Copy **Project URL** dan **anon public key**

### 5. Setup Storage (Optional)

Jika ingin fitur upload PDF, buat bucket storage:

```bash
# Di Supabase Dashboard → Storage
1. Create bucket: "project-pdfs"
2. Set sebagai Public
3. Jalankan SQL policies (lihat SUPABASE_STORAGE_SETUP.md)
```

**Alternative:** Gunakan URL eksternal (Google Drive, Dropbox) tanpa setup storage.

### 6. Jalankan Development Server

```bash
npm run dev
```

Aplikasi berjalan di **http://localhost:5173**

## 📁 Struktur Proyek

```
ebja-frontend/
├── database/               # SQL schemas dan migrations
│   ├── README.md          # Panduan setup database
│   ├── 01_create_tables.sql
│   ├── 02_add_constraints.sql
│   ├── 03_create_views.sql
│   ├── 04_rls_policies.sql
│   ├── 05_seed_data.sql
│   └── 06_auth_setup.sql
├── src/
│   ├── components/        # React components
│   │   ├── AdminPanel.jsx      # CRUD proyek (admin)
│   │   ├── ProjectList.jsx     # List proyek (evaluator)
│   │   ├── ReviewForm.jsx      # Form penilaian SAW
│   │   ├── Leaderboard.jsx     # Ranking real-time
│   │   ├── LoginScreen.jsx     # Autentikasi
│   │   ├── Header.jsx          # Navigation bar
│   │   └── Toast.jsx           # Notifikasi
│   ├── contexts/
│   │   └── ToastContext.jsx    # Toast state management
│   ├── hooks/
│   │   ├── useAuth.js          # Authentication hook
│   │   ├── useProjects.js      # Projects data hook
│   │   └── useLeaderboard.js   # Leaderboard hook
│   ├── lib/
│   │   └── supabase.js         # Supabase client config
│   ├── utils/
│   │   └── helpers.js          # SAW calculation & utilities
│   ├── App.jsx                 # Main app component
│   └── main.jsx                # Entry point
├── public/                # Static assets
├── .env.example           # Environment template
├── AGENTS.md              # Developer context
├── SUPABASE_STORAGE_SETUP.md  # Storage setup guide
└── README.md              # This file
```

## 🎯 Fitur & Arsitektur

### 1. Role-Based Access Control

**Admin:**
- Tambah/edit/hapus proyek
- Lihat leaderboard
- **Tidak bisa** menilai proyek (mencegah manipulasi)

**Evaluator:**
- Menilai proyek
- Lihat leaderboard
- **Tidak bisa** menambah proyek

### 2. Two-Stage Evaluation (Hard-Fail Barrier)

**Tahap 1: Checklist Bukti Teknis**
- Dataset riil tersedia (bukan AI-generated)
- Arsitektur sistem logis
- Aplikasi dapat dieksekusi

**Tahap 2: Penilaian SAW**
- 5 kriteria dengan bobot berbeda:
  - Relevansi (30%)
  - Kualitas (25%)
  - Inovasi (20%)
  - Kelengkapan Data (15%)
  - Kemudahan Analisis (10%)

**Catatan:** Proyek yang gagal checklist disimpan tapi **tidak masuk perhitungan rata-rata** di leaderboard.

### 3. SAW Calculation

```javascript
Total Score = Σ (score[i] × weight[i])
```

Skor dinormalisasi ke skala 1-5, hasil akhir berupa kategori:
- 4.00-5.00: Sangat Direkomendasikan
- 3.50-3.99: Direkomendasikan
- 3.00-3.49: Cukup
- <3.00: Kurang Direkomendasikan

### 4. Real-time Updates

Menggunakan Supabase Realtime untuk:
- Update leaderboard otomatis saat evaluasi baru
- Sinkronisasi data antar user
- Notifikasi perubahan data

### 5. Database Schema

**Tabel Utama:**
- `users` - User profiles dengan role
- `projects` - Proyek yang dinilai
- `evaluations` - Hasil penilaian (immutable)
- `criteria_weights` - Bobot kriteria SAW

**View:**
- `project_rankings` - Agregasi skor dengan ranking

Lihat diagram lengkap di [`database/README.md`](./database/README.md)

## 🧪 Testing

### Test Accounts

Setelah run seed data (`05_seed_data.sql`):

**Admin:**
```
Email: admin@himatif.edu
Password: (set di Supabase Auth)
```

**Evaluator:**
```
Email: evaluator1@himatif.edu, evaluator2@himatif.edu
Password: (set di Supabase Auth)
```

### Testing Checklist

- [ ] Admin dapat tambah proyek
- [ ] Admin tidak bisa submit evaluasi
- [ ] Evaluator dapat submit evaluasi
- [ ] Evaluator tidak bisa edit proyek
- [ ] Evaluasi tidak bisa diubah setelah submit
- [ ] Leaderboard update real-time
- [ ] Upload PDF berfungsi (jika storage di-setup)

## 🏗️ Build Production

```bash
npm run build
```

Output di folder `dist/`. Deploy ke:
- Vercel
- Netlify
- GitHub Pages
- Atau hosting static lainnya

Preview build:

```bash
npm run preview
```

## 🐛 Troubleshooting

### Error: "Missing Supabase environment variables"

**Solusi:** Pastikan file `.env` ada dan berisi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.

### Error: "Auth user tidak punya profile"

**Penyebab:** User ada di `auth.users` tapi tidak ada di tabel `users`.

**Solusi:**
1. Pastikan trigger `on_auth_user_created` sudah dijalankan
2. Atau link manual via SQL:
   ```sql
   SELECT link_test_user_to_auth('email@example.com', 'auth_uid_here');
   ```

### Error: "Bucket not found" saat upload PDF

**Penyebab:** Bucket `project-pdfs` belum dibuat.

**Solusi:**
1. Buat bucket di Supabase Dashboard → Storage
2. Nama bucket harus persis: `project-pdfs`
3. Set sebagai Public
4. Tambahkan storage policies (lihat `SUPABASE_STORAGE_SETUP.md`)

**Alternative:** Gunakan URL eksternal (Google Drive, dll).

### Leaderboard tidak update real-time

**Solusi:**
1. Enable Realtime di Supabase Dashboard → Database → Replication
2. Pilih tabel `evaluations` untuk replication
3. Cek browser console untuk error subscription

### Admin/Evaluator tidak bisa akses fitur

**Penyebab:** RLS policies belum dijalankan.

**Solusi:** Re-run `database/04_rls_policies.sql` di SQL Editor.

## 📚 Dokumentasi Lengkap

- **Database Setup:** [`database/README.md`](./database/README.md)
- **Storage Setup:** [`SUPABASE_STORAGE_SETUP.md`](./SUPABASE_STORAGE_SETUP.md)
- **Developer Guide:** [`AGENTS.md`](./AGENTS.md)

## 🤝 Kontribusi

Proyek ini dikembangkan untuk HIMATIF. Untuk kontribusi:

1. Fork repository
2. Buat branch baru (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buat Pull Request

## 📝 License

Proyek internal HIMATIF untuk evaluasi jurnal mahasiswa.

## 👥 Tim Pengembang

- **Developer:** [Ridwan Hakim R](https://github.com/ridwanhakimr)
- **Organization:** HIMATIF (Himpunan Mahasiswa Teknik Informatika)

## 📧 Kontak

Untuk pertanyaan atau dukungan, hubungi:
- GitHub Issues: [EBJA Issues](https://github.com/ridwanhakimr/EBJA/issues)
- Email: (contact email)

---

**Dibuat dengan ❤️ oleh HIMATIF**
