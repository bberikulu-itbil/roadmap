# AGENTS.md — rules for AI agents working on RoadMap

RoadMap is the class teachers' and tutors' site (manage, plan, monitor a class) of Қостанай Білім-Инновация лицейі.
It is a companion of Key To Life (repo bberikulu-itbil/key-to-life): the same Supabase project, the same accounts
(ЖСН + password), the same tables and RLS. Owner: Bagdaulet. Talk to the owner in Kazakh.

## Rules
- Work on a branch and open a pull request; the owner merges. Never change repo settings, collaborators or secrets.
- No secrets in the repo: only the public Supabase URL and publishable key (`.env.production`).
- Real student data (names, ЖСН, photos) never goes into files, tests or issues; use demo names.
- Database changes (migrations, RPCs) live in the key-to-life repo (`supabase/migrations/`), not here.
- `src/ktl/` is a copy of Key To Life's class-management screens and everything they import (from key-to-life
  `web/src`, 1.32.0); `src/ktl/App.tsx` is a small stand-in that only provides `useMe`. When those screens change
  in Key To Life, copy the changed files here again. `screens/MyClass.tsx` and `screens/Council.tsx` (Ішкі кеңес)
  were removed from Key To Life: their only copy is here, edit them here (MyClass exports the student/staff
  pieces the «Оқушылар» card uses; Council takes `only`/`title` and exports `CouncilFor`). `screens/Surveys.tsx` here
  sends to the user's own classes only and has the «Социометрия» template (re-apply both when copying it again).
- Conduct notes use the area/kind system of `src/ktl/lib/conductAreas.ts` (copied from Key To Life): stats that count
  problems skip `positive` notes. «Тәртіп» (screens/Discipline.tsx) embeds the copied Conduct and Leaves screens.
- Sociometry results are private to the class teacher and the tutor (checked by the `sociometry` RPC). Show
  «назар аудару сигналдары» as facts with their reason, never as labels about a child. Pages that did not move open in Key To Life via `ktl()`.

## Stack and checks
Vite + React 18 + TypeScript + Tailwind v4, hash router, Key To Life tokens (`src/tokens.css`).
Before a PR: `npm ci && npm run lint && npm test && npm run build`.
Deploy: push to `main` → GitHub Actions → GitHub Pages (Settings → Pages → Source: GitHub Actions).
