# ARCHITECTURE — Crebhar

Unified architecture combining v1 foundation, v2 Life OS modules (`ARCHITECTURE-ADDENDUM`), and v3 Workspaces + Finance (`LIFEOS-MERGE`, `WORKSPACES-FINANCE`).

## Resolved Tech Decisions (Locked at v0.1)

- **Framework:** Expo (managed workflow + `expo-dev-client` for native modules) + React Native + TypeScript (`strict: true`)
- **Navigation:** Expo Router (file-based under `app/`)
- **Styling:** `StyleSheet` + centralized design tokens (`src/core/theme/tokens.ts`) — chosen over NativeWind for zero-config stability across Expo SDK upgrades and clean 4-theme switching (`Light / Dark / Auto / Cream`).
- **Animations & Gestures:** `react-native-reanimated`, `react-native-gesture-handler`, `react-native-svg`
- **Haptics & Blur:** `expo-haptics`, `expo-blur`, `expo-linear-gradient`
- **Icons:** `lucide-react-native`
- **State Management:** Zustand (UI/session state), local-first SQLite as source of truth
- **Database:** `expo-sqlite` + Drizzle ORM (`src/core/db/`) with forward-only versioned migrations (never drop user data)
- **Preferences vs Secrets Storage:**
  - Non-sensitive prefs (theme, alarm tone, voice lang): `@react-native-async-storage/async-storage` (and/or SQLite `settings` table)
  - Sensitive secrets (app lock PIN hash, vault/backup keys, optional API key): **exclusively `expo-secure-store`**
- **Future Native Modules (to be proposed & installed per version via `npx expo install`):**
  - `v0.2`: `expo-sqlite`, `drizzle-orm`, `@gorhom/bottom-sheet`, `zustand`
  - `v0.3`: `expo-notifications` (plus `@notifee/react-native` evaluation on real Android device if exact alarm needs it)
  - `v0.5`: `expo-document-picker`, `expo-image-picker`, `expo-file-system`, `expo-local-authentication`, document scanner, `FLAG_SECURE` support
  - `v0.6`: `expo-print`, `expo-sharing`, encrypted ZIP backup library
  - `v1.1–v1.2`: `expo-speech-recognition`, `react-native-gifted-charts`

## Folder Structure (`Crebhar-Os/`)

```text
Crebhar-Os/
├── app/                         # Expo Router screens
│   ├── _layout.tsx              # Root providers (SafeArea, GestureHandler, Theme)
│   ├── (tabs)/
│   │   ├── _layout.tsx          # Custom blur TabBar + center FAB
│   │   ├── index.tsx            # Aaj (Today)
│   │   ├── plan.tsx             # Upcoming + Monthly Planner
│   │   ├── focus.tsx            # Focus Timer (Agent slot in v2.0)
│   │   └── more.tsx             # Module Hub (Stats, Vault, Money, Settings...)
│   ├── add.tsx                  # Quick Add sheet / modal
│   └── settings.tsx             # Theme, preferences, backup/security (plus module routes later)
├── src/
│   ├── core/                    # Shared infra (only layer features can import)
│   │   ├── theme/               # tokens.ts, ThemeProvider.tsx, types.ts
│   │   ├── storage/             # typed AsyncStorage / SecureStore wrappers
│   │   ├── db/                  # (v0.2+) schema.ts, client.ts, migrations/
│   │   ├── notifications/       # (v0.3+) alarm & reminder scheduler
│   │   ├── security/            # (v0.5+) app lock, encryption, FLAG_SECURE helpers
│   │   ├── search/              # (v0.5+) unified metadata search index
│   │   └── utils/               # date, currency (paise), validation helpers
│   ├── components/              # Shared pure UI components (BrandLogo, BlurTabBar, ThemeMenu, ScreenHeader, ErrorBoundary)
│   └── features/                # Isolated domain modules (NEVER direct-import sibling features)
│       ├── tasks/
│       ├── reminders/
│       ├── vault/
│       ├── profile/
│       ├── money/
│       ├── workspaces/
│       ├── planner/
│       ├── goals/
│       ├── ideas/
│       ├── notes/
│       ├── checklists/
│       ├── focus/
│       ├── habits/
│       ├── study/
│       ├── work/
│       ├── travel/
│       ├── home/
│       └── agent/
├── assets/                      # App icons, splash, alarm tones
├── docs/                        # Unified Crebhar docs
├── __tests__/                   # Jest unit & integration tests
├── AGENTS.md
└── CLAUDE.md
```

## Unified SQLite Schema Plan (Incremental via Migrations)

1. **v0.2 Core:** `tasks(id, title, notes, due_at, block, priority, repeat_rule, alarm_on, notif_id, workspace_id, category_id, project_id, trip_id, subject_id, module, done_at, created_at, updated_at)`, `settings(key, value)`.
2. **v0.5 Profile + Vault:** `profile`, `profile_fields`, `doc_folders`, `documents` (`number_last4` only — never raw ID numbers), `doc_files`, `education`.
3. **v0.7 Workspaces + Money:** `workspaces(id, name, kind, parent_id, color, icon, sort, archived)`, `accounts(id, name, type, opening_paise, opening_date, archived)`, `categories(id, workspace_id, name, kind, icon)`, `transactions(id, workspace_id, account_id, kind, amount_paise, category_id, date, note, reimbursable, reimbursed_at, transfer_account_id, trip_id, project_id, created_at)`, `budgets`, `bills`, `loans`.
4. **v0.8–v0.9 LifeOS:** `important_days`, `goals`, `milestones`, `ideas`, `notes(id, workspace_id, folder, title, body, tags, pinned, is_private, ref_type, ref_id, created_at, updated_at)`, `checklists`, `checklist_items`.
5. **v1.1–v1.6 Extras:** `focus_sessions`, `habits`, `habit_logs`, `subjects`, `study_sessions`, `exams`, `certifications`, `skills`, `applications`, `projects`, `time_entries`, `work_logs`, `trips`, `trip_items`, `home_items`.
6. **v2.0 Agent:** `agent_messages`.

## Android Permissions (Added When Feature Arrives)

- `v0.3`: `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM` / `USE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE`
- `v0.5`: `USE_BIOMETRIC`, `CAMERA`
- `v1.1`: `RECORD_AUDIO`

## Testing Strategy

- **Unit (`Jest`):** `parseTask`, repeat scheduler, finance ledger math (`1000` randomized transactions, zero float drift, workspace isolation), idea scoring, encrypted backup roundtrip.
- **Type & Lint:** `npx tsc --noEmit` + ESLint + Expo Doctor.
- **Device QA:** Real Android USB device (`360/390/430dp`) + tablet layout (`768dp`), Light/Dark/Cream themes, app kill + reboot persistence.
