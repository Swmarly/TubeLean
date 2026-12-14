const TubeInterface = (() => {
  const rules = {
    annotations: '.html5-video-player .annotation,.html5-video-player .ytp-iv-video-content :is(.video-annotations,#video-annotations)',
    cards: '.html5-video-player .ytp-cards-button,.html5-video-player .ytp-cards',
    teasers: '.html5-video-player .ytp-cards-teaser',
    ends: '.html5-video-player .ytp-ce-element',
    postPlayback: '.html5-video-player .ytp-endscreen-content,.html5-video-player .ytp-autonav-endscreen',
    watermark: '.html5-video-player .branding-img-container',
    shopping: '.html5-video-player .ytp-paid-content-overlay + .ytp-merch-shelf,.html5-video-player .ytp-merch-shelf,.html5-video-player .ytp-shopping-overlay,ytd-shopping-product-bar-renderer',
    playerPromos: '.html5-video-player .ytp-suggested-action,.html5-video-player .ytp-feature-education-container',
    merchandise: 'ytd-merch-shelf-renderer,ytm-merch-shelf-renderer,ytd-product-list-renderer,ytd-shopping-carousel-renderer',
    banners: 'ytd-statement-banner-renderer,ytd-banner-promo-renderer,ytd-brand-video-shelf-renderer,ytm-banner-promo-renderer',
    premium: 'ytd-guide-entry-renderer:has(a[href^="/premium"]),ytd-mini-guide-entry-renderer:has(a[href^="/premium"]),ytd-premium-upsell-renderer,ytm-premium-upsell-renderer',
    community: 'ytd-rich-item-renderer:has(ytd-post-renderer),ytd-rich-item-renderer:has(ytd-backstage-post-renderer),ytd-post-shelf-renderer,ytm-post-shelf-renderer',
    sponsored: 'ytd-in-feed-ad-layout-renderer,ytd-rich-item-renderer:has(ytd-in-feed-ad-layout-renderer),ytd-promoted-sparkles-web-renderer,ytd-promoted-sparkles-text-search-renderer',
    comments: 'ytd-watch-flexy #comments,ytm-comments-entry-point-header-renderer,ytm-comment-section-renderer',
    related: 'ytd-watch-flexy #related,ytm-watch .related-items-container,ytm-single-column-watch-next-results-renderer ytm-item-section-renderer[section-identifier="related-items"]',
    noAmbient: 'ytd-watch-flexy #cinematics,ytm-watch #cinematics',
    noPreviews: 'ytd-video-preview,ytd-moving-thumbnail-renderer,ytm-moving-thumbnail-renderer'
  };

  function cleanURL(value) {
    let url;
    try { url = new URL(value); } catch { return value; }
    if (url.protocol !== 'https:' || !['youtu.be', 'www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname)) return value;
    const tracking = ['si', 'feature', 'pp', 'embeds_referring_euri', 'source_ve_path', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
    if (!tracking.some(key => url.searchParams.has(key))) return value;
    for (const key of tracking) url.searchParams.delete(key);
    return url.href;
  }

  function css(settings) {
    const selectors = Object.keys(rules).filter(key => settings[key]).map(key => rules[key]);
    return (settings.hideShorts ? TubeShorts.css : '') +
      TubeLayout.css(settings) +
      (selectors.length ? selectors.join(',\n') + '{display:none!important}' : '') +
      (settings.fullWindow ? `
        html:has(ytd-watch-flexy #movie_player:not(.ytp-fullscreen)) {overflow:hidden!important}
        ytd-watch-flexy #movie_player:not(.ytp-fullscreen) {
          position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;
          z-index:2147483646!important;background:#000
        }
        ytd-watch-flexy #movie_player:not(.ytp-fullscreen) video.html5-main-video {
          width:100%!important;height:100%!important;inset:0!important;object-fit:contain
        }` : '');
  }
  return { css, cleanURL };
})();
if (typeof module !== 'undefined') module.exports = TubeInterface;
