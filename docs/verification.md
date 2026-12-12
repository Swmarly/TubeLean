# Verification and compatibility

## Functional evidence

The automated tests use Node's built-in test runner and Chromium DevTools Protocol. The Chromium fixture run loads TubeLean as an unpacked extension in a fresh profile and fulfills YouTube document requests with local HTML. Its baseline uses the same Chromium executable and fixture without the extension. The optional live run uses a separate fresh profile and rejects optional cookies when the English consent button is available.

| Coverage | Evidence |
|---|---|
| Search | One live logged-out search returned 68 Shorts links and three Shorts-only grids. All 68 links and all three grid shells were hidden. Fixtures preserve a grid containing both formats. |
| Home, feeds, Explore, history, subscriptions, channel videos | Fixtures cover desktop shelf shells and reusable video cards, including dynamic inserts and regular vertical short-duration cards. Live logged-out home had no populated recommendation grid in the inspected session. Individual production feeds remain unverified. |
| Watch sidebar, playlists, Watch Later, liked videos | Fixture coverage for compact recommendations and playlist video renderers. Production variants remain unverified. |
| Channel Shorts tab, expanded and collapsed navigation, notifications | Fixture coverage for each renderer, with a separate direct channel-tab redirect test. Logged-in production notification and navigation variants remain unverified. |
| End screen, post-playback, mobile | Fixture coverage for end-screen and videowall links, mobile shelf and card filtering, and direct mobile URL redirection. Production recommendations at video end and mobile layouts remain unverified. |
| Direct and SPA redirects | Live direct Shorts URL reached the standard watch page after consent. Chromium fixture tests cover timestamps, SPA navigation, Back and Forward, a new mobile tab, channel redirects and independent hide and redirect settings. |
| Player and settings | Live playback changed from 320 × 240 to 192 × 144 after enabling the 144p cap with enforcement, and playback time advanced. Fake-player tests verify quality ceilings, one-time application, retaining a later quality change, event-driven enforcement, speed and listener teardown. Real Chromium popup tests verify autosave, section state, valid import, invalid-version rejection, downloaded export, reset and theme selection. |
| Browser and account variants | Verified in headless Chromium on Windows. Stock Chrome, Brave, Edge, Vivaldi, logged-in surfaces, live streams, production playlists, native fullscreen and content blocker combinations (including uBlock Origin) still need their own test runs. Other cleanup and playback switches have source-level review and need production coverage. |

## Performance

The default-settings comparison uses Chromium CDP `Performance.getMetrics` after forced garbage collection in separate fresh profiles. The idle window is three seconds. The stress fixture makes 60 same-document URL changes while replacing batches of 60 Shorts cards, then removes the fixture container and collects garbage. These are fixture measurements from one run. They do not establish a live YouTube resource bound.

| Metric | Baseline | TubeLean defaults |
|---|---:|---:|
| Initial post-GC JavaScript heap | 505,368 B | 841,708 B |
| Post-GC heap after idle | 695,880 B | 1,028,440 B |
| Post-GC heap after stress | 715,820 B | 1,045,688 B |
| Script time added during idle | 0.105 ms | 0.124 ms |
| Renderer main-thread task time added during idle | 16.498 ms | 11.464 ms |
| Stress fixture wall time | 203.5 ms | 190.8 ms |
| DOM nodes after stress | 240 | 242 |
| JavaScript event listeners after stress | 0 | 8 |

The idle heap difference was about 325 KiB and the post-stress difference was about 322 KiB. The wall and task timings are noisy single samples. Renderer working set, extension process memory, OS CPU, observer and timer counts under CDP, extended playback retention and live infinite-scroll overhead remain unmeasured.

Source review found one manifest permission (`storage`), zero runtime dependencies, no background worker, no network APIs, no MutationObservers, no intervals, and no animation-frame loops in the extension. Shorts filtering uses a single removable style element. Player retries use one cancellable timeout with bounded delays. Description expansion can schedule one delayed check.

## Compatibility limits

- YouTube can change its markup or return different UI by account, region and experiment. CSS removes recognized structures and links. Unknown renderers can retain surrounding space or evade detection. Shorts are identified by markup and routes, with no duration or aspect-ratio heuristic.
- Direct navigation can only be replaced after the browser loads a matching YouTube document and local settings arrive. Server redirects can show a consent page first. A fast connection or cached page may allow brief rendering before a redirect.
- Quality, original audio, captions and stable volume depend on undocumented player APIs. The quality ceiling uses the quality tokens YouTube exposes. Enhanced bitrate is preferred when YouTube exposes a recognized variant. HDR and frame rate remain under YouTube's control. The popup never reports success based on a setter call.
- Ambient mode and thumbnail preview controls target known renderers. Preview playback is paused where the video is reachable, and YouTube may still fetch preview data. Theater and full-window modes depend on the desktop player. Some changes made through native player controls may remain in YouTube's own settings.
- Share cleanup applies to supported copy buttons, excluding native address-bar copying and share surfaces whose implementation TubeLean cannot identify. Browser clipboard policy can cause a fallback to native copying.
- TubeLean leaves resume position to YouTube's native playback history.
