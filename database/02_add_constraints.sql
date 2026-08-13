-- =====================================================
-- EBJA Database Constraints
-- Additional constraints and validation rules
-- =====================================================

-- =====================================================
-- Constraint: Validate total weights = 1.00
-- =====================================================

-- Function to check total weights
CREATE OR REPLACE FUNCTION check_total_weights()
RETURNS TRIGGER AS $$
DECLARE
    total_weight NUMERIC;
BEGIN
    SELECT SUM(weight) INTO total_weight FROM criteria_weights;
    
    IF total_weight IS NULL THEN
        -- Allow first insert
        RETURN NEW;
    END IF;
    
    IF total_weight != 1.00 THEN
        RAISE EXCEPTION 'Total bobot kriteria harus sama dengan 1.00, saat ini: %', total_weight;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER validate_total_weights
    AFTER INSERT OR UPDATE ON criteria_weights
    FOR EACH ROW EXECUTE FUNCTION check_total_weights();

COMMENT ON FUNCTION check_total_weights() IS 'Ensures sum of all criteria weights equals 1.00 (PRD §4 requirement)';

-- =====================================================
-- Constraint: Prevent evaluation updates (immutability)
-- =====================================================

CREATE OR REPLACE FUNCTION prevent_evaluation_update()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Evaluasi tidak dapat diubah setelah submit (immutable per PRD §3.3)';
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_evaluation_update_trigger
    BEFORE UPDATE ON evaluations
    FOR EACH ROW EXECUTE FUNCTION prevent_evaluation_update();

COMMENT ON FUNCTION prevent_evaluation_update() IS 'Enforces evaluation immutability - no updates allowed after submission';

-- =====================================================
-- Constraint: Calculate SAW score on insert
-- =====================================================

CREATE OR REPLACE FUNCTION calculate_saw_score()
RETURNS TRIGGER AS $$
DECLARE
    w_relevansi NUMERIC;
    w_kualitas NUMERIC;
    w_inovasi NUMERIC;
    w_data NUMERIC;
    w_analisis NUMERIC;
    calculated_score NUMERIC;
BEGIN
    -- Fetch current weights
    SELECT weight INTO w_relevansi FROM criteria_weights WHERE criteria_key = 'relevansi';
    SELECT weight INTO w_kualitas FROM criteria_weights WHERE criteria_key = 'kualitas';
    SELECT weight INTO w_inovasi FROM criteria_weights WHERE criteria_key = 'inovasi';
    SELECT weight INTO w_data FROM criteria_weights WHERE criteria_key = 'data';
    SELECT weight INTO w_analisis FROM criteria_weights WHERE criteria_key = 'analisis';
    
    -- Calculate weighted score
    calculated_score := 
        (NEW.score_relevansi * w_relevansi) +
        (NEW.score_kualitas * w_kualitas) +
        (NEW.score_inovasi * w_inovasi) +
        (NEW.score_data * w_data) +
        (NEW.score_analisis * w_analisis);
    
    -- Update the total_saw_score
    NEW.total_saw_score := ROUND(calculated_score, 2);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_calculate_saw_score
    BEFORE INSERT ON evaluations
    FOR EACH ROW EXECUTE FUNCTION calculate_saw_score();

COMMENT ON FUNCTION calculate_saw_score() IS 'Automatically calculates total_saw_score based on current weights';

-- =====================================================
-- Foreign Key Cascade Rules (already defined in tables)
-- =====================================================

-- Documented here for reference:
-- 1. users.auth_user_id -> auth.users(id) ON DELETE CASCADE
--    When Supabase auth user deleted, profile deleted
--
-- 2. projects.created_by -> users(id) ON DELETE SET NULL
--    When user deleted, projects remain but created_by set to NULL
--
-- 3. evaluations.project_id -> projects(id) ON DELETE CASCADE
--    When project deleted, all its evaluations deleted
--
-- 4. evaluations.evaluator_id -> users(id) ON DELETE CASCADE
--    When user deleted, their evaluations deleted
