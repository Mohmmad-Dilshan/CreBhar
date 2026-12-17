# DESIGN — Crebhar

Reference prototypes: `Crebhar.html` & `Crebhar Life OS.html`.
Feel: iOS grouped-list clarity, bade rounded cards, soft blur tab bar, crisp typography, springy 60fps motion.

## Themes (4 Options)

Choices: **Light (default)**, **Dark**, **Auto** (follows system Light/Dark), **Cream** (LifeOS editorial look).
User preference persistent save hoti hai; top-right header theme button + Settings dono se switch ho sakti hai.

### Color Tokens (`src/core/theme/tokens.ts`)

| Token                 | Light                    | Dark                        | Cream                    |
| --------------------- | ------------------------ | --------------------------- | ------------------------ |
| `bg`                  | `#F2F2F7`                | `#0E0E16`                   | `#FAF6EE`                |
| `card`                | `#FFFFFF`                | `#1A1A26`                   | `#FFFFFF`                |
| `cardElevated`        | `#FFFFFF`                | `#232334`                   | `#F5EFE2`                |
| `ink`                 | `#1C1B2E`                | `#F4F4FA`                   | `#14213D`                |
| `mute`                | `#85859A`                | `#8F8FA3`                   | `#6B7385`                |
| `line`                | `rgba(28, 27, 46, 0.08)` | `rgba(255, 255, 255, 0.09)` | `rgba(20, 33, 61, 0.08)` |
| `accent`              | `#5B4BFF`                | `#5B4BFF`                   | `#FF7A1A`                |
| `accentGradientStart` | `#7B6CFF`                | `#7B6CFF`                   | `#FF9342`                |
| `accentGradientEnd`   | `#4636E8`                | `#4636E8`                   | `#E8650A`                |
| `sun` (focus/streak)  | `#FF9F1C`                | `#FF9F1C`                   | `#FF9F1C`                |
| `ok` (done/income)    | `#2EC4A0`                | `#2EC4A0`                   | `#2E9E6B`                |
| `bad` (delete/high)   | `#FF4D6A`                | `#FF4D6A`                   | `#D64550`                |

## Typography

- System font (SF Pro on iOS, Roboto/Inter on Android).
- Large Title: `34–36px`, bold (`800`), tight letter-spacing (`-0.8`).
- Section Heading: `15px`, semibold (`600`), muted.
- Body: `16–17px`; Caption: `13px` muted. Sentence case (no ALL CAPS noise).

## Shape & Spacing

- Spacing scale: `4 / 8 / 12 / 16 / 20 / 24` (`screenPadding = 20`).
- Card radius: `18–22`; Sheet radius: `28`; Pill chips: `999`.
- Touch targets: minimum `44x44dp` (`hitSlop` ya padding ke saath).

## Brand Logo & Splash

- Squircle container, accent gradient (`#7B6CFF -> #4636E8`) ya light soft-lavender card (`#FFFFFF -> #E4E0FF`) par brand mark.
- White/Indigo `"C"` arc (`strokeWidth` balanced, round caps) aur andar Saffron (`#FF9F1C`) check mark.
- Splash motion: logo spring-in, app name fade-up, clean reveal (`useReducedMotion` par instant crossfade).

## Navigation Shell (Scalable v0.1 -> v2.1)

Bottom blur tab bar (5 slots):

1. **Aaj** (`Today` — greeting, progress ring, theme switcher, workspace switcher later, daily brief & routine blocks)
2. **Plan** (`Upcoming` + Calendar/Monthly Planner in v0.8)
3. **[+] Center FAB** (opens Quick Add sheet — v0.1 placeholder, v0.2 tasks, v2.0 agent capture)
4. **Focus** (Pomodoro timer screen in early versions; Agent chat tab replaces or pairs cleanly when Agent arrives in v2.0)
5. **More** (Module grid: Stats, Money, Study, Work, Travel, Vault, Profile, Goals, Ideas, Notes, Settings)

## Motion & Copy Tone

- Check: spring pop + `Haptics.ImpactFeedbackStyle.Light`
- Swipe right = done, swipe left = delete
- Respect `useReducedMotion()` across all animated transitions
- Copy: Hinglish, short, friendly ("Aaj", "Kal", "Sab saaf. Plus dabake naya kaam jodo."), actionable errors.

## Responsive & Layout Checklist (Har Version)

- Check widths: `360dp`, `390dp`, `430dp` (phones) aur `768dp` (tablet).
- Koi text truncate/cut na ho, bottom tab bar content overlap na kare (`SafeAreaView` + bottom inset), keyboard khulne par active input visible rahe (`KeyboardAvoidingView`).
