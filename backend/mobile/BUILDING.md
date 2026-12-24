# Building the app

There is no Java runtime on the machine these notes were written on, so the
app is built by EAS — Expo's cloud builder — rather than locally. That needs
an Expo account, which is free.

```bash
npm install -g eas-cli
eas login
cd backend/mobile
eas build --platform android --profile preview
```

`preview` produces an **APK**, which is what you sideload and what the
website's download button serves. When it finishes, EAS gives a download
link; put that file on the GitHub release so
`releases/latest/download/StellarFitness.apk` keeps working:

```bash
gh release upload android-v1.0.0 StellarFitness.apk --clobber
```

## The Play Protect warning

Android shows "Play Protect doesn't recognise this app" for anything
installed outside the Play Store, and asks for the phone's lock-screen PIN
before it will allow the install. **Neither can be turned off from inside the
app** — they are Android's own controls for sideloaded software, and no
setting, signature or manifest entry removes them.

The only thing that does is publishing on Google Play. That needs a developer
account (a one-off fee), an app review, a privacy policy URL and a completed
data-safety form. After that, installing is one tap with no warning.

The `production` profile builds an **AAB** for exactly that. It also fixes the
download size: the current APK is 95 MB because it carries all four CPU
architectures, while Google Play sends each phone only the part it needs,
which is roughly 25 MB.

## The icon and splash

`assets/` holds `icon.png`, `adaptive-icon.png`, `splash.png` and `logo.png`,
all cut from the club's original logo file. Before these existed `app.json`
set background colours and no images at all, so Android drew its own default
icon and the splash was a plain black screen.
