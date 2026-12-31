# HablaBeat for iPhone: release steps and phone checklist

## Build on GitHub (no Mac needed)

`.github/workflows/ios.yml` builds the app on a GitHub Mac.

- Pushing to `claude/ios-cleanup` makes a test build: it opens the app in a simulated iPhone and saves a screenshot. Nothing goes to Apple.
- Pushing to `ios-release` also uploads the app to App Store Connect. Test it with TestFlight, then submit it for review there. Raise the version number in Xcode's project file after each release; the build number goes up by itself.

Uploading needs three repository secrets (GitHub → Settings → Secrets and variables → Actions):

| Secret | What goes in it |
| --- | --- |
| `APPLE_KEY_ID` | Key ID from App Store Connect |
| `APPLE_ISSUER_ID` | Issuer ID from the same page |
| `APPLE_API_KEY` | Everything inside the downloaded `.p8` file |

## Build and measure (on a Mac with Xcode)

```bash
git fetch origin && git checkout claude/ios-cleanup && git pull
```
```bash
npm install --legacy-peer-deps
```
```bash
npm run build:ios
```
```bash
npx cap open ios
```

`build:ios` stops if the web files go over 30 MB, so large files can't slip back in.

1. In Xcode choose **Any iOS Device (arm64)**, then **Product → Archive**.
2. **Distribute App → Custom → Release Testing**, and set App Thinning to **All compatible device variants**.
3. Export, then open `App Thinning Size Report.txt`. "Compressed" is the download size, "uncompressed" is the installed size.
4. To send it to Apple: **Distribute App → App Store Connect → Upload**. The version is 1.1, build 3.

From the command line instead:

```bash
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' -archivePath build/HablaBeat.xcarchive archive
```
```bash
du -sh build/HablaBeat.xcarchive/Products/Applications/App.app
```

## Rules that keep downloads working

- Never replace a song file in `public/audio` once an app that uses it is out. Shipped apps check the exact file. Publish a changed song under a new name.
- Videos stream from `https://hablabeat.com/videos/`. Keep them on the site.

## Check on a real iPhone

**Update first**
- [ ] Install the new version over the App Store version: scores, coins, stamps and favorites are all still there.

**Screen fit**
- [ ] On a phone with a notch or Dynamic Island: nothing hides behind it, or behind the home bar, on Home, a song, karaoke, results, the world game and the fly games.
- [ ] On an iPhone SE: Play shows without scrolling.
- [ ] With the largest text size, all screens still fit. (Text in the app does not grow with Dynamic Type.)

**Downloads**
- [ ] Song 6 on cellular: progress shows, then the song starts.
- [ ] Airplane Mode halfway through: "Resume download" appears and continues from where it stopped.
- [ ] Close the app halfway through a download and reopen it: All songs shows the saved percent.
- [ ] Airplane Mode: songs 1–5 and any downloaded song play, and tapping the bunny doesn't get stuck.
- [ ] Remove a downloaded song: its score stays.

**Sound and timing**
- [ ] Mute switch on: note whether songs are silent. (Not changed in this version.)
- [ ] Words reach the line on the beat, at the start and end of a long song, at Normal and Slower.
- [ ] Bluetooth headphones: note any delay.
- [ ] Lock the phone or take a call mid-song: it pauses, and waits for Resume.
- [ ] Karaoke plays past 30 seconds without restarting.

**Recall Test and My words**
- [ ] No test appears during a song.
- [ ] On results: Skip, Later and Try it all work, and Next song never waits for the test.
- [ ] Close a test halfway: it appears under "Ready when you are".
- [ ] Force-quit and reopen: My words still shows the results.
- [ ] Explore opens the map. Switch between Nouns and Verbs, tap a pin, then the HablaBeat logo, and check each goes where it should.
- [ ] Flashcards: 🔊 says the word in Spanish, and "Still learning" words show up in My words.
- [ ] Flashcards on a country page: mark a few "I know it", close, reopen the app. The count is still there, and matches the Flashcards tab.

**Dance pad on iPhone (find out whether it works before promising it)**
- [ ] Pad only, no taps: pick a song, play it, stand on ← and → to pause, Settings, Set up Pad, resume, finish, next song.
- [ ] One arrow moves the orange outline, ← and → together select, ↑ and ↓ together go back.
- [ ] Connect the pad (USB adapter or Bluetooth), start a song and step. If nothing happens, iOS doesn't recognize that pad.
- [ ] Pause → Settings → Set up Pad: each arrow lights up, and lands in the right lane.
- [ ] TV view on: a song turns sideways, and the app is upright again on Songs. Try it with Portrait Lock on too.
- [ ] TV view off: turning the phone sideways never rotates the app, including right at launch.
- [ ] On the TV, by HDMI adapter and by Screen Mirroring: steps feel in time with the music.

**Daily habit (new after 1.1)**
- [ ] Finish a song: stars and words, then the streak, then the reminder offer the first time.
- [ ] Say yes to a reminder. It arrives at that time, and stays quiet on a day whose song is done.
- [ ] Say no in the iPhone's permission box: the app explains how to turn it on later.
- [ ] Finish a country: the stamp shows, and Share my stamp opens the share sheet with a picture.
- [ ] Buy an outfit: the bunny wears it on the home screen after reopening the app.
- [ ] Open song 6 or later on a slow connection: the word match shows, and the song waits for Play.

**Top bar**
- [ ] Streak, coins and time show on Home, Map, Progress and Flashcards. Tapping the time sets a daily or weekly goal.
