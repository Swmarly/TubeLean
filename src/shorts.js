const TubeShorts = (() => {
  const videoPath = /^\/shorts\/([\w-]{11})\/?$/;
  const channelPath = /^(\/(?:@[^/]+|(?:channel|c|user)\/[^/]+))\/shorts\/?$/;
  function redirect(input) {
    const url = new URL(input);
    if (!['www.youtube.com', 'm.youtube.com', 'youtube.com'].includes(url.hostname) ||
        url.protocol !== 'https:') return null;
    const video = videoPath.exec(url.pathname);
    const channel = channelPath.exec(url.pathname);
    if (video) {
      if (url.hostname === 'youtube.com') url.hostname = 'www.youtube.com';
      const params = new URLSearchParams({ v: video[1] });
      for (const [key, value] of url.searchParams) {
        if (!['is', 'si', 'v'].includes(key)) params.append(key, value);
      }
      url.pathname = '/watch';
      url.search = params.toString();
    } else if (channel) {
      url.pathname = channel[1] + '/videos';
    } else {
      return null;
    }
    return url.href;
  }

  const links = [
    '[href="/shorts"]', '[href="/shorts/"]', '[href^="/shorts?"]',
    '[href^="/shorts/"]',
    ...['www.youtube.com', 'youtube.com', 'm.youtube.com'].flatMap(host =>
      [`[href="https://${host}/shorts"]`, `[href^="https://${host}/shorts/"]`,
       `[href^="//${host}/shorts/"]`])
  ];
  const channelLinks = ['', ...['www.youtube.com', 'm.youtube.com', 'youtube.com'].map(host => 'https://' + host)]
    .flatMap(origin => ['/@', '/channel/', '/c/', '/user/'].flatMap(prefix =>
      ['/shorts', '/shorts/'].map(suffix => `[href^="${origin + prefix}"][href$="${suffix}"]`)));
  const link = `a:is(${links.join(',')})`;
  const navigationLink = `a:is(${[...links, ...channelLinks].join(',')})`;
  // Modern search shelves can contain both formats, so inspect the shelf before removing its shell.
  const shortsGrid = `grid-shelf-view-model:has(${link}):not(:has(yt-lockup-view-model,ytm-lockup-view-model,a:is([href*="/watch?"],[href*="/live/"],[href*="youtu.be/"])))`;
  const gridItem = `.ytGridShelfViewModelGridShelfItem:has(${link}):not(:has(a:is([href*="/watch?"],[href*="/live/"],[href*="youtu.be/"])))`;
  const searchFilter = ['EgIQCQ%253D%253D', 'EgIQCQ%3D%3D', 'EgIQCQ==', 'EgIQCQ'].flatMap(token =>
    [`[href^="/results?"][href$="&sp=${token}"]`, `[href^="/results?sp=${token}&"]`,
     `[href^="/results?"][href*="&sp=${token}&"]`, `[href="/results?sp=${token}"]`]).join(',');
  const dedicatedShelves = [
    'ytd-reel-shelf-renderer', 'ytm-reel-shelf-renderer',
    'ytd-shorts-shelf-renderer', 'ytm-shorts-shelf-renderer'
  ].join(',');
  const shortsCards = [
    'ytm-shorts-lockup-view-model', 'ytm-shorts-lockup-view-model-v2',
    'yt-shorts-lockup-view-model', 'yt-shorts-lockup-view-model-v2'
  ].join(',');
  const shelves = [
    dedicatedShelves, shortsCards,
    'ytd-rich-shelf-renderer[is-shorts]', 'ytd-rich-shelf-renderer[is-shorts-shelf]',
    'ytd-rich-section-renderer:has(> #content > ytd-rich-shelf-renderer:is([is-shorts],[is-shorts-shelf]))',
    'ytd-rich-section-renderer:has(> #content > :is(ytd-reel-shelf-renderer,ytd-shorts-shelf-renderer))',
    'ytd-reel-item-renderer', 'ytm-reel-item-renderer'
  ];
  const items = [
    'ytd-video-renderer', 'ytd-grid-video-renderer', 'ytd-compact-video-renderer',
    'ytd-rich-item-renderer', 'ytd-playlist-video-renderer', 'ytd-playlist-panel-video-renderer',
    'ytd-notification-renderer', 'ytm-notification-renderer', 'ytm-video-with-context-renderer',
    'ytm-compact-video-renderer', 'ytm-playlist-video-renderer', 'ytm-rich-item-renderer',
    'yt-lockup-view-model', 'ytm-lockup-view-model', 'ytm-video-card-renderer',
    'ytm-playlist-panel-video-renderer', 'ytm-history-item-renderer',
    'ytd-backstage-post-renderer', 'ytm-backstage-post-renderer'
  ];
  // Inspect video links on individual cards, excluding links embedded in mixed shelves.
  const videoLink = `${link}:is(#thumbnail,#video-title,#video-title-link,.yt-lockup-view-model__content-image,.yt-lockup-view-model__title,.yt-lockup-metadata-view-model__title,.media-item-thumbnail-container,.compact-media-item-image,.video-thumbnail-container,.playlist-panel-video-thumbnail-container)`;
  const nav = ['ytd-guide-entry-renderer', 'ytd-mini-guide-entry-renderer', 'ytm-pivot-bar-item-renderer',
    'yt-tab-shape', 'tp-yt-paper-tab', 'ytm-pivot-bar-renderer ytm-pivot-bar-item-renderer'];
  const selectors = [
    ...shelves,
    shortsGrid,
    gridItem,
    `ytd-item-section-renderer:has(> #contents > :is(${dedicatedShelves})):not(:has(> #contents > :not([hidden],:is(${dedicatedShelves}))))`,
    `ytd-search-filter-renderer:has(a:is(${searchFilter}))`,
    'ytm-pivot-bar-item-renderer[pivot-identifier="FEshorts"]',
    'ytm-pivot-bar-item-renderer:has(> .pivot-shorts)',
    'ytd-browse[page-subtype="channels"] yt-tab-group-shape yt-tab-shape[tab-title="Shorts"]',
    ...items.map(item => `${item}:has(${videoLink})`),
    ...['ytd-notification-renderer','ytm-notification-renderer'].map(item => `${item}:has(${link})`),
    ...nav.map(item => `${item}:has(${navigationLink})`),
    `ytm-item-section-renderer:has(> :is(.item-section-renderer-contents,lazy-list) > :is(${dedicatedShelves}):only-child)`,
    `:is(ytd-rich-item-renderer,ytm-rich-item-renderer):has(:is(${shortsCards}))`,
    `.html5-video-player ${link}:is(.ytp-ce-element,.ytp-videowall-still,.ytp-suggestion-link)`,
    `.html5-video-player .ytp-ce-element:has(${link})`,
    `.html5-video-player .ytp-autonav-endscreen:has(${link}.ytp-autonav-endscreen-upnext-button)`,
    `.html5-video-player .ytp-suggestion-set:has(${link}):not(:has(a.ytp-suggestion-link:not(${link})))`,
    navigationLink
  ];
  return { redirect, css: selectors.join(',\n') + '{display:none!important}' };
})();
if (typeof module !== 'undefined') module.exports = TubeShorts;
