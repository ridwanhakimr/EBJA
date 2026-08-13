-- =====================================================
-- EBJA Project Rankings View
-- PRD §4.2 - Aggregates SAW scores excluding failed validations
-- =====================================================

CREATE OR REPLACE VIEW project_rankings AS
SELECT
    p.id AS project_id,
    p.title,
    p.pdf_url,
    p.tech_evidence_url,
    
    -- Average SAW score (only from passed validations)
    AVG(e.total_saw_score) FILTER (WHERE e.checklist_passed = true) AS avg_saw_score,
    
    -- Count of valid evaluations (passed checklist)
    COUNT(e.id) FILTER (WHERE e.checklist_passed = true) AS jumlah_evaluator_valid,
    
    -- Count of failed validations (for transparency)
    COUNT(e.id) FILTER (WHERE e.checklist_passed = false) AS jumlah_gagal_ceklis,
    
    -- Total evaluations (all)
    COUNT(e.id) AS total_evaluasi,
    
    -- Category label based on average score (PRD §3.2)
    CASE
        WHEN AVG(e.total_saw_score) FILTER (WHERE e.checklist_passed = true) >= 4.00 THEN 'Sangat Direkomendasikan'
        WHEN AVG(e.total_saw_score) FILTER (WHERE e.checklist_passed = true) >= 3.50 THEN 'Direkomendasikan'
        WHEN AVG(e.total_saw_score) FILTER (WHERE e.checklist_passed = true) >= 3.00 THEN 'Cukup'
        WHEN AVG(e.total_saw_score) FILTER (WHERE e.checklist_passed = true) IS NOT NULL THEN 'Kurang Direkomendasikan'
        ELSE NULL
    END AS kategori,
    
    -- Risk flag (any failed validation = high risk)
    (COUNT(e.id) FILTER (WHERE e.checklist_passed = false) > 0) AS is_high_risk,
    
    p.created_at
FROM projects p
LEFT JOIN evaluations e ON e.project_id = p.id
GROUP BY p.id, p.title, p.pdf_url, p.tech_evidence_url, p.created_at
ORDER BY avg_saw_score DESC NULLS LAST, p.created_at DESC;

COMMENT ON VIEW project_rankings IS 'PRD §4.2 - Leaderboard view that excludes failed checklist evaluations from average calculation';

-- =====================================================
-- View: Evaluation Details (for Admin Audit Trail)
-- =====================================================

CREATE OR REPLACE VIEW evaluation_details AS
SELECT
    e.id AS evaluation_id,
    p.title AS project_title,
    u.full_name AS evaluator_name,
    u.email AS evaluator_email,
    e.checklist_passed,
    e.checklist_answers,
    e.score_relevansi,
    e.score_kualitas,
    e.score_inovasi,
    e.score_data,
    e.score_analisis,
    e.total_saw_score,
    e.notes,
    e.created_at
FROM evaluations e
JOIN projects p ON e.project_id = p.id
JOIN users u ON e.evaluator_id = u.id
ORDER BY e.created_at DESC;

COMMENT ON VIEW evaluation_details IS 'Detailed evaluation history for audit trail (PRD §6 - Audit Trail)';

-- =====================================================
-- View: User Statistics
-- =====================================================

CREATE OR REPLACE VIEW user_statistics AS
SELECT
    u.id AS user_id,
    u.full_name,
    u.email,
    u.role,
    
    -- For evaluators: count of evaluations
    COUNT(e.id) FILTER (WHERE u.role = 'evaluator') AS total_evaluations,
    COUNT(e.id) FILTER (WHERE u.role = 'evaluator' AND e.checklist_passed = true) AS evaluations_passed,
    COUNT(e.id) FILTER (WHERE u.role = 'evaluator' AND e.checklist_passed = false) AS evaluations_failed,
    
    -- For admins: count of projects created
    COUNT(p.id) FILTER (WHERE u.role = 'admin') AS projects_created,
    
    u.created_at
FROM users u
LEFT JOIN evaluations e ON e.evaluator_id = u.id AND u.role = 'evaluator'
LEFT JOIN projects p ON p.created_by = u.id AND u.role = 'admin'
GROUP BY u.id, u.full_name, u.email, u.role, u.created_at
ORDER BY u.created_at DESC;

COMMENT ON VIEW user_statistics IS 'User activity summary for dashboard';

-- =====================================================
-- View: Project Summary (for Admin Dashboard)
-- =====================================================

CREATE OR REPLACE VIEW project_summary AS
SELECT
    p.id AS project_id,
    p.title,
    p.tech_evidence_url,
    u.full_name AS created_by_name,
    COUNT(e.id) AS total_evaluations,
    COUNT(e.id) FILTER (WHERE e.checklist_passed = true) AS passed_evaluations,
    COUNT(e.id) FILTER (WHERE e.checklist_passed = false) AS failed_evaluations,
    AVG(e.total_saw_score) FILTER (WHERE e.checklist_passed = true) AS avg_score,
    p.created_at,
    p.updated_at
FROM projects p
LEFT JOIN users u ON p.created_by = u.id
LEFT JOIN evaluations e ON e.project_id = p.id
GROUP BY p.id, p.title, p.tech_evidence_url, u.full_name, p.created_at, p.updated_at
ORDER BY p.created_at DESC;

COMMENT ON VIEW project_summary IS 'Quick project overview with evaluation statistics';
