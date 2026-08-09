# Movyza

A modern, responsive movie, TV‑series & anime streaming front‑end built with **React + Vite + Tailwind CSS**. It ships with a full demo catalog and a local mock backend so it runs with **zero configuration**, and it upgrades transparently to **Supabase** (auth + Postgres) the moment you add two environment variables.

> ⚠️ **Content notice:** This project does **not** bundle any copyrighted media. The seed catalog uses fictional original titles pointing at Google's public sample MP4s and a public HLS test stream. Replace every `videoUrl` with your own **legally licensed** sources before any public deployment.

---

## Features

- **Browse** movies and TV series with rich poster cards and hover previews
- **Search** with debounced live results
- **Filter & sort** by genre, year, language, rating
- **Title details** — backdrop, cast, trailer, related titles, watch/watchlist actions
- **HTML5 player** with play/pause, volume, scrubbing, playback speed, fullscreen, subtitles, auto‑resume, and next‑episode for series (MP4 **and** HLS via on‑demand `hls.js`)
- **Watchlist** and **Continue Watching**
- **Auth** — register, login, logout, protected routes, admin role
- **Admin console** — create/edit/delete titles, manage seasons & episodes, manage users, reset the demo catalog
- **Responsive** mobile → desktop, dark streaming‑grade UI, loading/empty/error states throughout

---

## Tech stack

| Area        | Choice                                   |
| ----------- | ---------------------------------------- |
| Framework   | React 18 + Vite 5                        |
| Styling     | Tailwind CSS 3                           |
| Routing     | React Router DOM 6                       |
| Icons       | lucide-react                             |
| Animation   | framer-motion                            |
| Backend     | Supabase (optional) or local demo store  |
| Streaming   | Native HTML5 + hls.js (loaded on demand) |

---

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173. With no `.env` file the app runs in **demo mode** against a local, seeded catalog.

### Demo accounts

| Role  | Email                   | Password   |
| ----- | ----------------------- | ---------- |
| Admin | admin@streamverse.test  | admin123   |
| User  | demo@streamverse.test   | demo123    |

Sign in as the admin account to reach the console at `/admin`.

---

## Enabling Supabase (optional)

The app auto‑detects Supabase: if **both** env vars below are present it uses the real backend; otherwise it falls back to the local demo store. No code changes required.

1. Create a project at [supabase.com](https://supabase.com).
2. Copy `.env.example` to `.env` and fill in your project's values:

   ```bash
   cp .env.example .env
   ```

   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR-PUBLIC-ANON-KEY
   ```

3. In the Supabase SQL editor, run the schema in [`supabase/schema.sql`](supabase/schema.sql). It creates the `profiles`, `content`, `favorites`, and `watch_history` tables and their Row‑Level Security policies.
4. Restart `npm run dev`.

### Security notes

- Only the **public anon key** is ever read in the browser (`src/lib/supabaseClient.js`). **Never** put the `service_role` secret in any `VITE_`‑prefixed variable or anywhere in the frontend bundle — it bypasses Row‑Level Security.
- `.env` is git‑ignored. Keep real keys out of source control.
- Row‑Level Security in `schema.sql` restricts each user to their own favorites and history; catalog writes are limited to admins.

---

## Project structure

```
src/
├─ components/
│  ├─ admin/      # AdminLayout, StatCard, ContentFormModal, SeasonEditor
│  ├─ layout/     # Navbar, Footer, Layout, ScrollToTop, DemoModeBanner
│  ├─ movie/      # HeroBanner, MovieCard, MovieRow, MovieGrid, FilterBar
│  ├─ player/     # VideoPlayer (HTML5 + hls.js)
│  └─ ui/         # Button, Badge, Modal, Spinner, Skeleton, states…
├─ context/       # AuthContext, ToastContext
├─ data/          # seed.js (demo catalog & users)
├─ hooks/         # useAsync, useDebounce, useFavorites
├─ lib/           # supabaseClient.js
├─ pages/         # Home, Movies, Series, Genres, Search, MovieDetails,
│  │              # Watch, Watchlist, Profile, Login, Register, NotFound
│  └─ admin/      # AdminDashboard, AdminContent, AdminUsers, AdminSettings
├─ routes/        # ProtectedRoute, AdminRoute
├─ services/      # catalog, auth, favorites, history, users, localStore
├─ utils/         # constants.js, format.js
├─ App.jsx        # route table
└─ main.jsx       # app bootstrap + providers
```

The **service layer** is the single seam between UI and backend. Every service checks `isSupabaseConfigured` and either calls Supabase or the local store, so pages never care which backend is active.

---

## Scripts

| Command           | Description                       |
| ----------------- | --------------------------------- |
| `npm run dev`     | Start the dev server              |
| `npm run build`   | Production build to `dist/`       |
| `npm run preview` | Preview the production build      |
| `npm run lint`    | Lint the project                  |

---

## Replacing demo media

Open the admin console (`/admin` → **Content**), edit a title, and set its **Video URL** (and per‑episode URLs for series) to your licensed MP4/HLS sources. Poster/backdrop/trailer URLs are editable in the same form. In demo mode these edits persist to your browser's local storage; with Supabase configured they persist to the database.

