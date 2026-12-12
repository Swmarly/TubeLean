(() => {
  const attribute = 'data-tubelean-hide-shorts';
  const channel = /^(?:\/@[^/]+|\/(?:channel|user|c)\/[^/]+)(?:\/|$)/;
  const shorts = /^(?:\/@[^/]+|\/(?:channel|user|c)\/[^/]+)\/shorts\/?(?:[?#]|$)/;
  let events;
  let style;
  let timer;

  function refresh(retry = true) {
    clearTimeout(timer);
    const browse = document.querySelector('ytd-browse[page-subtype="channels"]:not([hidden]), ytm-browse');
    const data = browse?.data ?? (channel.test(location.pathname) ? window.ytInitialData : undefined);
    const contents = data?.contents;
    const tabs = contents?.twoColumnBrowseResultsRenderer?.tabs ??
      contents?.singleColumnBrowseResultsRenderer?.tabs;
    const match = Array.isArray(tabs) && tabs.find(({ tabRenderer: tab }) =>
      typeof tab?.title === 'string' &&
      shorts.test(tab.endpoint?.commandMetadata?.webCommandMetadata?.url ?? ''));
    if (!match) {
      style?.remove();
      style = undefined;
      if (retry && channel.test(location.pathname)) timer = setTimeout(() => refresh(false), 600);
      return;
    }
    const title = CSS.escape(match.tabRenderer.title);
    const css = `ytd-browse[page-subtype="channels"] yt-tab-shape[tab-title=${title}],` +
      `ytm-browse yt-tab-shape[tab-title=${title}]{display:none!important}`;
    if (!style) {
      style = document.createElement('style');
      document.documentElement.append(style);
    }
    if (style.textContent !== css) style.textContent = css;
  }

  function configure() {
    if (document.documentElement?.hasAttribute(attribute)) {
      if (events) return;
      events = new AbortController();
      for (const event of ['DOMContentLoaded','yt-navigate-finish','yt-page-data-updated','ytm-navigate-finish','pageshow']) {
        window.addEventListener(event, () => refresh(), { capture:true, signal:events.signal });
      }
      refresh();
    } else {
      events?.abort();
      events = undefined;
      clearTimeout(timer);
      style?.remove();
      style = undefined;
    }
  }
  window.addEventListener('tubelean:shorts', configure);
  configure();
})();
