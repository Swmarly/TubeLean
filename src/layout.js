const TubeLayout = (() => {
  const feed = 'ytd-browse:is([page-subtype="home"],[page-subtype="subscriptions"])';
  const channel = 'ytd-browse[page-subtype="channels"]';
  const grid = 'ytd-rich-grid-renderer:not([is-shorts-grid])';
  const slot = 'ytd-rich-item-renderer:not([is-slim-media])';
  const videoSlot = `${slot}:not([is-post]):not(:has(ytd-post-renderer,ytd-backstage-post-renderer))`;
  const breakpoints = [[380,1,1],[640,2,2],[900,3,2],[1200,4,3]];

  function columns(scope, settings, videos, posts) {
    if (!videos && !posts) return '';
    const root = scope + ' ' + grid + ':not([data-tubelean-native-rows])';
    const container = root + ' > #contents';
    const targets = videos ? [videoSlot] : [];
    if (posts) targets.push(`${slot}:is([is-post],:has(ytd-post-renderer,ytd-backstage-post-renderer))`);
    const settingsCSS = [];
    if (videos) settingsCSS.push(`--tubelean-videos:${videos}`);
    if (posts) settingsCSS.push(`--tubelean-posts:${posts}`);
    const vars = (videoCount, postCount) => [
      videos && `--ytd-rich-grid-items-per-row:${videoCount}!important`,
      posts && `--ytd-rich-grid-posts-per-row:${postCount}!important`
    ].filter(Boolean).join(';');
    const normal = vars('var(--tubelean-videos)','var(--tubelean-posts)');
    const direct = targets.map(target => `${container} > ${target},${container} > ytd-rich-grid-row > #contents > ${target}`);
    const size = count => `
      --tubelean-card-width:calc(100% / ${count} - var(--ytd-rich-grid-item-margin,16px) - .02px);
      width:var(--tubelean-card-width)!important;max-width:none!important;min-width:0!important;
      flex:0 0 var(--tubelean-card-width)!important;
      margin-inline:calc(var(--ytd-rich-grid-item-margin,16px) / 2)!important`;
    return `
      ${root}{${settingsCSS.join(';')};${normal};${settings.adaptiveRows ? 'container: tubelean-grid / inline-size' : ''}}
      ${container}{${normal}}
      ${videos ? `${container} > ytd-rich-grid-row,${container} > ytd-rich-grid-row > #contents{display:contents}` : ''}
      ${videos ? direct[0] + '{' + size('var(--ytd-rich-grid-items-per-row)') + '}' : ''}
      ${posts ? direct.at(-1) + '{' + size('var(--ytd-rich-grid-posts-per-row)') + '}' : ''}
      ${settings.adaptiveRows ? breakpoints.toReversed().map(([width, v, p]) =>
        `@container tubelean-grid (max-width:${width}px){
          ${container}{${vars(`min(var(--tubelean-videos),${v})`,`min(var(--tubelean-posts),${p})`)}}
        }`).join('') : ''}`;
  }

  function shelves(scope, count) {
    if (!count) return '';
    const shelf = `${scope} :is(ytd-reel-shelf-renderer,ytd-rich-shelf-renderer[is-shorts],ytd-rich-shelf-renderer[is-shorts-shelf])`;
    const card = 'ytd-rich-item-renderer[is-slim-media],ytm-shorts-lockup-view-model-v2,yt-shorts-lockup-view-model-v2';
    return `
      ${shelf}{--ytd-rich-grid-slim-items-per-row:${count}!important}
      ${shelf} :is(#contents,yt-horizontal-list-renderer #items)>:is(${card},div:has(>:is(${card}))){
        min-width:0!important;width:calc(100% / ${count} - var(--ytd-rich-grid-item-margin,12px))!important;
        flex:0 0 calc(100% / ${count} - var(--ytd-rich-grid-item-margin,12px))!important
      }
      ${scope} ytd-rich-grid-renderer[is-shorts-grid]{--ytd-rich-grid-slim-items-per-row:${count}!important}
      ${scope} ytd-rich-grid-renderer[is-shorts-grid] > #contents > ytd-rich-item-renderer{
        width:calc(100% / ${count} - var(--ytd-rich-grid-item-margin,12px))!important
      }`;
  }

  function css(settings) {
    return columns(feed,settings,settings.homeVideos || (settings.adaptiveRows ? 5 : 0),
      settings.homePosts || (settings.adaptiveRows ? 3 : 0)) +
      columns(channel,settings,settings.channelVideos || (settings.adaptiveRows ? 5 : 0),0) +
      (settings.hideShorts ? '' : shelves(feed,settings.homeShorts) + shelves(channel,settings.channelShorts)) +
      (settings.wideChannels ? `
        ${channel} ytd-two-column-browse-results-renderer:has(${grid}){
          width:100%!important;max-width:none!important
        }
        ${channel} ytd-two-column-browse-results-renderer:has(${grid}) > #primary{width:100%;max-width:none}
      ` : '') +
      (settings.hideAvatars ? `
        ytd-rich-grid-media :is(#avatar-container,a#avatar-link),
        ytd-rich-grid-renderer :is(.ytLockupMetadataViewModelAvatar,.yt-lockup-metadata-view-model__avatar,.yt-lockup-metadata-view-model-wiz__avatar),
        ytd-ghost-grid-renderer .channel-avatar,#home-page-skeleton .channel-avatar{display:none!important}
      ` : '') +
      (settings.fullTitles ? `
        :is(ytd-rich-grid-media,ytd-grid-video-renderer,ytd-video-renderer,ytd-compact-video-renderer) #video-title,
        :is(.ytLockupMetadataViewModelTitle,.yt-lockup-metadata-view-model__title,.yt-lockup-metadata-view-model-wiz__title),
        :is(.ytLockupMetadataViewModelTitle,.yt-lockup-metadata-view-model__title,.yt-lockup-metadata-view-model-wiz__title) > span{
          -webkit-line-clamp:unset!important;line-clamp:none!important;max-height:none!important;white-space:normal!important
        }
      ` : '');
  }
  return { css };
})();
