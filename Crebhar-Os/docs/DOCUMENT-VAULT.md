# DOCUMENT VAULT + PROFILE

Goal: Saare zaroori personal/education/work documents ek jagah, folder-wise, offline, biometric-locked, aur A4 print/PDF ke liye ready.

## Profile

- Naam, photo, DOB, phone, email, address (permanent + current), blood group, emergency contact
- Work/portfolio links (Portfolio, LinkedIn, GitHub)
- Flexible key/value fields (`profile_fields`)
- One-page "Profile Card" PDF export aur "Quick Share" text snippet

## Default Folders (User editable + subfolders)

1. `Education` (10th, 12th, Degree/Marksheets, Certificates, ID card)
2. `Identity` (Aadhaar, PAN, Voter ID, Driving Licence, Passport)
3. `Work` (Offer letter, Experience letter, Salary slips, Resume)
4. `Finance` (Bank passbook/cancelled cheque, ITR, Insurance, Loan papers)
5. `Travel` (Tickets, Hotel bookings, Visa)
6. `Medical` (Reports, Prescriptions, Vaccination)
7. `Projects/Business` (GST, Agreements, Invoices)
8. `Others`

Education ke liye dedicated **Timeline view**: har level me institute, board/university, year, score (`% / CGPA`), aur linked document.

## Add, Find & Expiry Reminders

- Camera scan (auto-crop, multi-page) ya gallery/PDF picker
- Metadata: Title, folder, issue date, optional expiry date, tags, notes, `number_last4` (sirf last 4 digits — poora number kabhi DB me force nahi)
- Search by title/tag/folder/type + "Expiring soon" + Recent
- Expiry alerts: `60 / 30 / 7` din pehle local notification

## India-Ready Print & PDF Layouts (`expo-print` + `expo-sharing`)

- Aadhaar/PAN front + back **ek A4 page** par
- Passport-size photo sheet (`4 / 6 / 8` per A4 page)
- Education bundle (multiple marksheets merged into one PDF)
- Profile card / one-page resume
- Share karne se pehle confirm dialog + optional watermark (`"For <purpose> only - <date>"`)

## Storage, Lock & Backup Security

- Files app-private `expo-file-system` `documentDirectory` me (gallery me hidden)
- `expo-local-authentication` app lock (har open par ya `1 min` background timeout par)
- Vault screens par Android `FLAG_SECURE` (screenshot/recording block)
- Keys `expo-secure-store` me; real documents/IDs git me kabhi commit nahi
- Export: password-encrypted ZIP -> user manual backup; `30`-day backup reminder
