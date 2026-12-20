<div align="center">
	<img src="https://wordnote.app/appicon.png" width="200" height="200">
	<h1>Wordnote</h1>
	<p>
		<b>The fast way to check a word definition</b>
	</p>
	<br>
	<br>
	<br>
</div>

A simple and elegant notebook to write new words and discover their meanings and synonyms. Open a new note, whether if it's for a specific book or for a new language you're learning, write the word you're looking for and see its definition and synonyms. The word is listed there so you can go back to your note and review your recent learnings.

Easy to load, the dictionaries are locally stored in your phone for a quick database search. An accessible dictionary app to have by your side at all times, with your findings stored for future consultations. Elegant and simple.

- Offline First
- Elegant and clean
- Store your words
- iCloud and Google Drive Sync
- Multiple Languages

## Download

<a href="https://apps.apple.com/app/wordnote-dictionary/id1596537633" rel="nofollow"><img src="https://tools.applemediaservices.com/api/badges/download-on-the-mac-app-store/black/en-us?size=250x83&releaseDate=1615852800" alt="" width="160"></a>

<a href="https://play.google.com/store/apps/details?id=com.zehfernandes.dictionote" rel="nofollow"><img src="https://www.wordnote.app/assets/google-play-badge.png" alt="" width="160"></a>

## Development

The app runs in a development build (not Expo Go). Build it locally, and again only when native code, native dependencies or the Expo SDK change; JS changes reload live through Metro.

```sh
npx expo run:ios       # build, install and open on the iOS simulator (needs Xcode + CocoaPods)
npx expo run:android   # same on the Android emulator/device
npm start              # later runs: just start Metro and open the installed app
```

The generated `android/` and `ios/` folders are not committed (CNG). EAS is used only for publishing.

Translation uses Apple's Translation framework on iOS 18+ (it does not run in the simulator; test on a device) and Google ML Kit on Android.

## Feedback 

Please open a new [issue](https://github.com/zehfernandes/wordnote/issues) for any feedback you want to give


