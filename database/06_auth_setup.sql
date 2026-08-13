-- =====================================================
-- EBJA Authentication Setup
-- Auto-create user profile on Supabase Auth signup
-- =====================================================

-- =====================================================
-- Function: Handle new user signup
-- Automatically creates user profile when auth user is created
-- =====================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (auth_user_id, full_name, email, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'role', 'evaluator') -- default role
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Trigger: Create user profile on auth signup
-- =====================================================

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

COMMENT ON FUNCTION handle_new_user() IS 'Auto-creates user profile in public.users when Supabase Auth user signs up';

-- =====================================================
-- Function: Sync user email updates
-- =====================================================

CREATE OR REPLACE FUNCTION public.handle_user_email_update()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.users
    SET email = NEW.email
    WHERE auth_user_id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_email_updated
    AFTER UPDATE OF email ON auth.users
    FOR EACH ROW
    WHEN (OLD.email IS DISTINCT FROM NEW.email)
    EXECUTE FUNCTION public.handle_user_email_update();

COMMENT ON FUNCTION handle_user_email_update() IS 'Syncs email changes from auth.users to public.users';

-- =====================================================
-- Helper: Get current user ID from public.users table
-- =====================================================

CREATE OR REPLACE FUNCTION get_current_user_id()
RETURNS UUID AS $$
    SELECT id FROM public.users WHERE auth_user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

COMMENT ON FUNCTION get_current_user_id() IS 'Returns current user ID from public.users table based on auth session';

-- =====================================================
-- Helper: Check if current user is admin
-- =====================================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS(
        SELECT 1 FROM public.users 
        WHERE auth_user_id = auth.uid() 
        AND role = 'admin'
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

COMMENT ON FUNCTION is_admin() IS 'Returns true if current authenticated user is an admin';

-- =====================================================
-- Helper: Check if current user is evaluator
-- =====================================================

CREATE OR REPLACE FUNCTION is_evaluator()
RETURNS BOOLEAN AS $$
    SELECT EXISTS(
        SELECT 1 FROM public.users 
        WHERE auth_user_id = auth.uid() 
        AND role = 'evaluator'
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

COMMENT ON FUNCTION is_evaluator() IS 'Returns true if current authenticated user is an evaluator';

-- =====================================================
-- Function: Update auth_user_id for existing test users
-- Use this to link existing test users to their auth accounts
-- =====================================================

CREATE OR REPLACE FUNCTION link_test_user_to_auth(
    user_email TEXT,
    auth_uid UUID
)
RETURNS VOID AS $$
BEGIN
    UPDATE public.users
    SET auth_user_id = auth_uid
    WHERE email = user_email;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User dengan email % tidak ditemukan', user_email;
    END IF;
    
    RAISE NOTICE 'User % berhasil di-link ke auth UID %', user_email, auth_uid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION link_test_user_to_auth IS 'Manual linking of test users to Supabase Auth UIDs after signup';

-- =====================================================
-- Auth Setup Instructions
-- =====================================================

COMMENT ON SCHEMA public IS '
==============================================
EBJA Authentication Setup - Instructions
==============================================

UNTUK DEVELOPMENT/TESTING:

1. Buat akun di Supabase dashboard untuk test users:
   - admin@himatif.edu (role: admin)
   - evaluator1@himatif.edu (role: evaluator)
   - evaluator2@himatif.edu (role: evaluator)
   - evaluator3@himatif.edu (role: evaluator)

2. Setelah signup via Supabase Auth, user profile akan otomatis dibuat
   dengan trigger handle_new_user()

3. PENTING: Set role saat signup dengan metadata:
   {
     "full_name": "Nama User",
     "role": "admin" atau "evaluator"
   }

4. Atau, jika sudah ada user di tabel users (dari seed),
   link manual dengan fungsi:
   SELECT link_test_user_to_auth(''admin@himatif.edu'', ''auth_uid_here'');

UNTUK PRODUCTION:

1. Enable Email Auth di Supabase dashboard
2. Configure email templates
3. User signup akan otomatis create profile dengan role default "evaluator"
4. Admin harus manually promote user ke role "admin" jika diperlukan

==============================================
';
