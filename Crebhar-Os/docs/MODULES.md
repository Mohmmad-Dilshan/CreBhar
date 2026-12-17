# MODULES — Crebhar Life OS

Har module `src/features/<name>/` me rahega aur apne tables/screens own karega. **Modules ek-dusre ko direct import nahi karenge; shared utilities/events `src/core/` me rahengi.** Settings me har module toggleable hoga.

## Core Modules

1. **Today & Dashboard (`v0.1–v1.0`):** Routine timeline (`Subah / Dopahar / Shaam / Raat`), progress ring, workspace switcher, summary cards (tasks, money, goals, important days, expiring docs, pending reimbursements).
2. **Tasks & Planner (`v0.2–v0.8`):** Tasks, repeat rules, alarms, daily view + monthly grid + top 3 monthly goals + month review.
3. **Profile & Document Vault (`v0.5–v0.6`):** `docs/DOCUMENT-VAULT.md`.
4. **Workspaces & Money (`v0.7`):** `docs/WORKSPACES-FINANCE.md`.
5. **Calendar & Important Days (`v0.8`):** Birthdays, anniversaries, exams, deadlines, bills with `N`-days-before + same-day reminders & yearly repeat.
6. **Goals (`v0.8`):** Target/current values, milestones, progress %, linked tasks.
7. **Ideas + Evaluation (`v0.9`):** `impact`, `effort`, `cost`, `speed`, `fit` (`1–5`) -> weighted score `round(100 * (0.7 * pos/35 + 0.3 * (15 - neg)/12))` -> verdict (`>=70 Build now`, `50–69 Later`, `<50 Park/Drop`) + one-tap convert to Goal/Task.
8. **Notes & Knowledge Vault (`v0.9`):** Workspace folders, search, tags, pinned, lock-protected private notes, optional entity ref links.
9. **Document Checklists (`v0.9`):** Templates (`Job application`, `Bank KYC`, `Travel`, `College admission`) linked to Vault docs with expiry warnings and bundle print.
10. **Focus & Habits (`v1.1–v1.2`):** Pomodoro (`25/50/5`) background timer + end alarm, daily habits, streaks, weekly bars, night review.
11. **Study, Education & Career (`v1.3`):** Subjects, weekly goals, linked focus sessions, exams countdown, certificates, skills, applications log.
12. **Work & Projects (`v1.4`):** Workspace-scoped projects, To do/Doing/Done board, time tracker, daily work log, invoice reminders.
13. **Travel (`v1.5`):** Trips, packing templates, itinerary, Vault ticket links, trip budget linked to Money.
14. **Personal & Home (`v1.6`):** Grocery checklist, recurring chores, maintenance alerts, appliance warranties linked to Vault bills.
15. **Personal Agent (`v2.0–v2.1`):** `docs/AGENT.md`.
