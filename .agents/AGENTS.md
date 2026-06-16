# OpenCode Agent Instructions - MiSpend

This file contains critical, repo-specific context for agents to avoid common pitfalls and ramp up quickly.

## Architecture Quirks & Misleading Files
- **No `AuthService` Class**: The `README.md` references a non-existent `AuthService` and `src/services/authService.ts`. This is outdated. Security operations are handled by `src/utils/security.ts` and the `useLocalAuth()` React hook in `src/hooks/useLocalAuth.ts`.
- **Auth State Machine**: Local authentication transitions through defined states in `useLocalAuth.ts`: `LOADING`, `SETUP_PIN`, `CONFIRM_PIN`, `CHALLENGE_PIN`, `AUTHORIZED`, `RECOVERY`.
- **Zustand is Unused**: `zustand` is installed in `package.json` but currently has no active store implementations. App state is managed via local React state hooks (`useDatabase`, `useLocalAuth`).

## Database & Storage Setup
- **Expo SQLite & Migrations**: Local database `'mispend.db'` is initialized in `src/database/db.ts` using `expo-sqlite`.
- **Schema Updates**: If you modify the DB schema, you **must increment** `DATABASE_VERSION` in `src/database/db.ts`. When `currentDbVersion < DATABASE_VERSION`, the app drops old tables and re-seeds cleanly for development.
- **Backup & Restore (`src/services/backup.ts`)**:
  - Uses `expo-file-system/legacy` to read/write from local SQLite path: `${documentDirectory}SQLite/mispend.db`.
  - To restore database backups, you must close the database connection first via `closeDbCallback()`, swap the SQLite file, and restart the app using `expo-updates`'s `Updates.reloadAsync()`.

## Developer Commands & Verification
- **Package Manager**: Use `pnpm`.
- **Test Command**: Run `pnpm test` (uses Jest with `jest-expo` preset).
- **Run a single test**: `pnpm test path/to/file.test.ts`.

## UI Design & Styling Colors
Maintain the dark theme of the application using these specific palette codes:
- **Backgrounds**: Slate-900 (`#0F172A`), Slate-800 (`#1E293B`).
- **Accents**: Emerald-500 (`#10B981`).
- **Borders & Inputs**: Slate-700 (`#334155`).
- **Text**: Slate-50 (`#F8FAFC` for primary text), Slate-400 (`#94A3B8` for secondary text).
