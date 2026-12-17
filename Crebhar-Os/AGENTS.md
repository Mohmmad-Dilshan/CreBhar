# AGENTS.md — Crebhar

Crebhar ek personal, local-first Life OS mobile app hai (Expo + React Native + TypeScript, Android APK). Har AI agent aur developer ko kaam shuru karne se pehle ye file aur `/docs` padhni hai.

## Pehle padho (order me)

1. `docs/PRD.md` — product vision, goals, non-goals
2. `docs/DESIGN.md` — colors, 4 themes (Light/Dark/Auto/Cream), typography, motion, responsive matrix
3. `docs/ARCHITECTURE.md` — stack, `src/core/` + `src/features/` structure, unified SQLite schema
4. `docs/ROADMAP.md` — versions aur current active version
5. `docs/SECURITY.md` — secret hygiene, vault isolation, privacy guardrails
6. Module specs (jab relevant ho): `docs/DOCUMENT-VAULT.md`, `docs/WORKSPACES-FINANCE.md`, `docs/MODULES.md`, `docs/AGENT.md`, `docs/BUILD-APK.md`

## Kaam ke rules

- Ek baar me **sirf ek version** (`docs/ROADMAP.md`) par kaam karo. Agle version par tab jao jab user bole.
- Version khatam hone par `docs/ROADMAP.md` ke checkboxes tick karo aur "Current version" update karo.
- Naya package add karne se pehle user ko batao: naam, kyun chahiye, alternative.
- Package versions yaad se mat likho. `npx expo install <pkg>` use karo aur official Expo SDK docs verify karo.
- TypeScript `strict: true`. `any` avoid karo. Business logic `src/features/*` ya `src/core/*` me, UI components `src/components/*` me.
- Modules (`src/features/*`) ek-dusre ko direct import nahi karte; shared cheezein `src/core/*` me rahengi.
- Sab colors/spacing/radius `src/core/theme/tokens.ts` se aayenge. Screens me hardcoded hex colors nahi.
- Har screen Light, Dark, aur Cream themes me aur `360dp / 390dp / 430dp / 768dp` widths par check honi chahiye (`>= 44dp` touch targets).
- Animations: `react-native-reanimated`, 60fps, `useReducedMotion` respect karo.
- Data local-first: SQLite (`expo-sqlite` + Drizzle). Internet ke bina har core feature chalna chahiye.
- Native modules (alarm, voice, biometrics, document scanner) Expo Go me nahi chalte — development build use karo (`docs/BUILD-APK.md`).
- Real Android device par test karo, sirf emulator par bharosa mat karo (khaas kar alarm, voice, biometric lock).

## Security, Privacy & Isolation Rules (Non-Negotiable)

- **Project Independence:** Crebhar CreatorBharat se poori tarah alag hai. CreatorBharat ka code, database, auth, API, env vars, routes, ya deployment kabhi touch ya share nahi hoga.
- **No Secrets / Production Data:** Production credentials, `.env`, keystores (`*.jks`, `*.keystore`), passwords kabhi commit ya store nahi honge. Deploy/publish sirf user ki explicit approval ke baad.
- **Never Store:** Passwords, OTP, bank/UPI PIN, card number, CVV, net-banking credentials kabhi store nahi honge. Aadhaar/PAN ka poora number store nahi hoga (sirf masked `last 4` digits).
- **Vault & Document Safety:** Real IDs ya personal documents git me kabhi commit nahi honge (sample/test fixtures hamesha fake rakho). Vault files sirf app-private `documentDirectory` me rahengi, biometric/PIN lock aur `FLAG_SECURE` ke peeche.
- **AI / Agent Privacy:** Vault documents, ID numbers, bank details, phone/address kabhi external AI/LLM ko nahi bheje jayenge. Har destructive ya write agent action confirm card ke saath hoga.
- **Finance Integrity:** `transactions.workspace_id` zaroori (`NOT NULL`), amount hamesha **paise integer** me (float kabhi nahi), `closing = opening + income - expense + transfers_in - transfers_out`, reimbursable expenses alag track honge, aur finance unit tests mandatory hain.

## Commit & Release Rules

- Chhote, clean Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`.
- Har version complete hone par git tag: `v0.1.0`, `v0.2.0` ...
- `docs/ROADMAP.md` checklists aur tests pass hone ke baad hi tag banao.

## User se baat

- User Hinglish (Hindi + English mix) me baat karta hai. Jawab clear Hinglish me do.
- Pehle kaam karke aur verify karke dikhao. Ambiguity ho to 2-3 clear options do.
- Har version ke end me concise summary: kya bana, kaise test kare, kya baaki.

## Definition of Done (har feature)

- Light + Dark + Cream me theek dikhta hai
- App kill / phone restart ke baad data surakshit rehta hai
- `npx tsc --noEmit` aur unit tests zero errors ke saath pass hote hain
- Koi crash ya unhandled runtime warning nahi
- Haptic + animation feel smooth hai aur `useReducedMotion` respect hota hai
