# WORKSPACES + FINANCE

## Workspaces

Har task, transaction, note, idea, goal aur project ek workspace se belong karta hai. Top switcher: `All` ya koi specific workspace.

Default customizable workspace kinds (`workspaces`):

- `personal` — Personal life
- `office` — Office / Job workspaces (sub-workspaces supported via `parent_id`)
- `startup` — Startup / Side-venture workspaces
- `affiliate` — Affiliate / Content ventures
- `group` — Parent container for sub-workspaces

Har workspace ki apni task categories aur finance categories (`categories.workspace_id`) hongi.

## Non-Negotiable Finance Rules

1. `transactions.workspace_id` **NOT NULL** — personal aur business hisaab kabhi mix nahi.
2. **Workspace vs Account:** Workspace batata hai _kiska_ kharcha/income hai; Account batata hai _paisa kahan se gaya/aaya_ (`Cash`, `UPI`, `Bank`, `Wallet` — sirf label, koi bank login nahi).
3. **Reimbursable Tracking:** Office kharcha jo company se wapas milna hai use `reimbursable = true` aur `reimbursed_at` se track karo. Workspace-wise "Pending reimbursement" total dikhao.
4. **Transfers:** Account-to-account transfer income ya expense me count nahi hoga.
5. **Integer Paise Only:** Har amount database aur math me integer `paise` me store hoga (floating point banned).
6. **Balance Identity:**
   - Month opening = pichhle month ka closing (`accounts.opening_paise` se chain hota hai)
   - Account-level `Closing = Opening + Income - Expense + Transfers In - Transfers Out`
   - Workspace-level par `Income`, `Expense`, `Net` dikhega (balance account-level par rehta hai).
7. **Computed Always:** Edit/delete par stored balance mutate karne ke bajaye hamesha query se recompute karo.

## Reports & Export

- Month summary (account-wise opening/income/expense/closing + workspace-wise income/expense/net)
- Category breakdown, top 5 expenses, budget vs actual, pending reimbursements, 12-month year chart
- Export: CSV (workspace + date range), full JSON, encrypted ZIP backup

## Mandatory Jest Tests (`v0.7`)

- `closing(m) === opening(m + 1)`
- Transfer kabhi total income/expense nahi badalta
- Reimbursable pending == unreimbursed workspace expenses
- Zero float precision drift (`0.1 + 0.2` class bugs impossible)
- Workspace filter me kisi aur workspace ka data leak nahi
- `1000` randomized transactions par balance identity invariant pass hoti hai

## Never Store

Passwords, OTP, bank/UPI PIN, card number, CVV, net-banking credentials.
