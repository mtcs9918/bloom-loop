# Bloom Loop

**Relax. Tap the glow. Pocket the bonus.**

Bloom Loop is a one-tap cosmic garden arcade game designed to feel generous: slow enough to relax, forgiving enough to play with one thumb, and rewarding enough that every few seconds feels like a small win.

Play: https://mtcs9918.github.io/bloom-loop/ · Privacy: https://mtcs9918.github.io/bloom-loop/privacy.html

![Bloom Loop social card](assets/social-card.png)

## The feel

- **One rule:** tap or press Space when the comet enters the glowing arc.
- **Generous timing:** the target starts wide, the comet starts slowly, and imperfect timing still counts as `NICE`.
- **Gentle acceleration:** every successful bloom adds a little speed; the orbit gets noticeably livelier while staying short of its relaxed cap.
- **Lucky ×3:** every fifth bloom becomes a wider, brighter lucky target worth triple points.
- **Fast reward ramp:** chain multiplier rises every three hits, up to ×8. A full bonus meter adds ×2 for 5.5 seconds.
- **Comeback mechanics:** a miss preserves half the bonus meter, and every twelve hits brings one lost bloom back.
- **Instant retry:** a run lasts seconds; the next one starts immediately.
- **Daily Bloom:** a seeded daily run gives everyone the same sequence, with an on-device streak.
- **No pressure:** failure feedback says “Almost! shake it off”; there are no lives to purchase and no forced ads.

The Android build is offline, portrait, and oriented toward short relaxing sessions. Sound and haptic feedback can each be switched off.

## Run locally

Requires Node.js 20 or newer.

```bash
node server.mjs
# open http://127.0.0.1:4174
```

Controls: click/tap the game area or press `Space`. The PWA manifest and service worker make the browser build installable and offline-capable after first load.

## Tests

```bash
node --test
node scripts/verify.mjs
```

The deterministic engine tests cover timing windows, wrapper math, scoring, multipliers, lucky targets, overdrive, life restoration, smooth acceleration, cooldowns, passing the target, seeded daily runs, ranks, and a 10,000-frame stress loop.

## Android build

The native shell uses Capacitor 9.2.1 with Android SDK 37 and JDK 21.

```bash
pnpm install
pnpm cap:sync
cd android
./gradlew assembleDebug
```

Release builds use an upload keystore supplied outside the repository:

```properties
# /secure/path/keystore.properties
storeFile=/secure/path/bloom-loop-upload.jks
storePassword=...
keyAlias=bloom-loop-upload
keyPassword=...
```

```bash
# PowerShell syntax
$env:BLOOM_LOOP_KEYSTORE_PROPERTIES = 'C:/secure/path/keystore.properties'
cd android
./gradlew bundleRelease assembleRelease
```

Never commit the keystore or `keystore.properties`. The signed Android App Bundle is the Play Store upload artifact. The APK is for direct device testing only.

## What is verified

- 10 deterministic engine tests passing
- Automated real-browser run: 12 consecutive hits reached 630 points; the fifth hit paid ×3, four hits activated the ×2 rush, and hit twelve restored a bloom
- Desktop and 390 × 844 mobile layouts visually tested
- PWA offline shell and local save state
- Debug APK, signed release APK, and signed release AAB built from the same web bundle
- No network permission in Android 1.0.x; only optional `VIBRATE` plus Android's internal WebView receiver permission

## Privacy

The game has no accounts, analytics, ads SDK, remote fonts, or network calls. Scores and preferences stay in local storage on the device. Read the complete [privacy policy](privacy.html).

## Launch and monetization

The app is prepared for a soft launch. It has **not** been uploaded to Google Play. The signed bundle, listing copy, data-safety answers, review notes, and a realistic three-day promotion plan are in [`docs/play-listing.md`](docs/play-listing.md) and [`docs/gtm.md`](docs/gtm.md).

No ad network or payment provider is configured. Any future rewarded-ad, theme, or remove-ads purchase must be integrated and disclosed before release.

## License

MIT for the game code. Fredoka is included under the SIL Open Font License in `assets/fonts/OFL.txt`.
