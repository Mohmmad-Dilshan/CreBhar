# AGENT — Crebhar Personal Agent

Ek chat + voice command box jo saare Crebhar modules ko samajhta hai. Do layers me kaam karta hai.

## Layer 1: Offline Rules Agent (`v2.0` — First & Always Available)

100% offline, zero API cost. Hinglish text/voice -> structured intent (`src/lib/parseTask.ts` ka extended engine):

- Tasks & alarms: `"kal shaam 6 baje bijli bill"`
- Workspace-aware Money: `"office ka 500 petrol reimbursable"`, `"200 chai"`, `"5000 salary mila"`
- Study: `"aaj 2 ghante React Native padha"`
- Travel: `"Jaipur trip 20 se 22"`
- Vault & Print: `"12th marksheet dikhao"`, `"Aadhaar print karo"`
- Summary: `"is mahine kitna kharch hua"`

Rule: Direct silent write kabhi nahi — har parsed intent ke liye **Confirm Card** (`Samajh gaya -> Save / Edit`) dikhao.

## Layer 2: Optional LLM Agent (`v2.1`)

- Default **OFF**. User settings me apni key daale (`expo-secure-store` me stored) ya approved proxy.
- Tool-calling local SQLite DB functions par chalega (`addTask`, `addTransaction`, `searchDocsMetadata`, `getSummary`).
- **Strict Privacy Filter:** Documents/files, raw ID numbers, bank details, phone, address kabhi LLM ko nahi bheje jayenge.
- Per-module permission toggles ("Agent ko Money dekhne do?").
- Destructive actions (delete/overwrite) par double confirmation.

## Daily Briefs & Nudges

- Morning brief (tasks, bills due, expiring docs, study goal)
- Night review (done today, spent today, tomorrow plan)
- Weekly Sunday report
- Max `3` proactive nudges/day, quiet hours respected, har nudge toggleable.

## Safety

- Agent kabhi khud se payment/UPI execute nahi karega.
- Agent logs local rahenge + "Clear agent history" button.
