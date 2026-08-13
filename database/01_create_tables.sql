-- =====================================================
-- EBJA Database Schema - Supabase PostgreSQL
-- Evidence-Based Journal Assessor v1.1
-- Created: 2026-08-13
-- =====================================================

-- Enable UUID extension (usually already enabled in Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- Table: users
-- Stores user profiles mapped to Supabase Auth
-- =====================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'evaluator')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster auth lookup
CREATE INDEX idx_users_auth_user_id ON users(auth_user_id);
CREATE INDEX idx_users_email ON users(email);

COMMENT ON TABLE users IS 'User profiles with role-based access control';
COMMENT ON COLUMN users.auth_user_id IS 'Maps to Supabase Auth user ID';
COMMENT ON COLUMN users.role IS 'admin: can manage projects, cannot evaluate | evaluator: can evaluate, cannot manage projects';

-- =====================================================
-- Table: projects
-- Stores journal projects for evaluation
-- =====================================================
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(500) NOT NULL,
    pdf_url TEXT,
    tech_evidence_url TEXT NOT NULL, -- WAJIB: Link ke repo/demo
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX idx_projects_created_at ON projects(created_at DESC);

COMMENT ON TABLE projects IS 'Academic projects submitted for journal evaluation';
COMMENT ON COLUMN projects.tech_evidence_url IS 'REQUIRED: GitHub/GitLab repo or demo URL for technical validation';

-- =====================================================
-- Table: criteria_weights
-- Dynamic SAW criteria weights (total must = 1.00)
-- =====================================================
CREATE TABLE criteria_weights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    criteria_key VARCHAR(50) NOT NULL UNIQUE,
    criteria_name VARCHAR(255) NOT NULL,
    weight NUMERIC(3,2) NOT NULL CHECK (weight >= 0 AND weight <= 1.00),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT check_criteria_key CHECK (criteria_key IN ('relevansi', 'kualitas', 'inovasi', 'data', 'analisis'))
);

COMMENT ON TABLE criteria_weights IS 'SAW criteria weights - total must equal 1.00';
COMMENT ON COLUMN criteria_weights.weight IS 'Weight value (0.00 - 1.00), sum of all weights must be 1.00';

-- =====================================================
-- Table: evaluations
-- Stores individual evaluations (immutable after submit)
-- =====================================================
CREATE TABLE evaluations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    evaluator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Stage 1: Evidence Checklist (Hard-Fail Barrier)
    checklist_answers JSONB NOT NULL DEFAULT '{}',
    checklist_passed BOOLEAN NOT NULL DEFAULT false,
    
    -- Stage 2: SAW Criteria Scores (1-5 scale)
    score_relevansi INTEGER NOT NULL CHECK (score_relevansi BETWEEN 1 AND 5),
    score_kualitas INTEGER NOT NULL CHECK (score_kualitas BETWEEN 1 AND 5),
    score_inovasi INTEGER NOT NULL CHECK (score_inovasi BETWEEN 1 AND 5),
    score_data INTEGER NOT NULL CHECK (score_data BETWEEN 1 AND 5),
    score_analisis INTEGER NOT NULL CHECK (score_analisis BETWEEN 1 AND 5),
    
    -- Calculated SAW score (cached for performance)
    total_saw_score NUMERIC(4,2) NOT NULL,
    
    -- Qualitative notes (optional, max 1000 chars)
    notes TEXT CHECK (LENGTH(notes) <= 1000),
    
    -- Audit trail
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Immutability constraint: One evaluation per evaluator per project
    CONSTRAINT unique_evaluator_project UNIQUE (project_id, evaluator_id)
);

-- Indexes for performance
CREATE INDEX idx_evaluations_project_id ON evaluations(project_id);
CREATE INDEX idx_evaluations_evaluator_id ON evaluations(evaluator_id);
CREATE INDEX idx_evaluations_checklist_passed ON evaluations(checklist_passed);
CREATE INDEX idx_evaluations_created_at ON evaluations(created_at DESC);

COMMENT ON TABLE evaluations IS 'Immutable evaluation records - cannot be updated after submission';
COMMENT ON COLUMN evaluations.checklist_answers IS 'JSONB storing evidence checklist results: {dataset: bool, architecture: bool, executable: bool}';
COMMENT ON COLUMN evaluations.checklist_passed IS 'true if all 3 checklist items passed - used to filter leaderboard';
COMMENT ON COLUMN evaluations.total_saw_score IS 'Weighted SAW score: SUM(score[i] * weight[i])';
COMMENT ON COLUMN evaluations.notes IS 'Optional qualitative review (max 1000 chars) - PRD §3.3';

-- =====================================================
-- Trigger: Update timestamps
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_criteria_weights_updated_at BEFORE UPDATE ON criteria_weights
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
