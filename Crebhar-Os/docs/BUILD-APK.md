# BUILD-APK — Local se Real Android APK

Native modules (exact alarm, voice, biometrics, document scanner) ki wajah se **Expo Go nahi**, development/release build chahiye.

## 1. One-Time Windows Setup (Local APK ke liye)

1. **Node.js LTS** (`v22.x` already installed)
2. **JDK 17** (Eclipse Adoptium Temurin 17 recommended) + `JAVA_HOME` env var set karo
3. **Android Studio** install karo -> SDK Manager me Android SDK Platform + Build-Tools + Platform-Tools install karo
4. Environment variables set karo:
   - `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`
   - `PATH` me add karo: `%ANDROID_HOME%\platform-tools` aur `%JAVA_HOME%\bin`
5. Phone par: Settings > About phone > Build number `7` baar tap > Developer options > **USB debugging ON**
6. USB connect karke verify karo:
   ```powershell
   adb devices
   ```

## 2. Daily Development (Debug Build + Hot Reload)

`Crebhar-Os/` folder ke andar run karo:

```powershell
npx expo install expo-dev-client
npx expo run:android
```

Pehli native build me `5–15 min` lagte hain. Uske baad Metro hot reload turant kaam karta hai.

## 3. Installable Release APK (Local Gradle)

```powershell
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleRelease
```

Output APK: `android/app/build/outputs/apk/release/app-release.apk`
Phone me install karne ke liye:

```powershell
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

Cloud/EAS alternative (bina local Android Studio ke APK banana ho to):

```powershell
npx eas-cli build --platform android --profile preview
```

## 4. Signing & Secret Protection (`v1.0` se pehle)

- Ek upload/release keystore banao (`keytool -genkeypair ...`), aur **alag offline/secure jagah backup rakho**. Keystore khoya to app update nahi ho payega.
- Keystore passwords sirf local gitignored file (`keystore.properties` / `local.properties`) me rakho — repo me kabhi commit mat karo.
- `.gitignore` verified: `*.keystore`, `*.jks`, `android/`, `ios/`, `*.apk`, `.env*`.

## 5. Version Bumping

Har release par `app.json` me:

- `expo.version` update karo (e.g., `"0.1.0"`, `"0.2.0"`)
- `expo.android.versionCode` `+1` increment karo

## 6. Common Troubleshooting

- `JAVA_HOME` error -> JDK 17 (`17.x`) set verify karo (JDK 21/23 kuch RN Gradle plugins ke saath issue de sakta hai)
- Gradle out of memory -> `org.gradle.jvmargs=-Xmx4g`
- Alarm miss ho raha hai -> Phone Settings > Apps > Crebhar > **Alarms & reminders = Allowed** aur **Battery = Unrestricted**
