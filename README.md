<a id="readme-top"></a>

[![Stars][stars-shield]][stars-link]
[![Issues][issues-shield]][issues-link]
[![MIT License][license-shield]](LICENSE)

<div align="center">
  <a href="https://github.com/Swmarly/TubeLean">
    <img src="icons/128.png" alt="TubeLean logo" width="72" height="72">
  </a>
  <h1>TubeLean</h1>
  <p><strong>YouTube, without the overhead.</strong></p>
  <p>
    <a href="#installation"><strong>Install TubeLean</strong></a>
    &middot;
    <a href="docs/verification.md">Compatibility</a>
    &middot;
    <a href="https://github.com/Swmarly/TubeLean/issues/new">Report a Bug or Request a Feature</a>
  </p>
</div>

<details>
  <summary>Table of Contents</summary>
  <ol>
    <li><a href="#about-the-project">About the Project</a></li>
    <li><a href="#built-with">Built With</a></li>
    <li><a href="#getting-started">Getting Started</a></li>
    <li><a href="#usage">Usage</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#contact">Contact</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

## About the Project

TubeLean is a Chromium extension for controlling YouTube’s layout and playback. It hides identifiable Shorts and opens direct Shorts links in the regular video player by default. Playback controls, layout changes, and interface cleanup are opt-in. [Privacy statement](PRIVACY.md)

![TubeLean popup in dark mode][popup-screenshot]

### Built With

TubeLean uses Manifest V3, JavaScript, HTML, and CSS. It loads directly from source and has no build step or runtime dependencies. Chromium applies declarative rules to direct Shorts navigations before the page loads. The extension worker updates those rules when the redirect setting changes.

<p align="right"><a href="#readme-top">Back to top</a></p>

## Getting Started

### Prerequisites

Use a Chromium browser that supports Manifest V3, such as Chrome, Brave, Edge, or Vivaldi.

### Installation

1. Download and extract [TubeLean 1.1.5][download] or clone [the repository][project].
2. Open your browser’s Extensions page (`chrome://extensions`, `brave://extensions`, `edge://extensions`, or `vivaldi://extensions`).
3. Enable **Developer mode**, select **Load unpacked**, and choose the folder that contains `manifest.json`.
4. Open or refresh YouTube, then select TubeLean in the browser toolbar.

<p align="right"><a href="#readme-top">Back to top</a></p>

## Usage

- **YouTube** lets you control Shorts hiding and redirection separately. Set video, post, or Shorts row counts on supported desktop grids, fit rows to narrower windows, widen channel pages, hide avatars, or show full titles. Turn off Shorts hiding to adjust Shorts rows.
- **Player** lets you set a quality ceiling, speed, and volume, configure autoplay and captions, hide individual overlays, or enable scroll-wheel volume.
- **Settings** lets you change the popup theme, import or export local JSON preferences, and restore defaults. The master switch is in the popup header.

Layout, playback, and cleanup features depend on the YouTube markup and APIs available in your session. [Verification and compatibility notes](docs/verification.md)

## Roadmap

Browse the [changelog](CHANGELOG.md) for shipped changes and [open issues][issues-link] for proposed work and known bugs.

<p align="right"><a href="#readme-top">Back to top</a></p>

## Contributing

Open an issue or submit a pull request. For a YouTube regression, include the affected URL, browser and extension versions, the TubeLean settings involved, and steps to reproduce it.

### Local checks

Run the logic tests with Node.js 24.

```sh
node --test tests/logic.test.js
```

Set `TUBELEAN_CHROMIUM` to the path of a Chromium or Chrome for Testing executable, then run the browser fixtures.

```sh
node tests/browser.mjs
```

Use `--live` for a logged-out YouTube smoke test or `--live-layout` for channel layout checks. The live tests open a fresh browser profile.

## License

TubeLean is available under the [MIT License](LICENSE).

## Contact

Use [GitHub Issues][issues-link] for project questions, bug reports, and feature requests. [TubeLean on GitHub][project]

## Acknowledgments

- [YouTube Row Fixer](https://github.com/sapondanaisriwan/youtube-row-fixer) by Sapondanai Sriwan, whose native grid approach TubeLean adapts.
- [Best-README-Template](https://github.com/othneildrew/Best-README-Template) by Othneil Drew.

<p align="right"><a href="#readme-top">Back to top</a></p>

[project]: https://github.com/Swmarly/TubeLean
[download]: release/TubeLean-1.1.5.zip
[popup-screenshot]: docs/popup.png
[stars-shield]: https://img.shields.io/github/stars/Swmarly/TubeLean?style=for-the-badge
[stars-link]: https://github.com/Swmarly/TubeLean/stargazers
[issues-shield]: https://img.shields.io/github/issues/Swmarly/TubeLean?style=for-the-badge
[issues-link]: https://github.com/Swmarly/TubeLean/issues
[license-shield]: https://img.shields.io/badge/license-MIT-blue?style=for-the-badge
