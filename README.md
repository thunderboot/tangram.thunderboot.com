# tangram.thunderboot.com

The website of Tangram Mania. Static files with no build step, made for GitHub Pages like `tiledash-links`.

- `index.html`, `site.js`: the front page, in English and Swedish. The English text is also in the HTML, for visitors without JavaScript: change both.
- `puzzle.js`: the playable levels on the front page, taken from the app's level files.
- `site.css`: the app's colours in light and dark, from `ThemeSetup.cs` in the `tangram` repo.
- `privacy/`: the same text as `Store/privacypolicy.html` in the `tangram` repo. Change both.
- `assets/screens/`: the App Store images from `Store/app-store/iphone`, scaled to 520 pixels wide.

When the game is public on Google Play, fill in `PLAY_URL` at the top of `site.js`.

To try it locally: `python -m http.server 8000` in this folder, then open http://localhost:8000/.
