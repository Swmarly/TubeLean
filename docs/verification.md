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

The 1.0.1 regression test opens the reported `youtube.com/shorts/INyYVuFN1bg?is=…` URL and observes a single document response at `www.youtube.com/watch?v=INyYVuFN1bg`. A mobile fixture verifies preservation of the timestamp, playlist and fragment. The same suite verifies that turning off redirects or the master switch removes the browser-level rules.

### Shorts surface audit in 1.0.2

Live checks in a fresh logged-out preview covered the reported @Swmarly Videos page, the channel home and Shorts tab, desktop Search and its Filters menu, the mobile channel and Search layouts, the mobile bottom bar and desktop guides. Applying the updated filters hid the button-backed channel tab, the channel's Shorts shelf, desktop Search's Shorts filter and search grids, and the mobile Shorts button and shelves. Regular channel tabs, search filters and mobile navigation items remained visible. The endpoint-based tab selector also worked on the French channel layout. A Chromium fixture uses a translated Shorts label different from the English one and verifies that disabling TubeLean restores it.

The audit also opened logged-out Home, Subscriptions, History, Watch Later, Liked Videos, Explore and a watch page. The account-bound surfaces had no populated personal results or redirected, and the inspected watch page exposed no Shorts in its recommendations. Those observations do not validate populated variants. Notification menus, personal feed contents and playback-end variants still require signed-in or populated production testing. Fixtures cover known notification, playlist, related-video, mixed-grid and end-screen renderers.

### Layout and popup in 1.1.0

The unpacked extension changed Veritasium's live desktop Videos grid from three cards in the first row to two with the wide setting on. Card width changed from about 347 px to 632 px. On the live Shorts tab, changing the configured count from three to six reduced card width from about 337 px to 160 px. This check is reproducible with `node tests/browser.mjs --live-layout`.

Chromium fixtures verified a four-column feed, responsive reductions to three and one columns, restoration when TubeLean is disabled, channel shelf settings, avatar and title styling, row setting persistence and the existing settings import/export flow. The desktop selectors depend on YouTube's markup. Personalized production feeds and the mobile layout are outside the live grid check.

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

The performance table is from 1.0.0, before the browser-level redirect rules. The current version requests local storage and declarative redirects on the three supported YouTube hosts. A worker updates the redirect rules on install and when the effective redirect preference changes. Chromium handles direct navigations without consulting the worker. The extension has no runtime dependencies, network APIs, intervals or animation-frame loops. Shorts filtering uses one removable style element. Player retries use one cancellable timeout with bounded delays. Description expansion can schedule one delayed check.

### Native grid in 1.1.3

The native grid hook applies preferred counts during YouTube?s layout pass, including for post cards. The Chromium feed fixture checks that a renderer which initially produces six cards in two rows produces ten in two rows when configured for five columns. It also checks restoration on disable. A live desktop channel check confirmed the native hook changed the first row from three cards to two. The signed-in Home feed shown in the report was unavailable for live verification. YouTube still controls the recommendations supplied to a feed and can return fewer cards than a row can hold.


## Compatibility limits

- The 1.1.4 live player check verified that TubeLean turned YouTube's Annotations switch off and set playback to 1.5×, then restored both when disabled. Run `node tests/browser.mjs --live-player` to repeat this check in a fresh Chromium profile.
- Since 1.1.5, annotation handling calls the player module directly. The live test checks that the annotation canvas is removed and restored with zero Settings-button clicks. The Chromium fixture also covers opening a video with the preference already enabled.

- YouTube can change its markup or return different UI by account, region and experiment. CSS removes recognized structures and links. Unknown renderers can retain surrounding space or evade detection. Shorts are identified by markup and routes, with no duration or aspect-ratio heuristic.
- Direct Shorts video URLs are rewritten by Chromium before the Shorts document loads after the rules have been installed. YouTube can still show consent or sign-in for the final watch URL. The in-page fallback handles SPA navigation and channel Shorts tabs.
- Quality, original audio, captions and stable volume depend on undocumented player APIs. The quality ceiling uses the quality tokens YouTube exposes. Enhanced bitrate is preferred when YouTube exposes a recognized variant. HDR and frame rate remain under YouTube's control. The popup never reports success based on a setter call.
- Ambient mode and thumbnail preview controls target known renderers. Preview playback is paused where the video is reachable, and YouTube may still fetch preview data. Theater and full-window modes depend on the desktop player. Some changes made through native player controls may remain in YouTube's own settings.
- Share cleanup applies to supported copy buttons, excluding native address-bar copying and share surfaces whose implementation TubeLean cannot identify. Browser clipboard policy can cause a fallback to native copying.
- TubeLean leaves resume position to YouTube's native playback history.
