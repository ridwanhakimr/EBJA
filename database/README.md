# Setup Database EBJA

Panduan lengkap untuk setup database Supabase untuk aplikasi EBJA.

## Daftar File SQL

File SQL harus dieksekusi **berurutan** di Supabase SQL Editor:

1. **01_create_tables.sql** - Membuat semua tabel database
2. **02_add_constraints.sql** - Menambahkan constraints dan triggers
3. **03_create_views.sql** - Membuat views untuk leaderboard dan reporting
4. **04_rls_policies.sql** - Mengkonfigurasi Row Level Security
5. **05_seed_data.sql** - Mengisi data awal untuk testing
6. **06_auth_setup.sql** - Setup authentication triggers

## Langkah-langkah Setup

### 1. Buat Proyek Supabase Baru

1. Login ke [https://supabase.com](https://supabase.com)
2. Klik **New Project**
3. Isi detail:
   - **Name**: EBJA atau nama pilihan Anda
   - **Database Password**: Simpan dengan aman!
   - **Region**: Pilih Southeast Asia (Singapore) untuk latency lebih rendah
   - **Pricing Plan**: Free tier cukup untuk development

### 2. Eksekusi File SQL

Di Supabase Dashboard:

1. Buka **SQL Editor** (menu kiri)
2. Klik **New Query**
3. Copy-paste isi file SQL **berurutan** (01 → 06)
4. Klik **Run** untuk setiap file

**Catatan**: Tunggu setiap query selesai sebelum eksekusi query berikutnya.

### 3. Verifikasi Setup

Setelah semua file dieksekusi, jalankan query verifikasi ini:

```sql
-- Check tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check views
SELECT table_name 
FROM information_schema.views 
WHERE table_schema = 'public';

-- Check RLS status
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- Check seed data
SELECT COUNT(*) as total_users FROM users;
SELECT COUNT(*) as total_projects FROM projects;
SELECT COUNT(*) as total_evaluations FROM evaluations;
SELECT SUM(weight) as total_weight FROM criteria_weights;

-- Preview leaderboard
SELECT * FROM project_rankings;
```

Expected results:
- 4 tables (users, projects, criteria_weights, evaluations)
- 4 views (project_rankings, evaluation_details, user_statistics, project_summary)
- RLS enabled on all tables (rowsecurity = true)
- 4 users, 3 projects, 5 evaluations
- total_weight = 1.00

### 4. Setup Authentication

#### Opsi A: Pre-defined Users (Recommended)

Untuk test users yang sudah di-seed:

1. Buka **Authentication** → **Users** di Supabase dashboard
2. Klik **Add user** → **Create new user**
3. Masukkan email dari seed data:
   - `admin@himatif.edu`
   - `evaluator1@himatif.edu`
   - `evaluator2@himatif.edu`
   - `evaluator3@himatif.edu`
4. Set password untuk masing-masing
5. **PENTING**: Setelah create, copy `User UID` dan link ke tabel users:

```sql
-- Link auth user ke profile
SELECT link_test_user_to_auth('admin@himatif.edu', 'AUTH_UID_DARI_DASHBOARD');
SELECT link_test_user_to_auth('evaluator1@himatif.edu', 'AUTH_UID_DARI_DASHBOARD');
-- ... ulangi untuk semua test users
```

#### Opsi B: Auto Signup (Production)

1. Buka **Authentication** → **Providers**
2. Enable **Email** provider
3. Configure email templates (optional)
4. User baru akan otomatis dapat profile dengan role default = 'evaluator'

### 5. Dapatkan Credentials

Untuk koneksi frontend:

1. Buka **Settings** → **API**
2. Copy:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon/public key**: `eyJhbGc...` (untuk client-side)

Simpan di file `.env` nanti:
```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
```

## Testing RLS Policies

Untuk memastikan RLS bekerja dengan benar:

### Test 1: Admin tidak bisa evaluasi

```sql
-- Login sebagai admin (via SQL Editor sebagai superuser)
-- Coba insert evaluasi (harus GAGAL)
INSERT INTO evaluations (
    project_id, 
    evaluator_id, 
    checklist_answers, 
    checklist_passed,
    score_relevansi, score_kualitas, score_inovasi, score_data, score_analisis,
    total_saw_score
) 
SELECT 
    (SELECT id FROM projects LIMIT 1),
    (SELECT id FROM users WHERE role = 'admin' LIMIT 1),
    '{}'::jsonb,
    false,
    3, 3, 3, 3, 3,
    3.0;
-- Expected: ERROR - "Admin tidak diizinkan memberikan evaluasi"
```

### Test 2: Evaluasi immutable

```sql
-- Coba update evaluasi yang sudah ada (harus GAGAL)
UPDATE evaluations 
SET score_relevansi = 5 
WHERE id = (SELECT id FROM evaluations LIMIT 1);
-- Expected: ERROR - "Evaluasi tidak dapat diubah setelah submit"
```

### Test 3: Leaderboard filter

```sql
-- Pastikan project dengan failed checklist tidak masuk rata-rata
SELECT 
    title,
    avg_saw_score,
    jumlah_evaluator_valid,
    jumlah_gagal_ceklis
FROM project_rankings
WHERE jumlah_gagal_ceklis > 0;
-- Verifikasi: avg_saw_score hanya dari evaluasi dengan checklist_passed = true
```

## Troubleshooting

### Error: "relation already exists"

Jika ada error saat create table (sudah ada):

```sql
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
```

Lalu eksekusi ulang dari file 01.

### Error: "total bobot tidak sama dengan 1.00"

Check dan fix weights:

```sql
SELECT criteria_key, weight FROM criteria_weights;

-- Jika perlu reset:
UPDATE criteria_weights SET weight = 0.30 WHERE criteria_key = 'relevansi';
UPDATE criteria_weights SET weight = 0.25 WHERE criteria_key = 'kualitas';
UPDATE criteria_weights SET weight = 0.20 WHERE criteria_key = 'inovasi';
UPDATE criteria_weights SET weight = 0.15 WHERE criteria_key = 'data';
UPDATE criteria_weights SET weight = 0.10 WHERE criteria_key = 'analisis';
```

### RLS Policy tidak bekerja

Pastikan auth context di-set:

```sql
-- Check current auth context
SELECT auth.uid();
SELECT auth.role();

-- Jika NULL, berarti tidak ada active session
-- RLS policies hanya bekerja dengan authenticated users
```

## Next Steps

Setelah database setup selesai:

1. ✅ **Fase 1 Database**: Complete
2. 🔄 **Fase 3 Frontend**: Buat React app dan connect ke Supabase
3. 🔄 **Fase 5 Business Logic**: Implementasi SAW calculation dan form logic

Lihat `IMPLEMENTATION_PLAN.md` untuk detail selanjutnya.

## Database Schema Diagram

```
┌─────────────┐
│ auth.users  │ (Supabase Auth)
└──────┬──────┘
       │
       │ auth_user_id (FK)
       │
┌──────▼──────┐
│   users     │
│ - id        │
│ - full_name │
│ - email     │
│ - role      │◄────────────┐
└──────┬──────┘             │
       │ created_by (FK)    │ evaluator_id (FK)
       │                    │
┌──────▼──────┐      ┌──────┴──────────┐
│  projects   │      │  evaluations    │
│ - id        │◄─────┤ - project_id    │
│ - title     │      │ - evaluator_id  │
│ - tech_url  │      │ - checklist_*   │
└─────────────┘      │ - score_*       │
                     │ - total_saw     │
                     └─────────────────┘

┌────────────────────┐
│ criteria_weights   │
│ - criteria_key     │
│ - weight (0.00-1.00)│
│ SUM(weight) = 1.00 │
└────────────────────┘

Views:
├─ project_rankings (Leaderboard dengan filter checklist_passed)
├─ evaluation_details (Audit trail)
├─ user_statistics (User activity)
└─ project_summary (Admin dashboard)
```

## Kontak

Jika ada masalah saat setup database, cek:
- Supabase Logs: Dashboard → Logs
- SQL Editor History: SQL Editor → History
- Error messages di console

Referensi:
- PRD: `PRD_APP.md`
- Implementation Plan: `IMPLEMENTATION_PLAN.md`
- AGENTS context: `AGENTS.md`
