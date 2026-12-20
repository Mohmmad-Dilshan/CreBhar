# Crebhar OS — Honest QA Audit Report (`v3.1.0`)

Date: 2026-12-20  
Auditor: Principal Mobile Engineer / QA Lead / UX Reviewer  
Scope: Code-level truth audit per `AUDIT_PROMPT.md` + user device feedback on `v3.1.0`.  
**No app code was modified during this audit.**

---

## A. Verdict

**NOT YET — daily real-world use ke liye abhi ready nahi hai.**

### Kyun (5 lines)

1. **LLM / API Key flow toot-ta hai:** Provider & model UI hi nahi hai (`OpenAI` + `gpt-4o-mini` hardcoded hai), key save karne pe LLM switch automatically ON nahi hota, `Test Key` / `timeout` / clear `401`/`429`/`5xx` error handling missing hai.
2. **Alarms reliable & configurable nahi hain:** Custom tone picker, preview, per-task tone, vibration OFF option, channel-versioning, aur permission/exact-alarm health indicator missing hai. `enableVibrate: true` hardcoded hai.
3. **Unwanted vibration har jagah hai:** **113 jagah** `triggerLightHaptic` / `triggerSelectionHaptic` call hota hai, user ne explicitly bola hai ki vibration/haptics nahi chahiye.
4. **Double splash + visual identity mismatch:** Android native splash (`Theme.App.SplashScreen`) ke upar ek _doosra_ JS `SplashOverlay` chalta hai; app icon & mascot character abhi modern companion vibe (_Muse_-style minimal character) ke level ke nahi hain.
5. **UX confusion:** Bahut saare overlapping modules (`Tasks`, `Plan`, `Goals`, `Habits`, `Checklists`, `Study`, `Work`, `Home`) aur mixed Hinglish/English labels user ko confuse karte hain.

### Area-wise Score (/10)

| Area                          |   Score    | Honest Note                                                                                                        |
| ----------------------------- | :--------: | ------------------------------------------------------------------------------------------------------------------ |
| Functionality (Core CRUD)     |    6/10    | SQLite CRUD real hai, fake data nahi; par UX/key/alarm flows toot-te hain                                          |
| Data Integrity                |    8/10    | Real SQLite + Drizzle + integer paise; par `android:allowBackup="true"` check karna hai                            |
| Alarms                        |    3/10    | Channels + `alarmClock` hai, par custom tone, vibration toggle, live permission status, OEM reliability unverified |
| Agent & LLM API               |    2/10    | Hardcoded OpenAI endpoint, no provider picker, no Test Key, no auto-enable, no timeout                             |
| UX Clarity                    |    4/10    | Overlapping concepts & mixed language; tap-feedback animation cool nahi hai                                        |
| Visual Polish / Icon / Splash |    4/10    | Double splash, no modern mascot character, icon needs cohesive companion identity                                  |
| Android                       |    5/10    | Signed APK `v3.1.0` builds & verifies v2; real-device alarm/voice UNVERIFIED                                       |
| iOS                           | UNVERIFIED | Only Expo JS bundle exports cleanly; no Mac/Xcode/iPhone build tested                                              |
| Security                      |    7/10    | SecureStore key, `FLAG_SECURE` vault, zero CreatorBharat refs; fix `allowBackup="true"`                            |
| Performance                   |    6/10    | Release Hermes enabled; 113 haptic calls + double splash hurt perceived smoothness                                 |

---

## B. Feature Truth Matrix

| Feature                            | Status                   | Evidence                                                                         | Fix                                                                                                                                |
| ---------------------------------- | ------------------------ | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Task Add / Edit / Done / Delete    | **WORKING** (code/tests) | `src/components/AddTaskSheet.tsx`, `src/features/tasks/store.ts`                 | Polish UI + smooth press animation (no vibrate)                                                                                    |
| Bottom `+` FAB & Tab Bar           | **PARTIAL**              | `src/components/BlurTabBar.tsx`                                                  | Remove haptics; add crisp spring/scale + subtle active glow                                                                        |
| Splash Screen                      | **BROKEN (UX)**          | `app.json:41-47` + `src/components/SplashOverlay.tsx`                            | Single seamless splash matching theme + mascot mark, no double flash                                                               |
| App Icon & Brand Mascot            | **PARTIAL**              | `scripts/generate-brand-assets.mjs`, `src/components/BrandLogo.tsx`              | Redesign with modern _Muse_-style minimal companion mascot + clean full-bleed icon                                                 |
| Haptics / Vibration on taps        | **BROKEN (User Req)**    | 113 occurrences across `app/` & `src/`, `src/core/utils/haptics.ts`              | Default OFF globally (zero vibration on tap); optional toggle in Settings                                                          |
| Task Alarms (exact/lock screen)    | **PARTIAL / UNVERIFIED** | `src/core/notifications/scheduler.ts:67-89, 183-196`                             | Add alarm health banner, vibration OFF default, channel versioning, sound choice & real-device test                                |
| Custom Ringtone + Preview          | **MISSING**              | `scheduler.ts:70,79` (hardcoded `'default'`)                                     | Bundled tones + new channel ID per tone + preview button                                                                           |
| LLM API Key & Multi-Provider       | **BROKEN**               | `src/features/agent/llmClient.ts:15-27, 108-129`; `app/(tabs)/agent.tsx:498-522` | Provider presets (OpenAI / Gemini / Groq / OpenRouter / Custom), model input, auto-enable on save, Test Key, timeout, clear errors |
| Offline Rules Agent                | **WORKING**              | `src/features/agent/intentParser.ts`, `agent.test.ts`                            | Keep as zero-key fallback + surface clear offline badge                                                                            |
| Privacy Filter (before LLM)        | **WORKING**              | `src/features/agent/privacyFilter.ts:51-105`                                     | Add payload preview toggle in Agent Settings (proof for user)                                                                      |
| Vault Lock / Biometric / PIN       | **WORKING** (code)       | `src/components/VaultLockGate.tsx`                                               | Verify on real phone (`UNVERIFIED`)                                                                                                |
| Money Ledger / CSV / Backup        | **WORKING** (code/tests) | `app/money/index.tsx`, `__tests__/finance.test.ts`                               | Simplify overview wording & hide noisy secondary tabs                                                                              |
| Voice Input                        | **PARTIAL / UNVERIFIED** | `src/features/voice/VoiceCaptureModal.tsx`                                       | Test on real phone; keep graceful typing fallback                                                                                  |
| Android Manifest Backup Flag       | **PARTIAL (Security)**   | `android/app/src/main/AndroidManifest.xml:27` (`allowBackup="true"`)             | Set `allowBackup: false` via `app.json` / config plugin                                                                            |
| CreatorBharat Independence         | **WORKING**              | grep returned 0 hits across `app/`, `src/`                                       | Keep clean                                                                                                                         |
| Hardcoded Mocks / `TODO` / `FIXME` | **WORKING**              | grep returned 0 stubs/mocks/Prototype toasts                                     | Keep clean                                                                                                                         |

---

## C. Findings (Priority Order)

### P0 — Critical

1. **LLM API Key Broken for Non-OpenAI Keys & Missing Validation (`src/features/agent/llmClient.ts:15-27`, `app/(tabs)/agent.tsx:510-522`)**
   - _Actual:_ Only `https://api.openai.com/v1/chat/completions` + `gpt-4o-mini` hardcoded. No provider picker, no model field, no `Test Connection` button, no `AbortController` timeout, no `401/403/429/5xx` friendly messages. Saving a key does **not** automatically enable `llmConfig.enabled`.
   - _Expected:_ Choose OpenAI / Gemini / Groq / OpenRouter / Custom HTTPS, paste key, tap **Test & Save** → verifies live request → auto-enables LLM mode → clear error if key invalid/expired/offline/rate-limited.
   - _Effort:_ **M**

2. **Alarms Lack Reliability Controls, Tone Picker & Respect for No-Vibration (`src/core/notifications/scheduler.ts:67-89, 170-196`)**
   - _Actual:_ Both channels hardcode `enableVibrate: true` and `sound: 'default'`. No tone choice, no preview, no vibration toggle, no channel ID bump on sound change, no live exact-alarm/notification status card in `AddTaskSheet` or `Settings`.
   - _Expected:_ Working alarm channel with vibration OFF by default (or user toggle), selectable bundled/default alarm sound (new channel ID when changed), instant `Test Alarm (5 sec)` status, clear banner when permission is denied.
   - _Effort:_ **M**

3. **Unwanted Vibration Across Entire App (`src/core/utils/haptics.ts`, 113 call sites)**
   - _Actual:_ Every button, chip, tab, switch triggers device vibration (`Haptics.impactAsync` / `selectionAsync`).
   - _Expected:_ Zero vibration by default across all taps/tabs (smooth visual spring/opacity micro-interactions instead!). Optional `Touch Haptics` switch in Settings (default `OFF`).
   - _Effort:_ **S**

### P1 — UX / Brand / Polish

4. **Double Splash Screen & Jarring Transition (`app.json:41-47` + `src/components/SplashOverlay.tsx`)**
   - _Actual:_ Android native splash shows first, then JS `SplashOverlay` renders a second full-screen purple gradient with spin/fade.
   - _Expected:_ One seamless, fast, clean native-to-app launch with zero flash and matching mascot mark.
   - _Effort:_ **S**

5. **Icon & Brand Identity Need Modern _Muse_-Style Companion Mascot (`scripts/generate-brand-assets.mjs`, `src/components/BrandLogo.tsx`)**
   - _Actual:_ Current purple-glass `C` + check mark doesn't feel fresh/modern or match a cool companion OS theme.
   - _Expected:_ Minimal, charming **Muse-inspired original companion mascot** (soft glowing rounded orb/blob spirit with friendly expressive eyes & tiny spark accent — original design, zero copyrighted art) + cohesive modern icon set (`icon.png`, adaptive foreground/background/monochrome, `splash-icon.png`) + mascot moods (`idle`, `happy`, `thinking`, `sleepy`, `alert`) used across Splash, Today header/empty state, Agent, and Settings.
   - _Effort:_ **M**

6. **Confusing Navigation & Too Many Overlapping Concepts (`app/(tabs)/more.tsx`, `app/(tabs)/plan.tsx`)**
   - _Actual:_ 16+ screens visible in `More` with mixed English/Hinglish labels and overlap (`Plan` vs `Tasks` vs `Goals` vs `Checklists` vs `Habits` vs `Study` vs `Work`).
   - _Expected:_ Clean, calm, easy-to-scan layout: `Today` / `Plan` / `Agent` / `More` with friendly plain names, collapsible/optional modules tucked cleanly in `Settings → Customize Modules`, and consistent micro-animations (spring press, smooth pill tabs, subtle glass cards — zero vibrate).
   - _Effort:_ **M**

7. **Security Hardening: `android:allowBackup="true"` (`android/app/src/main/AndroidManifest.xml:27`)**
   - _Actual:_ Android auto-backup is enabled on the app manifest.
   - _Expected:_ Set `allowBackup: false` for release so encrypted Vault & local SQLite never leak into automatic cloud backups.
   - _Effort:_ **S**

---

## D. Duplicate / Confusion List (Proposed Simplification)

| Pair                                               | Confusion                           | Recommendation                                                                                                                                                           |
| -------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Tasks` vs `Plan → List`                           | Both show upcoming/pending items    | Keep `Today` strictly for today + overdue; `Plan` strictly for Calendar + Future + Goals                                                                                 |
| `More` (16 modules)                                | Overwhelming on first open          | Show top **Core 6** prominently (`Money`, `Vault`, `Focus`, `Habits`, `Notes`, `Settings`); group the rest under **"More Tools"** (still one tap away, nothing deleted!) |
| `Save Key to SecureStore` vs `Enable External LLM` | Users paste key and think LLM is ON | Merge into **"Save & Test Key"** that auto-enables LLM only when the live check succeeds                                                                                 |
| `AddTaskSheet` English vs other screens Hinglish   | Inconsistent copy                   | Follow the user's selected i18n language cleanly everywhere                                                                                                              |

---

## E. Alarm Test Report (Code Audit)

| Scenario                                         | Status         | Notes                                                                          |
| ------------------------------------------------ | -------------- | ------------------------------------------------------------------------------ |
| Channel created with sound                       | **PARTIAL**    | `'default'` sound hardcoded; `enableVibrate: true` forced                      |
| Exact alarm permission (`SCHEDULE_EXACT_ALARM`)  | **PARTIAL**    | Declared in manifest; falls back to `bestEffort` silently without warning user |
| Custom ringtone / channel ID versioning          | **MISSING**    | Needs `crebhar-alarms-<tone>-<v>` channel IDs                                  |
| Permission denied inline UX                      | **MISSING**    | `promptIfNeeded` runs only once ever (`!onboardingSeen`)                       |
| Lock screen / DND / silent / reboot / swipe-kill | **UNVERIFIED** | Must test on real Android phone (Part 2 checklist)                             |
| iOS alarm / Time Sensitive / AlarmKit            | **UNVERIFIED** | No Mac/iPhone build available                                                  |

---

## F. Agent + API Key Report

| Scenario                                                 | Status      | Notes                                                           |
| -------------------------------------------------------- | ----------- | --------------------------------------------------------------- |
| Key stored in `expo-secure-store`                        | **WORKING** | `LLM_API_KEY_SECURE_KEY` in `llmClient.ts:12`                   |
| Multi-provider support (OpenAI/Gemini/Groq/OpenRouter)   | **MISSING** | Hardcoded OpenAI URL & model                                    |
| Test Key / live validation                               | **MISSING** | No validation call before saving                                |
| Auto-enable on save                                      | **BROKEN**  | User had to manually flip switch after saving key               |
| Timeout (`AbortController`) + `401`/`429`/`5xx` messages | **MISSING** | Raw HTTP status only; can hang indefinitely                     |
| `max_tokens` cost guard                                  | **MISSING** | No `max_tokens` set in request body                             |
| Privacy filter (no vault files/IDs/notes)                | **WORKING** | `privacyFilter.ts` strips Aadhaar/PAN/OTP/filePaths/numberLast4 |
| Offline fallback without key                             | **WORKING** | Local rules parser runs cleanly                                 |

---

## G. Android vs iOS Matrix (Summary)

- **Android:** APK builds & v2-signs cleanly; real-device alarm/voice/swipe-kill tests still **UNVERIFIED**.
- **iOS:** JS bundle exports cleanly (`8.7MB`), native features (`Alarm`, `Blur`, `Face ID`, `Print`, `Voice`) are **UNVERIFIED** — requires Mac/EAS cloud build + real iPhone.

---

## H. UNVERIFIED List (Needs Real Phone)

1. Lock-screen alarm ring, DND override, battery-saver kill, reboot reschedule, swipe-kill.
2. Voice recognition (`hi-IN` / `en-IN`) accuracy & offline behavior.
3. Live OpenAI / Gemini / Groq API key call on real internet.
4. Vault `FLAG_SECURE` screenshot block & biometric unlock.
5. Full iOS build & device test.

---

## I. Proposed Fix Plan (`v3.2.0` — Waiting for Your Approval)

1. **Zero Vibration + Cool Smooth Micro-Interactions (S)**
   - Turn haptics **OFF by default** in `haptics.ts` (one clean toggle in Settings if ever wanted).
   - Add crisp, smooth, silent press animations (`PressableScale` / spring scale + active pill slide + soft glow) on tabs, buttons, cards, and `+` FAB.
2. **Modern _Muse_-Style Mascot Character & Fresh Theme (M)**
   - Design an original, super-clean minimal glowing companion mascot (`MuseOrb` / `CrebharMascot` SVG component) with 5 moods (`idle`, `happy`, `thinking`, `sleepy`, `alert`).
   - Upgrade **App Icon** (clean, unmistakable modern dark-aurora or vibrant-indigo icon featuring the mascot — full-bleed, zero white corners, crisp at 48px + adaptive foreground/background/monochrome).
   - Add mascot subtly on **Today header / empty states / Agent chat / Splash**.
   - Refresh color theme palette to feel crisp, modern, calm & Apple-clean (keeping Light, Dark, Midnight OLED, Cream, Auto).
3. **Single Seamless Splash Screen (S)**
   - Remove the jarring double-splash delay/spin; align native Android splash background & mascot mark seamlessly with the first screen.
4. **Fix LLM / API Key End-to-End (M)**
   - Add provider presets: **OpenAI**, **Gemini** (OpenAI-compatible endpoint!), **Groq**, **OpenRouter**, **Custom HTTPS** + editable model field.
   - Add **Test Connection** button with `AbortController` 15s timeout, clear Hinglish/English errors (`401` wrong key, `429` rate limit, `5xx` server, offline), `max_tokens: 450` cost guard.
   - Auto-enable LLM switch when a key passes Test & Save; add separate **Remove Key** button with `ConfirmSheet`.
   - Harden action JSON validation so prompt injection can't trigger invalid actions.
5. **Fix Alarms & Notification Settings (M)**
   - Make alarm vibration **OFF by default** (separate toggle `Alarm Vibration` in Settings).
   - Add **Alarm Sound / Mode** selector (`Default Alarm`, `Gentle Reminder`, `Silent Visual`) using **versioned Android channel IDs** so Android actually applies sound/vibration changes!
   - Add live **Alarm Health** status card in Settings + inline warning in `AddTaskSheet` if notifications are denied (one tap to request or open Phone Settings).
   - Add one-tap **Test Alarm (5s)** right next to status with clear feedback.
6. **Simplify Confusing UX (M)**
   - Clean up `More` into **Core Tools** (top 6) + **More Tools** (collapsible/grouped) so the app feels effortless immediately.
   - Standardize button labels using the selected i18n language.
   - Set `android:allowBackup="false"` for Vault/DB security.
7. **Full Verify + Rebuild Signed `v3.2.0` APK (L)**
   - Prettier, `tsc`, ESLint, Jest (add tests for multi-provider LLM, error mapping, haptics-off default, channel versioning), `expo-doctor`, Android+iOS bundle export, commit/tag/push `v3.2.0`, rebuild signed Release APK with the same external key (in-place upgrade!).

---

## J. Hinglish Summary

- Maine `AUDIT_PROMPT.md` poora padh ke sachchai check ki hai aur **`docs/QA-REPORT.md`** save kar diya hai (koi app code abhi nahi badla).
- **Sabse bade real bugs jo pakde gaye:**
  1. LLM me sirf OpenAI hardcoded hai — Gemini/Groq/OpenRouter kaam hi nahi karta, aur key save karne pe switch auto-ON nahi hota.
  2. Vibration **113 jagah** hardcoded ON hai (aur alarm channels me bhi `enableVibrate: true`).
  3. Alarm me sound/vibration control, channel versioning aur permission warning missing hai.
  4. Native splash + JS `SplashOverlay` milke **double splash** bana rahe hain.
  5. `More` me 16+ overlapping items confuse kar rahe hain.
- Plan ready hai: **zero vibration (cool smooth press animations)**, **naya _Muse_-style minimal mascot character + matching modern icon + single clean splash**, **multi-provider working LLM + Test Key**, **working configurable alarms (vibration OFF default)**, aur **clean easy UX**.
- **Approve karo ("ha kar de") to main step-by-step `v3.2.0` banana shuru karunga!**
