-- =====================================================
-- EBJA Seed Data
-- Initial data for testing and development
-- =====================================================

-- =====================================================
-- 1. Insert default criteria weights (PRD default: 30/25/20/15/10)
-- =====================================================

INSERT INTO criteria_weights (criteria_key, criteria_name, weight) VALUES
    ('relevansi', 'Relevansi Topik', 0.30),
    ('kualitas', 'Kualitas Proyek & Metode', 0.25),
    ('inovasi', 'Inovasi', 0.20),
    ('data', 'Kelengkapan Data', 0.15),
    ('analisis', 'Kemudahan Analisis', 0.10)
ON CONFLICT (criteria_key) DO UPDATE SET
    criteria_name = EXCLUDED.criteria_name,
    weight = EXCLUDED.weight;

-- Verify total = 1.00
DO $$
DECLARE
    total_weight NUMERIC;
BEGIN
    SELECT SUM(weight) INTO total_weight FROM criteria_weights;
    IF total_weight != 1.00 THEN
        RAISE EXCEPTION 'Total bobot tidak sama dengan 1.00: %', total_weight;
    END IF;
    RAISE NOTICE 'Bobot kriteria berhasil di-seed. Total: %', total_weight;
END $$;

-- =====================================================
-- 2. Create test users
-- NOTE: auth_user_id akan diisi setelah user signup via Supabase Auth
-- Untuk testing, kita buat placeholder yang bisa di-update nanti
-- =====================================================

-- Insert test admin (auth_user_id akan di-set setelah signup)
INSERT INTO users (id, full_name, email, role, auth_user_id) VALUES
    (uuid_generate_v4(), 'Admin HIMATIF', 'admin@himatif.edu', 'admin', NULL)
ON CONFLICT (email) DO NOTHING;

-- Insert test evaluators
INSERT INTO users (id, full_name, email, role, auth_user_id) VALUES
    (uuid_generate_v4(), 'Dr. Evaluator Satu', 'evaluator1@himatif.edu', 'evaluator', NULL),
    (uuid_generate_v4(), 'Dr. Evaluator Dua', 'evaluator2@himatif.edu', 'evaluator', NULL),
    (uuid_generate_v4(), 'Dr. Evaluator Tiga', 'evaluator3@himatif.edu', 'evaluator', NULL)
ON CONFLICT (email) DO NOTHING;

-- =====================================================
-- 3. Insert sample projects
-- =====================================================

-- Get admin user ID
DO $$
DECLARE
    admin_id UUID;
BEGIN
    SELECT id INTO admin_id FROM users WHERE email = 'admin@himatif.edu' LIMIT 1;
    
    -- Sample project 1: AI Classification
    INSERT INTO projects (title, pdf_url, tech_evidence_url, created_by) VALUES
        (
            'Klasifikasi Citra Penyakit Tanaman Menggunakan CNN',
            'https://drive.google.com/file/d/sample-pdf-1',
            'https://github.com/example/plant-disease-cnn',
            admin_id
        );
    
    -- Sample project 2: Recommendation System
    INSERT INTO projects (title, pdf_url, tech_evidence_url, created_by) VALUES
        (
            'Sistem Rekomendasi Buku Berbasis Collaborative Filtering',
            'https://drive.google.com/file/d/sample-pdf-2',
            'https://github.com/example/book-recommendation',
            admin_id
        );
    
    -- Sample project 3: Sentiment Analysis
    INSERT INTO projects (title, pdf_url, tech_evidence_url, created_by) VALUES
        (
            'Analisis Sentimen Media Sosial dengan BERT',
            'https://drive.google.com/file/d/sample-pdf-3',
            'https://github.com/example/sentiment-bert',
            admin_id
        );
    
    RAISE NOTICE 'Sample projects berhasil di-seed';
END $$;

-- =====================================================
-- 4. Insert sample evaluations (for testing leaderboard)
-- =====================================================

DO $$
DECLARE
    project1_id UUID;
    project2_id UUID;
    project3_id UUID;
    eval1_id UUID;
    eval2_id UUID;
    eval3_id UUID;
BEGIN
    -- Get project IDs
    SELECT id INTO project1_id FROM projects WHERE title LIKE '%CNN%' LIMIT 1;
    SELECT id INTO project2_id FROM projects WHERE title LIKE '%Collaborative%' LIMIT 1;
    SELECT id INTO project3_id FROM projects WHERE title LIKE '%BERT%' LIMIT 1;
    
    -- Get evaluator IDs
    SELECT id INTO eval1_id FROM users WHERE email = 'evaluator1@himatif.edu' LIMIT 1;
    SELECT id INTO eval2_id FROM users WHERE email = 'evaluator2@himatif.edu' LIMIT 1;
    SELECT id INTO eval3_id FROM users WHERE email = 'evaluator3@himatif.edu' LIMIT 1;
    
    -- Evaluations for Project 1 (CNN) - High scores, all passed
    INSERT INTO evaluations (
        project_id, evaluator_id, 
        checklist_answers, checklist_passed,
        score_relevansi, score_kualitas, score_inovasi, score_data, score_analisis,
        total_saw_score, notes
    ) VALUES
        (
            project1_id, eval1_id,
            '{"dataset": true, "architecture": true, "executable": true}'::jsonb, true,
            5, 4, 5, 4, 4, 0, -- total_saw_score akan dihitung otomatis
            'Proyek sangat baik. Dataset lengkap, arsitektur jelas, dan berjalan dengan baik.'
        ),
        (
            project1_id, eval2_id,
            '{"dataset": true, "architecture": true, "executable": true}'::jsonb, true,
            4, 5, 4, 5, 4, 0,
            'Implementasi solid, dokumentasi lengkap.'
        );
    
    -- Evaluations for Project 2 (Recommendation) - Mixed scores
    INSERT INTO evaluations (
        project_id, evaluator_id,
        checklist_answers, checklist_passed,
        score_relevansi, score_kualitas, score_inovasi, score_data, score_analisis,
        total_saw_score, notes
    ) VALUES
        (
            project2_id, eval1_id,
            '{"dataset": true, "architecture": true, "executable": true}'::jsonb, true,
            4, 3, 3, 4, 3, 0,
            'Bagus, namun metodologi perlu diperkuat.'
        ),
        (
            project2_id, eval3_id,
            '{"dataset": true, "architecture": false, "executable": true}'::jsonb, false,
            3, 3, 2, 3, 3, 0,
            'Arsitektur tidak jelas. Perlu revisi dokumentasi teknis.'
        );
    
    -- Evaluations for Project 3 (BERT) - One evaluation, passed
    INSERT INTO evaluations (
        project_id, evaluator_id,
        checklist_answers, checklist_passed,
        score_relevansi, score_kualitas, score_inovasi, score_data, score_analisis,
        total_saw_score, notes
    ) VALUES
        (
            project3_id, eval2_id,
            '{"dataset": true, "architecture": true, "executable": true}'::jsonb, true,
            5, 5, 4, 4, 5, 0,
            'Inovasi menarik, implementasi BERT sangat baik.'
        );
    
    RAISE NOTICE 'Sample evaluations berhasil di-seed';
END $$;

-- =====================================================
-- 5. Verification queries
-- =====================================================

-- Check criteria weights
SELECT 
    criteria_name, 
    weight,
    (weight * 100)::INTEGER || '%' as percentage
FROM criteria_weights
ORDER BY weight DESC;

-- Check users
SELECT 
    full_name, 
    email, 
    role,
    CASE WHEN auth_user_id IS NULL THEN 'Belum login' ELSE 'Sudah terhubung' END as auth_status
FROM users
ORDER BY role, created_at;

-- Check projects
SELECT 
    title,
    tech_evidence_url,
    created_at
FROM projects
ORDER BY created_at DESC;

-- Check leaderboard (project_rankings view)
SELECT 
    title,
    COALESCE(ROUND(avg_saw_score, 2), 0) as avg_score,
    jumlah_evaluator_valid,
    jumlah_gagal_ceklis,
    kategori,
    CASE WHEN is_high_risk THEN '⚠️ High Risk' ELSE '✅ Verified' END as status
FROM project_rankings
ORDER BY avg_saw_score DESC NULLS LAST;

-- =====================================================
-- Seed Data Summary
-- =====================================================

DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'EBJA Database Seed Completed!';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Criteria Weights: 5 kriteria (total 1.00)';
    RAISE NOTICE 'Users: 1 admin + 3 evaluators';
    RAISE NOTICE 'Projects: 3 sample projects';
    RAISE NOTICE 'Evaluations: 5 sample evaluations';
    RAISE NOTICE '';
    RAISE NOTICE 'Next Steps:';
    RAISE NOTICE '1. Setup Supabase Auth untuk test users';
    RAISE NOTICE '2. Update auth_user_id setelah users signup';
    RAISE NOTICE '3. Test RLS policies dengan authenticated users';
    RAISE NOTICE '========================================';
END $$;
