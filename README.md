# Bloom Loop

**Relax. Tap the glow. Pocket the bonus.**

Bloom Loop is a one-tap cosmic garden arcade game designed to feel generous: slow enough to relax, forgiving enough to play with one thumb, and rewarding enough that every few seconds feels like a small win.

Play: https://mtcs9918.github.io/bloom-loop/ · Privacy: https://mtcs9918.github.io/bloom-loop/privacy.html

![Bloom Loop social card](assets/social-card.png)

## The feel

- **One simple rule:** tap or press Space when the comet enters the glowing arc. Letting it pass costs nothing; three taps outside the glow end the run.
- **Generous timing:** the target starts wide, the comet starts slowly, and imperfect timing still counts as `NICE`.
- **Faster, longer-lived pacing:** speed begins at 1.92 rad/s, adds 0.082 on every hit, and climbs toward 4.90 rad/s. After ten hits, the comet also has a gradually rising chance to reverse orbit, with a visible toast when it happens.
- **Ten-thousand-point comet bursts:** at 10,000, 20,000, 30,000 and every following 10,000-point boundary, the current comet explodes into a large particle burst and is replaced by a new, differently colored comet. The HUD names the active comet, and six designs cycle: Sunfire, Aqua, Rose, Violet, Ember and Prism.
- **Lucky ×3:** every fifth bloom becomes a wider, brighter lucky target worth triple points.
- **Fast reward ramp:** chain multiplier rises every three hits, up to ×8. A full bonus meter adds ×2 for 5.5 seconds.
- **Comeback mechanics:** a wrong tap preserves half the bonus meter, and every twelve hits brings one lost bloom back.
- **Instant retry:** a run lasts seconds; the next one starts immediately.
- **Daily Bloom:** a seeded daily run gives everyone the same sequence, with an on-device streak.
- **Gentle feedback:** a wrong tap says “Almost! shake it off”; there are no lives to purchase.
- **3D orbit:** the track is tilted in perspective, with depth-scaled targets, a front/back comet trail, grounded flower shadows and layered glow.
- **One local sponsorship slot:** every second Game Over shows a clearly labeled 10-second advertisement before the result card. Advertisers contact `justformv@gmail.com`; no third-party ad SDK or tracking is used.

The Android build is offline, portrait, and oriented toward short relaxing sessions. Sound and haptic feedback can each be switched off.

## Run locally

Requires Node.js 20 or newer.

```bash
node server.mjs
# open http://127.0.0.1:4174
```

Controls: click/tap the game area or press `Space`. The PWA manifest and service worker make the browser build installable and offline-capable after first load.

Open `index.html` through `node server.mjs` or the public URL above. Directly double-clicking a local `file://` copy now redirects to the hosted HTTPS game because browsers block JavaScript modules on `file://`.

## Tests

```bash
node --test
node scripts/verify.mjs
```

The deterministic engine tests cover timing windows, wrapper math, scoring, multipliers, lucky targets, overdrive, life restoration, smooth acceleration, cooldowns, harmless passes, seeded daily runs, ranks, the every-second-Game-Over rule and a 10,000-frame stress loop. A browser end-to-end test also verifies the real countdown, contact link and automatic reveal of the result after the sponsorship slot.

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

- 15 deterministic tests passing
- Automated real-browser run: 12 consecutive hits reached 630 points; the fifth hit paid ×3, four hits activated the ×2 rush, and hit twelve restored a bloom
- Automated comet milestone run: 10,000 exploded Sunfire and awakened Aqua; 20,000 exploded Aqua and awakened Rose, with over 80 fresh particles per transition and no browser errors
- Automated ad flow: first Game Over shows the result normally; second shows a 10-second local sponsor slot and then reveals the result
- Desktop and 390 × 844 mobile layouts visually tested
- PWA offline shell and local save state
- Debug APK, signed release APK, and signed release AAB built from the same web bundle
- No network permission in Android 1.2.x; only optional `VIBRATE` plus Android's internal WebView receiver permission

## Privacy

The game has no accounts, analytics, third-party ads SDK, remote fonts, or network calls. The built-in sponsorship slot is local HTML and opens the device email app only if the player chooses the contact button. Scores and preferences stay in local storage on the device. Read the complete [privacy policy](privacy.html).

## Launch and monetization

The app is prepared for a soft launch. It has **not** been uploaded to Google Play. The signed bundle, listing copy, data-safety answers, review notes, and a realistic three-day promotion plan are in [`docs/play-listing.md`](docs/play-listing.md) and [`docs/gtm.md`](docs/gtm.md).

There is no AdMob or other programmatic ad network ID configured. Direct sponsor inquiries go to `justformv@gmail.com`. Any future ad network, rewarded ad, theme, or purchase must be integrated and disclosed before release.

## License

MIT for the game code. Fredoka is included under the SIL Open Font License in `assets/fonts/OFL.txt`.
