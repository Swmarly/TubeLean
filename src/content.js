(() => {
  const optionsAttribute = 'data-tubelean-player';
  const playerKeys = ['annotations','autoQuality','maxQuality','enforceQuality','speed','volume','rememberVolume',
    'noNext','noCaptions','originalAudio','noStable','theater','noAutoplay','noTrailers','wheel','wheelStep'];
  let settings;
  let style;
  let lifecycle;
  let volume;
  let version = 0;
  let shareFallback = false;
  let descriptionTimer;

  function expandDescription() {
    clearTimeout(descriptionTimer);
    if (location.pathname !== '/watch' && !location.pathname.startsWith('/live/')) return;
    const expand = () => {
      const button = document.querySelector('ytd-watch-metadata #description-inline-expander:not([expanded]) #expand, ytm-expandable-video-description-body-renderer button[aria-expanded="false"]');
      button?.click();
      return Boolean(button);
    };
    if (!expand()) descriptionTimer = setTimeout(expand, 800);
  }

  function redirect(input = location.href) {
    return settings?.enabled && settings.redirectShorts ? TubeShorts.redirect(input) : null;
  }
  function onNavigation() {
    const target = redirect();
    if (target) location.replace(target);
  }
  function onLink(event) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.download || (link.target && link.target !== '_self')) return;
    const target = redirect(link.href);
    if (!target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (target !== location.href) location.assign(target);
  }
  function onShare(event) {
    if (shareFallback || !navigator.clipboard || event.defaultPrevented || event.button !== 0) return;
    const button = event.target.closest?.('#copy-button');
    const panel = button?.closest('yt-copy-link-renderer');
    const value = panel?.querySelector('input')?.value;
    if (!value) return;
    const cleaned = TubeInterface.cleanURL(value);
    if (cleaned === value) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const input = panel.querySelector('input');
    const oldValue = input.value;
    input.value = cleaned;
    navigator.clipboard.writeText(cleaned).catch(() => {
      input.value = oldValue;
      shareFallback = true;
      (button.querySelector('button') ?? button).click();
      shareFallback = false;
    });
  }
  function onVolume(event) {
    if (!Number.isInteger(event.detail) || event.detail < 0 || event.detail > 100 || event.detail === volume) return;
    volume = event.detail;
    void chrome.storage.local.set({ lastVolume: volume }).catch(() => {});
  }
  function update() {
    const root = document.documentElement;
    if (!root) {
      document.addEventListener('readystatechange', update, { once: true });
      return;
    }
    lifecycle?.abort();
    clearTimeout(descriptionTimer);
    lifecycle = new AbortController();
    const signal = lifecycle.signal;
    const active = settings.enabled;
    const css = active ? TubeInterface.css(settings) : '';
    if (css) {
      if (!style) {
        style = document.createElement('style');
        root.append(style);
      }
      if (style.textContent !== css) style.textContent = css;
    } else {
      style?.remove();
      style = undefined;
    }
    root.toggleAttribute('data-tubelean-hide-shorts', active && settings.hideShorts);
    window.dispatchEvent(new Event('tubelean:shorts'));
    const gridKeys = ['homeVideos','homePosts','homeShorts','channelVideos','channelShorts','adaptiveRows','hideShorts'];
    if (active && (settings.adaptiveRows || gridKeys.slice(0,5).some(key => settings[key]))) {
      root.setAttribute('data-tubelean-grid',JSON.stringify(Object.fromEntries(gridKeys.map(key => [key,settings[key]]))));
    } else root.removeAttribute('data-tubelean-grid');
    window.dispatchEvent(new Event('tubelean:grid'));

    if (active && settings.redirectShorts) {
      if (redirect()) {
        onNavigation();
        return;
      }
      for (const type of ['yt-navigate-finish', 'yt-page-data-updated', 'ytm-navigate-finish', 'popstate', 'pageshow']) {
        window.addEventListener(type, onNavigation, { capture: true, signal });
      }
      // Chromium Navigation API also sees SPA history writes regardless of YouTube's custom events.
      window.navigation?.addEventListener('currententrychange', onNavigation, { signal });
      window.addEventListener('click', onLink, { capture: true, signal });
    }
    if (active && settings.cleanShare) window.addEventListener('click', onShare, { capture: true, signal });
    if (active && settings.expand) {
      for (const type of ['DOMContentLoaded','yt-navigate-finish','ytm-navigate-finish']) {
        window.addEventListener(type, expandDescription, { capture: true, signal });
      }
      expandDescription();
    }
    if (active && settings.noPreviews) {
      window.addEventListener('play', event => {
        if (event.target.matches?.('video') && event.target.closest('ytd-video-preview,ytd-moving-thumbnail-renderer,ytm-moving-thumbnail-renderer')) {
          event.target.pause();
        }
      }, { capture: true, signal });
    }
    if (active && settings.rememberVolume) window.addEventListener('tubelean:volume', onVolume, { signal });
    const hasPlayerOptions = playerKeys.some(key => !['maxQuality','volume','wheelStep'].includes(key) && settings[key]) ||
      settings.volume !== -1;
    if (active && hasPlayerOptions) {
      const config = Object.fromEntries(playerKeys.map(key => [key, settings[key]]));
      if (settings.rememberVolume) config.savedVolume = volume;
      root.setAttribute(optionsAttribute, JSON.stringify(config));
    } else root.removeAttribute(optionsAttribute);
    window.dispatchEvent(new Event('tubelean:configure'));
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.lastVolume) volume = changes.lastVolume.newValue;
    if (!changes.settings) return;
    version++;
    settings = TubeSettings.read(changes.settings.newValue);
    update();
  });
  chrome.storage.local.get(['settings', 'lastVolume']).then(result => {
    if (version) return;
    settings = TubeSettings.read(result.settings);
    volume = result.lastVolume;
    update();
  }).catch(() => {});
})();
