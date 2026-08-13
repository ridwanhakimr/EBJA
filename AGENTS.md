# AGENTS.md

## Project Context

**EBJA Frontend** — React + Vite + Supabase for distributed academic journal evaluation using SAW (Simple Additive Weighting).

Follows PRD in `../PRD_APP.md`. HTML prototype at `../sistem_evaluasi_jurnal_terdistribusi.html` used Firebase; this uses Supabase PostgreSQL.

---

## Dev Commands

```bash
npm install          # Install dependencies
npm run dev          # Dev server → http://localhost:5173
npm run build        # Production build → dist/
npm run preview      # Preview production build
npm run lint         # Run oxlint (no auto-fix available)
```

No test suite configured. Manual testing required.

---

## Critical Business Rules

### Evidence Checklist (Stage 1) — NOT IMPLEMENTED

**PRD requires** 3-item evidence checklist before SAW scoring (dataset availability, architecture logic, executable system). Current `ReviewForm.jsx` hardcodes `checklist_passed: true` and `checklist_answers: { verified: true }` at lines 60-61. This bypasses the hard-fail barrier specified in PRD §3.3.

`validateChecklist()` exists in `helpers.js:38` but is unused. If implementing, failed checklist should still save evaluation but set `checklist_passed = false` so database view excludes it from leaderboard average.

### SAW Scoring (Current Implementation)

`ReviewForm.jsx:7-236` implements:
- 5 criteria sliders (1-5 scale): relevansi, kualitas, inovasi, data, analisis
- Weights fetched from `criteria_weights` table (lines 24-42), falls back to `DEFAULT_WEIGHTS` in `helpers.js:83`
- `calculateSAW()` from `helpers.js:2` computes weighted sum
- Notes field (max 1000 chars, optional) per PRD requirement

### Immutable Evaluations

Once submitted, evaluations cannot be edited. Enforced by:
- Database: `UNIQUE (project_id, evaluator_id)` constraint triggers error code `23505`
- Frontend: Handled in `ReviewForm.jsx:84-86`, shows toast "Anda sudah menilai proyek ini sebelumnya"
- UI: Projects already reviewed shown as locked in `ProjectList.jsx`

### Role-Based Access Control

- **Admin** (`role = 'admin'`): Can add projects via `AdminPanel.jsx`. **Cannot** submit evaluations (RLS policy blocks at database level).
- **Evaluator** (`role = 'evaluator'`): Can submit evaluations via `ReviewForm.jsx`. **Cannot** add/delete projects (no UI access + RLS blocks).

Role check in `src/hooks/useAuth.js:59-60` returns `isAdmin` and `isEvaluator` booleans.

---

## Architecture Notes

### State Management

- **Auth**: Custom hook `useAuth()` wraps Supabase Auth session + profile loading from `users` table
- **Data Fetching**: Custom hooks per domain:
  - `useProjects()` — fetches projects with evaluation status for current user
  - `useLeaderboard()` — subscribes to `project_rankings` view with Supabase Realtime
- **Toast Notifications**: Context-based (`ToastContext.jsx`) to avoid prop drilling

### Real-time Updates

Leaderboard uses Supabase Realtime subscriptions (`useLeaderboard.js`):
- Subscribes to `evaluations` table changes
- Re-fetches `project_rankings` view on INSERT events
- Automatically reflects new evaluations without manual refresh

### Supabase Client Config

Created in `src/lib/supabase.js:12-22`:
- `persistSession: true` — keeps users logged in across page refreshes
- `autoRefreshToken: true` — handles token expiry automatically
- Realtime configured with `eventsPerSecond: 10` rate limit

---

## Environment Setup

**Required**: `.env` file with Supabase credentials (see `.env.example`):

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
```

Get credentials from Supabase Dashboard → Settings → API.

**Missing env check**: `src/lib/supabase.js:6-10` throws error if variables not set. Vite requires `VITE_` prefix for client-side access.

---

## Database Dependencies

### Required Tables (setup via `../database/*.sql`)

- `users` — must have `auth_user_id` mapped to Supabase Auth UID
- `projects` — requires `tech_evidence_url` (mandatory field)
- `evaluations` — stores `checklist_answers` (JSONB), individual scores, `total_saw_score`, `notes`
- `criteria_weights` — dynamic weight configuration (defaults in `helpers.js:83-89`)

### Required View

`project_rankings` — **critical** for leaderboard. Must calculate `AVG(total_saw_score)` only from evaluations WHERE `checklist_passed = true`. Failed evaluations counted separately in `jumlah_gagal_ceklis` column.

See `../database/03_create_views.sql` for view definition.

### Auth Linking

Users must exist in BOTH:
1. `auth.users` (Supabase Auth) — for login
2. `public.users` (app table) — for profile/role

Link via trigger or manual SQL (see `../database/06_auth_setup.sql`). If user logs in but has no profile, frontend shows error in `useAuth.js:47`.

---

## Key Files

- `src/App.jsx` — main layout, role-based panel switching
- `src/components/ReviewForm.jsx` — two-stage evaluation form (evidence checklist + SAW scoring)
- `src/components/Leaderboard.jsx` — displays `project_rankings` view with category labels
- `src/utils/helpers.js` — SAW calculation, category labels, validation logic
- `src/hooks/useAuth.js` — auth session + profile loading with role flags

---

## Styling Approach

TailwindCSS v4 with utility-first classes. No custom component library. Uses Phosphor Icons (`@phosphor-icons/react`) for UI icons.

**Config**: `tailwind.config.js` uses default config (no custom theme extensions).

---

## Known Constraints

- **No TypeScript**: Plain JS with JSX
- **No form validation library**: Manual validation in components
- **No state management library**: React Context + hooks only
- **No routing**: Single-page app with conditional rendering
- **Linting**: oxlint configured (`.oxlintrc.json`) but no auto-fix. Check React hooks rules.

---

## Testing Strategy

**Manual testing required**:
1. Test with 2+ browser sessions (admin + evaluator roles)
2. Verify RLS: Admin should NOT be able to submit evaluations (check Network tab for 403/policy errors)
3. Verify immutability: Try reviewing same project twice (should show toast error)
4. Verify leaderboard exclusion: Submit evaluation with failed checklist, confirm it doesn't affect average score

**No automated tests** configured. Consider adding Vitest for SAW calculation tests in `helpers.js`.

---

## Common Issues

### "Auth user tidak punya profile"

User logged in to Supabase Auth but missing from `users` table. Fix:
1. Check `users.auth_user_id` matches Auth UID
2. Run trigger setup from `../database/06_auth_setup.sql`
3. Or manually link: `SELECT link_test_user_to_auth('email', 'auth_uid')`

### Leaderboard not updating real-time

1. Check Supabase Realtime enabled in dashboard (Database → Replication)
2. Check browser console for subscription errors
3. Verify RLS policies allow SELECT for authenticated users

### Weights not loading in ReviewForm

`criteria_weights` table empty or weight sum ≠ 1.00. Falls back to `DEFAULT_WEIGHTS` in `helpers.js:83`. Fix via SQL or seed data.

### Admin upload PDF fails - "Bucket not found"

Supabase Storage bucket `project-pdfs` not created. Fix:
1. Read `SUPABASE_STORAGE_SETUP.md` for complete guide
2. Create bucket named exactly `project-pdfs` (lowercase)
3. Set bucket to Public
4. Add storage policies (SELECT for public, INSERT for authenticated)

**Alternative:** Use external URL (Google Drive, Dropbox) instead of file upload.

### Admin CRUD not visible

1. Verify login with account that has `role = 'admin'` in `users` table
2. Check browser console for errors
3. Verify RLS policies on `projects` table allow admin INSERT/UPDATE/DELETE
4. Check `AdminPanel.jsx:24-38` - `fetchProjects()` logs to console

---

## Related Docs

- `../PRD_APP.md` — full business requirements and database schema
- `../database/README.md` — database setup instructions and SQL execution order
- `../AGENTS.md` — parent project context (explains HTML prototype vs this implementation)
