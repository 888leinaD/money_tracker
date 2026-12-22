@AGENTS.md

## App name: Bloceq (renamed from Money Tracker on 22 Dec 2026)

The app is called **Bloceq**, made by the studio **Dafob**. It used to be "Money Tracker", and the folder is still `money-tracker`.

- Use "Bloceq" in every user-facing text, in all languages (`src/i18n/`). Never write "Money Tracker" again.
- Brand colours: the app's own blues from `src/theme/theme.ts`: `#1F6FE5` (light-mode accent) and `#3B8FFF` (dark-mode accent). Icon tile and adaptive-icon background `#E8F1FE`, splash backgrounds `#F3F5F9` (light) and `#070B14` (dark). The logo was green before 22 Dec 2026; don't bring green back.
- Logo: the "Slip", a blue receipt with a torn bottom edge and "bloceq" in white. It is in `assets/icon.png`, `splash-icon.png` (light, `#1F6FE5`), `splash-icon-dark.png` (dark, `#3B8FFF`), `android-icon-*.png` and `favicon.png`, and is set up in `app.json` (icon, adaptive icon, `expo-splash-screen` plugin, notification colour). Changes there need a new native build (`npx expo prebuild --clean`, then `npx expo run:android`).
- Kept the old names on purpose, do not rename them:
  - Android package `com.moneytracker.app`: changing it makes the phone install a separate app and the existing data is lost.
  - Database file `money.db`: holds the user's data.
  - Receipt photos saved before the rename are in the `money_tracker` album. New ones go to the `Bloceq` album (`ALBUM` in `src/lib/receipt-photo.ts`). Photos are found by id, so both keep working.
- Profile says "Made by Dafob" (changed from DanoB on 22 Dec 2026).
