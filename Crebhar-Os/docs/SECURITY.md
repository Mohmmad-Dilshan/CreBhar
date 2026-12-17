# SECURITY & PRIVACY — Crebhar

## 1. Repository & Build Hygiene

- `.env*`, `*.keystore`, `*.jks`, `*.p12`, `*.pem`, `*.key`, `local.properties`, `credentials.json`, `*.db`, `*.sqlite`, `*backup*.zip`, `android/`, `ios/` kabhi commit nahi honge.
- Sample/test fixtures me koi real Aadhaar, PAN, passport, marksheet, bank statement, ya personal photo commit nahi hoga.
- Production credentials / production keys / deploy configs repo me kabhi nahi; deploy/publish sirf user ki explicit approval se.

## 2. Project Independence

- **CreatorBharat** aur kisi bhi external project ka code, DB, auth, API, env vars, routes ya deployment kabhi touch, import, ya share nahi hoga.

## 3. Sensitive Data Rules (Never Store)

App ke database, AsyncStorage, ya logs me ye data **kabhi store nahi** hoga:

- Passwords, OTP, ATM/Bank/UPI PIN
- Full Credit/Debit Card numbers, CVV
- Net-banking login credentials
- Poora Aadhaar / PAN / Passport number (sirf masked `last 4` digits store karne hain)

## 4. Document Vault & Local Encryption (`v0.5–v0.6`)

- Document files sirf `expo-file-system` app-private `documentDirectory` me store hon (system media gallery se hidden).
- Vault & private notes screens par `expo-local-authentication` (biometric/PIN) + auto-lock timeout (`1 min` background).
- Vault aur sensitive Finance screens par Android `FLAG_SECURE` enabled ho taaki screenshots aur screen recording block rahe.
- Encryption keys / lock hashes sirf `expo-secure-store` (Android Keystore backed) me rahenge.
- Backup export password-protected encrypted ZIP hoga; destructive "Erase all data" double confirmation ke baad sab tables + private vault files + secure keys wipe karega.

## 5. AI & Agent Privacy (`v2.0–v2.1`)

- Default Layer 1 100% offline rule-based rahega.
- Optional Layer 2 LLM default OFF rahega; ON hone par bhi document images/PDFs, ID numbers, bank details, phone/address kabhi LLM ko nahi jayenge.
- Per-module agent access toggles aur har write/delete action par user confirm card mandatory rahega.

## 6. Finance Ledger Safety (`v0.7`)

- `transactions.workspace_id` `NOT NULL` enforced (schema + runtime validation).
- Amounts sirf integer `paise` me (`Math.round` / integer arithmetic only — floats banned).
- Balance kabhi cached field par trust nahi karega; query se compute aur Jest property/randomized tests se verified rahega.
