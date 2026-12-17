# PRD — Crebhar (Personal Life OS)

## Vision

Ek personal, local-first daily planner aur Life OS Android app (Expo + React Native + TypeScript) jo Apple-jaisa smooth feel de, Hinglish-friendly ho, aur bina cloud lock-in ke rozana ki life — tasks, alarms, documents, workspaces, finance, focus, study, aur personal agent — ek jagah manage kare.

## User & Context

Busy developer + multi-project workflow (personal life, full-time job, side projects): quick capture (text/voice), reliable reminders/alarms, clean workspace separation, offline document vault + A4 print layouts, aur accurate money tracking.

## Core Problems Solved

1. **Quick capture:** Bolke ya short Hinglish text se tasks/expenses/notes add karna (`< 5 sec`).
2. **Reliable alarms:** Notifications ignore na hon — exact Android alarm + snooze.
3. **Structured day:** Routine blocks (`Subah`, `Dopahar`, `Shaam`, `Raat`) + monthly planner + important days.
4. **Documents ready anytime:** Education/ID/work docs folder-wise, biometric lock, expiry alerts, A4 print/PDF bundles.
5. **Multi-workspace clarity:** Personal, office, startup, affiliate ka kaam aur paisa kabhi mix na ho.
6. **Focus & growth:** Pomodoro focus timer, habits/streaks, goals, idea scoring, study/work/travel logs.

## Feature Priority (Phased via ROADMAP.md)

- **Part A (v0.1–v0.4):** Foundation, 4 themes, navigation shell, Tasks core (SQLite), Alarms/reminders, Repeat + Routine blocks + Hinglish parser.
- **Part B (v0.5–v0.6):** Profile + Document Vault (biometric lock, `FLAG_SECURE`, expiry reminders), PDF/A4 Print layouts, Encrypted ZIP backup & restore.
- **Part C (v0.7–v1.0):** Workspaces + Integer Money Ledger, Calendar + Important Days + Monthly Planner + Goals, Ideas + Notes + Document Checklists, Dashboard + Security Audit + Signed Release APK.
- **Part D (v1.1–v1.7):** Voice + Focus timer, Habits + Stats + Night review, Study/Career, Work/Projects, Travel, Home management, Daily briefs.
- **Part E (v2.0–v2.1):** Offline rules Agent -> Optional privacy-guarded LLM Agent.

## Explicit Non-Goals (Right Now)

- Cloud account/login system ya multi-user collaboration
- Automatic bank login, UPI/payment execution, ya SMS banking scraping (later/optional only)
- CreatorBharat ya kisi external SaaS ke saath shared code/DB/auth

## Success Criteria

- Roz bina friction ke real phone par daily use (100% offline capable)
- App kill/restart ke baad zero data loss
- Alarms silent/locked phone par bhi reliable bajen
- Finance balances me zero floating-point drift (integer paise verified by tests)
