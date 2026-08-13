-- =====================================================
-- EBJA Row Level Security (RLS) Policies
-- PRD §3.1 - Role-based access control
-- =====================================================

-- =====================================================
-- Enable RLS on all tables
-- =====================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE criteria_weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluations ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- Helper function: Get current user's role
-- =====================================================

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS VARCHAR AS $$
    SELECT role FROM users WHERE auth_user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

COMMENT ON FUNCTION get_user_role() IS 'Returns role of currently authenticated user';

-- =====================================================
-- USERS table policies
-- =====================================================

-- Users can read all user profiles (needed for displaying evaluator names)
CREATE POLICY "Users can view all profiles"
    ON users FOR SELECT
    USING (true);

-- Users can update their own profile only
CREATE POLICY "Users can update own profile"
    ON users FOR UPDATE
    USING (auth_user_id = auth.uid());

-- Only system can insert users (handled by auth trigger)
-- No public insert policy needed

COMMENT ON POLICY "Users can view all profiles" ON users IS 'All authenticated users can read user profiles';

-- =====================================================
-- PROJECTS table policies
-- =====================================================

-- Everyone can read projects
CREATE POLICY "Everyone can view projects"
    ON projects FOR SELECT
    USING (true);

-- Only admins can insert projects
CREATE POLICY "Admins can create projects"
    ON projects FOR INSERT
    WITH CHECK (get_user_role() = 'admin');

-- Only admins can update projects
CREATE POLICY "Admins can update projects"
    ON projects FOR UPDATE
    USING (get_user_role() = 'admin');

-- Only admins can delete projects
CREATE POLICY "Admins can delete projects"
    ON projects FOR DELETE
    USING (get_user_role() = 'admin');

COMMENT ON POLICY "Admins can create projects" ON projects IS 'PRD §3.1 - Only admins can manage projects';

-- =====================================================
-- CRITERIA_WEIGHTS table policies
-- =====================================================

-- Everyone can read weights (needed for SAW calculation)
CREATE POLICY "Everyone can view criteria weights"
    ON criteria_weights FOR SELECT
    USING (true);

-- Only admins can update weights
CREATE POLICY "Admins can update criteria weights"
    ON criteria_weights FOR UPDATE
    USING (get_user_role() = 'admin');

-- Only admins can insert weights (initial setup)
CREATE POLICY "Admins can insert criteria weights"
    ON criteria_weights FOR INSERT
    WITH CHECK (get_user_role() = 'admin');

COMMENT ON POLICY "Everyone can view criteria weights" ON criteria_weights IS 'Weights must be readable for SAW calculation';

-- =====================================================
-- EVALUATIONS table policies (CRITICAL)
-- =====================================================

-- Everyone can read evaluations (needed for leaderboard)
CREATE POLICY "Everyone can view evaluations"
    ON evaluations FOR SELECT
    USING (true);

-- Only evaluators can insert evaluations (own records only)
CREATE POLICY "Evaluators can create own evaluations"
    ON evaluations FOR INSERT
    WITH CHECK (
        get_user_role() = 'evaluator' AND 
        evaluator_id = (SELECT id FROM users WHERE auth_user_id = auth.uid())
    );

-- CRITICAL: No UPDATE policy - enforced by trigger
-- CRITICAL: Admins CANNOT insert evaluations (prevents manipulation per PRD §3.1)

-- Only allow delete for cleanup (optional - can be removed for stricter immutability)
CREATE POLICY "Admins can delete evaluations for cleanup"
    ON evaluations FOR DELETE
    USING (get_user_role() = 'admin');

COMMENT ON POLICY "Evaluators can create own evaluations" ON evaluations IS 'PRD §3.1 - Evaluators can evaluate, admins cannot (prevents manipulation)';

-- =====================================================
-- Additional Security: Prevent admin evaluations at DB level
-- =====================================================

CREATE OR REPLACE FUNCTION prevent_admin_evaluation()
RETURNS TRIGGER AS $$
DECLARE
    user_role VARCHAR;
BEGIN
    SELECT role INTO user_role FROM users WHERE id = NEW.evaluator_id;
    
    IF user_role = 'admin' THEN
        RAISE EXCEPTION 'Admin tidak diizinkan memberikan evaluasi (PRD §3.1 - mencegah manipulasi)';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_admin_cannot_evaluate
    BEFORE INSERT ON evaluations
    FOR EACH ROW EXECUTE FUNCTION prevent_admin_evaluation();

COMMENT ON FUNCTION prevent_admin_evaluation() IS 'PRD §3.1 - Critical: Prevents admins from evaluating projects to avoid manipulation';

-- =====================================================
-- Grant access to authenticated users
-- =====================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO authenticated;

-- Grant access to tables
GRANT SELECT ON users TO authenticated;
GRANT SELECT ON projects TO authenticated;
GRANT SELECT ON criteria_weights TO authenticated;
GRANT SELECT ON evaluations TO authenticated;

-- Grant insert to evaluators (controlled by RLS)
GRANT INSERT ON evaluations TO authenticated;

-- Grant admin operations (controlled by RLS)
GRANT INSERT, UPDATE, DELETE ON projects TO authenticated;
GRANT INSERT, UPDATE ON criteria_weights TO authenticated;

-- Grant access to views
GRANT SELECT ON project_rankings TO authenticated;
GRANT SELECT ON evaluation_details TO authenticated;
GRANT SELECT ON user_statistics TO authenticated;
GRANT SELECT ON project_summary TO authenticated;

-- =====================================================
-- Security Summary
-- =====================================================

-- Admin can:
-- ✅ Create/Update/Delete projects
-- ✅ View all evaluations (read-only)
-- ✅ Update criteria weights
-- ❌ Cannot create evaluations (prevented by RLS + trigger)

-- Evaluator can:
-- ✅ View all projects
-- ✅ Create own evaluations (one per project)
-- ✅ View all evaluations and leaderboard
-- ❌ Cannot update own evaluations (immutable)
-- ❌ Cannot create/edit/delete projects
