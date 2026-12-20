# ROADMAP — Crebhar (Unified Life OS)

**Current version:** v3.0.0 — Apple-grade cross-platform (`iOS` + `Android`) UI/UX overhaul, 4-language i18n (`English`, `Hinglish`, `हिन्दी`, `ગુજરાતી`), 5 themes (`Light`, `Dark`, `Midnight OLED`, `Cream`, `Auto`), new geometric brand icon, persisted Agent confirmations, full CRUD + `ConfirmSheet` across all modules, zero dev tags.

Har version ke end me: `npx tsc --noEmit` + Jest tests pass + APK build + real phone check (`360/390/430dp` + `768dp` tablet, Light/Dark/Cream) + checklist tick + `git tag v0.x.0`.

---

## Part A — Core Foundation & Tasks

### v0.1 — Foundation

- [x] Expo + TypeScript strict project setup inside `Crebhar-Os/`, `src/core/` + `src/features/` + `src/components/` structure (`docs/ARCHITECTURE.md`)
- [x] `src/core/theme/tokens.ts` + `ThemeProvider` (Light / Dark / Auto / Cream, persisted choice)
- [x] Top-right sun/moon/palette theme switcher menu (`4` themes)
- [x] Bottom blur tab bar (`Aaj`, `Plan`, `[+]`, `Focus`, `More`) + center FAB (placeholder quick-add sheet)
- [x] Splash screen + app icon (`docs/DESIGN.md` brand logo)
- [x] ESLint, Prettier, Jest baseline + `docs/BUILD-APK.md` + `eas.json` preview APK profile
- [ ] First Android debug/preview APK verified on real phone (`docs/BUILD-APK.md` — requires JDK 17 + Android Studio/SDK or `npx eas-cli build`)
      Test: App opens cleanly, all 4 themes switch and persist across restart, no console/TS errors.

### v0.2 — Tasks Core

- [x] `expo-sqlite` + Drizzle ORM schema + initial versioned migration (`tasks`, `settings`)
- [x] Add task sheet (`@gorhom/bottom-sheet`: text, notes, day chips, time presets + stepper, priority, alarm toggle)
- [x] Today (`Aaj`) + Upcoming (`Plan`) lists + overdue section
- [x] Check pop animation, swipe right=done / left=delete, undo toast, haptics (`useReducedMotion` respected)
- [x] Animated progress ring on Today
      Test: App kill karke kholo, tasks persisted hon (verify on real phone build).

### v0.3 — Reminders & Alarm

- [x] Notification permission flow (Hinglish modal copy + Settings status)
- [x] Task time par notification / Android `alarmClock` exact alarm (`crebhar-alarms` channel)
- [x] Alarm toggle per task + 10 min snooze (notification action + inline `+10m` pill)
- [x] Reschedule on app start / device reboot (`RECEIVE_BOOT_COMPLETED` + startup sync)
- [x] Android exact alarm permission + battery unrestricted onboarding guide + 5s test alarm
      Test: Phone locked + silent mode par bhi real device pe alarm baje (verify on final phone build).

### v0.4 — Smart Daily Flow

- [x] Repeat tasks (`daily`, `weekly:MON,...`, `monthly:N`, history preserved + duplicate guard)
- [x] Routine blocks (`Subah`, `Dopahar`, `Shaam`, `Raat`, `Bina time`) on Today
- [x] `parseTaskText` Hinglish NLP parser + live suggestion pill + Jest unit tests
- [x] Edit task sheet (tap any task to edit title, notes, date, time, repeat, priority, alarm, delete)

---

## Part B — Profile & Document Vault

### v0.5 — Profile & Document Vault

- [x] Profile screen + photo + flexible key/value fields (`isForbiddenSecretKey` enforced) + Quick Share
- [x] Default folders (`Education`, `Identity`, `Work`, `Finance`, `Travel`, `Medical`, `Projects`, `Others`) + subfolders
- [x] Add document (camera scan/gallery/PDF), multi-page order (`↑/↓`), metadata, expiry date (`last 4` only for IDs)
- [x] Education timeline (`10th`, `12th`, `Graduation/Degree`) linked to Vault docs
- [x] App lock (`expo-local-authentication` biometric/PIN + 1-min timeout) + `FLAG_SECURE` (`usePreventScreenCapture`)
- [x] Unified metadata search + "Expiring soon" (`60/30/7` days alerts)
      Test: App kill/restart ke baad docs surakshit; lock bina unlock ke na khule; screenshot blocked ho (verify on final phone build).

### v0.6 — Print, PDF & Encrypted Backup

- [x] Single/bundle doc -> PDF + direct print (`expo-print`)
- [x] India-ready A4 layouts: Aadhaar/PAN front+back on one A4, passport photo sheet (`4/6/8`), education bundle, profile card
- [x] Share via `expo-sharing` with confirm dialog + optional purpose/date watermark (`For <purpose> only · <date>`)
- [x] Password-encrypted ZIP export (AES-256-GCM) + restore + CSV/JSON base + 30-day backup reminder
      Test: Real A4 PDF/print layout clean aaye; encrypted backup dusre device par restore ho (verify on final phone build).

---

## Part C — LifeOS Core

### v0.7 — Workspaces & Money

- [x] Workspaces (`personal`, `office`, `startup`, `affiliate`, `group` + sub-workspaces) + top switcher; tasks/notes workspace-scoped
- [x] Per-workspace task & finance categories
- [x] Accounts (`cash`, `upi`, `bank`, `wallet`) with `opening_paise`, transactions, transfers, `reimbursable` flag
- [x] Month report (`opening / income / expense / closing`), category breakdown, CSV export
- [x] Mandatory finance Jest suite (`closing(m) == opening(m+1)`, float safety, transfer neutrality, `1000` random tx identity, workspace isolation)

### v0.8 — Calendar, Planner & Goals

- [x] Month grid + Important Days (`birthday`, `anniversary`, `exam`, `deadline`, `bill`, yearly repeat, reminders)
- [x] Daily + Monthly planner (top 3 monthly goals + month review)
- [x] Goals + milestones + progress % + linked tasks

### v0.9 — Ideas, Notes & Document Checklists

- [x] Idea Bank + scoring formula (`impact`, `effort`, `cost`, `speed`, `fit`) + verdict (`Build now / Later / Park`) + convert to goal/task
- [x] Notes & Knowledge Vault (folders, search, tags, pinned, lock-protected private notes)
- [x] Document Checklists linked to Vault docs + expiry warnings + one-tap bundle print

### v1.0 — Personal Release

- [x] Dashboard (workspace summary cards, money, goals, upcoming important days, expiring docs, pending reimbursements)
- [x] Full security audit (`SECURITY.md`: zero secrets in git, lock works, `FLAG_SECURE`, v2 encrypted backup tested)
- [x] Erase-all-data (double confirm) + restore guide + module visibility toggles
- [x] Signed release APK built & v2-verified locally (`com.crebhar.os` v2.1.0, `arm64-v8a` + `armeabi-v7a`, 55.87 MB)
- [ ] 7-day real daily use QA on physical Android phone (`adb install -r ...`)

---

## Part D — Daily Life Extensions

- [x] **v1.1 — Voice & Focus:** Mic add (`hi-IN`/`en-IN`) + confirm card, background Focus timer (`25/50/5`) + end alarm
- [x] **v1.2 — Habits, Stats & Night Review:** Habits + streaks, weekly charts, night review notification
- [x] **v1.3 — Study, Education & Career:** Subjects, weekly goals, Focus linkage, exams, certificates, skills, applications log
- [x] **v1.4 — Work & Projects (Per Workspace):** Projects, To do/Doing/Done board, time tracker, work log, invoice reminders
- [x] **v1.5 — Travel:** Trips, packing checklists, itinerary, Vault ticket links, trip expense tracking
- [x] **v1.6 — Personal & Home Management:** Grocery list, recurring chores, maintenance, appliance warranties linked to Vault
- [x] **v1.7 — Daily Briefs:** Morning, Night, and Weekly cross-module summaries (capped nudges, quiet hours)

---

## Part E — Personal Agent

- [x] **v2.0 — Offline Rules Agent:** Chat + voice UI, workspace-aware Hinglish intent parser across modules, confirm cards, vault search, print shortcuts
- [x] **v2.1 — Optional LLM Agent:** Tool-calling over local DB, user API key in `expo-secure-store`, per-module toggles, strict privacy filtering (`docs/AGENT.md`)

---

## Part F — Production Polish (`v3.0.0`)

- [x] **v3.0.0 — Apple-grade UI/UX, i18n, 5 Themes & End-to-End CRUD:**
  - Removed all developer version tags (`Live in vX.X`, `NOT NULL`) and raw `Alert.alert` dialogs across the entire app
  - New full-bleed obsidian-indigo geometric orbital `C` + spark icon set and matching `BrandLogo` SVG
  - Shared Apple HIG component kit (`AppHeader`, `GroupedSection`, `ListRow`, `IconSquircle`, `EmptyState`, `InlineBanner`, `FormSheet`, `ConfirmSheet`) with bottom safe area + `KeyboardAvoidingView`
  - 4-language i18n (`English`, `Hinglish`, `हिन्दी`, `ગુજરાતી`) persisted in AsyncStorage and live-switchable in Settings
  - 5 themes including true-black OLED `Midnight`
  - Fixed Agent `confirmed` SQLite persistence bug (prevents duplicate tasks/expenses across restarts)
  - Replaced naive substring certification linking in Study with real Vault Document Picker `FormSheet`
  - Full Edit + Delete + `ConfirmSheet` CRUD across Money, Notes, Ideas, Goals, Checklists, Habits, Study, Work, Travel, Home, Profile, and Vault
  - Empty states added on every tab (including `Study → Jobs`)

- [x] **v3.1.0 — Glassification Icon, Button Reliability & Ease-of-Use Polish:**
  - Restored iconic purple-violet `C` + saffron checkmark brand mark upgraded with layered frosted-glassmorphism (full-bleed aurora mesh, inner glass plate sheen, rim-light border, floating 3D shadow, matching `BrandLogo` SVG, adaptive icon & splash background `#5B4BFF`)
  - Fixed Android `+` FAB touch clipping in `BlurTabBar` (protruding overhang now lies strictly inside the outer `pointerEvents="box-none"` wrapper)
  - Replaced `@gorhom/bottom-sheet` in `AddTaskSheet` with a reliable native RN `<Modal>` + `KeyboardAvoidingView` + pinned header & primary `Add Task` footer button + quick `+3 Days` / `Next Week` chips + real store error surfacing
  - Fixed task-save failure when Android blocks notification/alarm scheduling (wrapped `setNotificationChannelAsync`, `setNotificationCategoryAsync`, `bestEffort` fallback, and store alarm calls)
  - Added hard JS fallback timer to `SplashOverlay` so reduced-motion or interrupted animations can never lock screen touches
  - Added `statusBarTranslucent` and flexible scrolling to `FormSheet`/`ConfirmSheet`, plus `softwareKeyboardLayoutMode: "resize"` in `app.json`
  - Pinned Agent composer above tab bar with auto-scrolling chat history and send spinner
  - Added inline `+ Add Task` quick bar on `Today` screen, keyboard `returnKeyType="done"` across inline forms, and removed silent early returns / hidden background errors across `Money`, `Vault`, `Plan`, `Goals`, `Checklists`, `Work`, `Travel`, `Profile`, `Notes`, `Settings`, `VoiceCaptureModal`, and `VaultLockGate`

- [x] **v3.2.0 — Muse Companion Mascot, Zero Vibration, Multi-Provider AI & Alarm Controls:**
  - Introduced original minimal glowing companion mascot (`CrebharMascot` with 5 moods: `idle`, `happy`, `thinking`, `sleepy`, `alert`) + full-bleed deep aurora mascot icon set (`icon.png`, adaptive foreground/background/monochrome, splash)
  - Eliminated double-splash flicker with a single seamless fade-out handoff (`#141736`)
  - Disabled touch vibration (haptics) and alarm vibration by default (opt-in toggles in `Settings`), replaced with smooth silent spring/pill tab bar animations
  - Upgraded Assistant AI to support **Gemini, OpenAI, Groq, OpenRouter, and Custom HTTPS** with key auto-detection, live **Test & Save Key** (15s timeout, `max_tokens: 450`, friendly `401`/`403`/`429`/`5xx`/offline errors), auto-enable on pass, and safe **Remove Key** confirmation
  - Upgraded Android alarms with sound modes (`Exact Ring`, `Gentle`, `Silent Visual`) using **versioned immutable Android channel IDs** + inline permission warning inside `AddTaskSheet`
  - Simplified `More` hub into **Core Tools** (6 items) + expandable **More Tools** section
  - Hardened Android manifest with `allowBackup: false`

---

## Later

Tablet/desktop adaptive layouts, optional self-hosted/isolated encrypted sync, iOS build, home screen widgets.

## Scope Rules

- Ek version me sirf ek hi theme/milestone — naya idea "Later" me likho.
- CreatorBharat code/DB/auth/env/routes kabhi touch ya share nahi (`docs/SECURITY.md`).
- Deploy/publish sirf user ki explicit approval ke baad.
