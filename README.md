# TubeLean

**YouTube, without the overhead.**

TubeLean is a Manifest V3 extension for Chromium. It hides identifiable Shorts and opens Shorts videos in the regular player by default. Playback, interface cleanup and player utilities are opt-in.

![TubeLean popup in dark mode](docs/popup.png)

## Install

1. Download and extract [TubeLean 1.0.2](release/TubeLean-1.0.2.zip).
2. Open your browser's Extensions page (`chrome://extensions`, `brave://extensions`, `vivaldi://extensions` or `edge://extensions`).
3. Turn on **Developer mode**, choose **Load unpacked**, and select the extracted folder containing `manifest.json`. From a local checkout, select the repository root.
4. Open or reload YouTube. Use the toolbar popup to change settings.

## Features

- Hide Shorts shelves, cards, channel tabs and navigation links independently of redirecting Shorts URLs. Redirects preserve query parameters and fragments.
- Choose a quality ceiling, set speed and volume, remember volume, or opt into quality enforcement. Configure autoplay, captions, original audio, ambient mode, stable volume and theater mode.
- Hide individual player overlays, comments, related videos, merchandise, promotions and supported thumbnail previews. Expand descriptions or clean tracking parameters from supported share dialogs.
- Fill the browser viewport with the desktop player or change volume with the scroll wheel. The popup includes a master switch, themes and versioned local JSON settings.

Site-specific features depend on YouTube's current markup and player API. See the [test results and compatibility notes](docs/verification.md), [privacy statement](PRIVACY.md), [changelog](CHANGELOG.md) and [MIT license](LICENSE).

## Development

The extension loads directly from source. There is no build step or runtime dependency. `src/shorts.js` owns Shorts recognition and in-page redirects, `src/interface.js` owns CSS cleanup rules, and `src/player.js` wraps page-world player calls. The isolated content script owns storage, navigation and style activation. The page-world player code has no extension API access. A Manifest V3 worker updates Chromium's declarative redirect rules on install and when the redirect setting changes. Chromium applies the rules before loading a Shorts document, with no worker on the navigation path.

Run `node --test tests/logic.test.js` with Node 24. For browser tests, set `TUBELEAN_CHROMIUM` to a Chromium or Chrome for Testing executable and run `node tests/browser.mjs`. Add `--live` for a logged-out YouTube smoke check using a fresh browser profile.
