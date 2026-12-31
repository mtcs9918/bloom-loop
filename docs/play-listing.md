# Google Play listing packet

Status: **not uploaded**. Signed artifacts are ready for owner review after the playable test.

## Identity

- App name: **Bloom Loop**
- Package: `com.bloomloop.game`
- Version: `1.2.0` (version code 5)
- Category: Games → Arcade (Casual is the alternate)
- Content type: Game
- Price: Free initially
- Orientation: Portrait
- Minimum Android: API 26 (Android 8.0)
- Target Android: API 37

## Store copy

**Title (23/30):** Bloom Loop: Calm Arcade

**Short description (74/80):** Relax with one-tap blooms, generous timing, and lucky ×3 bonuses.

**Full description:**

> Tap the light. Pocket the bonus.
>
> Bloom Loop is a cozy one-tap arcade game about turning a little light into a whole galaxy of flowers.
>
> There is only one rule: tap when the comet enters the glow. Timing is generous, the comet starts gently, and even an imperfect tap still counts as a nice bloom. Every fifth bloom turns into a bright Lucky ×3 target. Stack a chain to raise your multiplier, fill the Bonus Rush meter, and watch your garden grow.
>
> No pressure. No complicated controls. A missed bloom only says “shake it off,” half your bonus charge stays with you, and twelve steady hits restore a lost bloom. Play for thirty seconds or ten minutes, then come back for the same Daily Bloom sky everyone shares.
>
> - One-thumb control: tap anywhere or press Space
> - Lucky ×3 blooms every five hits
> - Combo multiplier up to ×8 plus a ×2 Bonus Rush
> - Gentle recovery and no pay-to-win lives
> - A 3D orbital garden with front/back depth and luminous perspective
> - A seeded Daily Bloom and local streak
> - Handcrafted procedural visuals, soft sound, optional haptics
> - Works fully offline and collects no data
>
> Relax. Tap the glow. Let the bonuses stack.

## Graphics inventory

- Play icon: `docs/store/icon-512.png` (512 × 512)
- Feature graphic: `docs/store/feature-graphic.png` (1024 × 500)
- Phone screenshots: five real 1170 × 2532 captures in `docs/store/`
- Captured sequence: menu, active orbit, Lucky ×3 bloom, Bonus Rush chain, result card
- `06-sponsor-slot.png` is an internal QA capture of the ten-second local sponsor placement, not a primary store screenshot
- 7-inch and 10-inch screenshots are only required if tablet distribution is selected. The current activity is portrait-locked and is primarily a phone experience.

## Content rating questionnaire preparation

- Violence, blood, sexuality, nudity: none
- Profanity, drugs, alcohol, tobacco, gambling: none
- User-generated content, social features, location sharing: none
- Ads: yes — the app shows a clearly labeled local sponsorship message after every second Game Over
- Third-party ad SDK: none in version 1.2.x
- In-app purchases: none in version 1.2.x
- Expected rating: Everyone / PEGI 3 / IARC 3+

## Data Safety answers for version 1.2.x

- Does the app collect or share required user data types? **No**
- Data collected: **None**
- Data shared: **None**
- Is data encrypted in transit? Not applicable; no data leaves the device
- Can users request deletion? Local progress clears with Android app storage; no server copy exists
- Independent security review: No
- Families policy: not targeting children specifically; general audience
- Ads declaration: **Yes, contains ads** — a ten-second locally bundled sponsorship message is shown after every second Game Over. No ad SDK or advertising ID is used.
- Permissions: `VIBRATE` is optional haptic feedback; Android adds a signature/internal receiver permission to the merged manifest. No internet, location, contacts, camera, microphone, storage, or advertising-ID permission is requested.

Recheck the Play Console Data Safety report against the final merged manifest and SDK inventory before submission. If AdMob, purchases, analytics, or crash reporting are added later, update both the policy and these answers.

## App access instructions

No login, account, invite code, or special access is required. Tap **Start blooming**, then tap anywhere when the comet enters the glowing arc. Press `P`/pause button to pause. Sound and Feel toggles are on the title screen.

## Testing before production

1. Install `release/bloom-loop-1.2.0.apk` on at least one physical Android device.
2. Verify cold start, splash, full-screen portrait layout, tap latency, audio unlock, vibration toggle, pause/resume, home button, daily run, process death, and offline airplane mode.
3. Check the Play Console pre-launch report on the signed AAB.
4. Complete a closed test if the Play account is subject to the new-developer testing requirement.
5. Only then upload the AAB, complete the listing, and submit for review.

## Signing custody

The upload keystore was generated on this device and kept outside the repository under the user's `.cache/bloom-loop-build` directory. Back it up to two secure locations before production upload. Never commit `*.jks`, `*.keystore`, or `keystore.properties`. If Play App Signing is enabled, Google holds the app-signing key and this upload key is used to authenticate updates.

No Google Play service account or Play Console publishing credentials were available during the build, so no store upload was attempted.
