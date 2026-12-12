(() => {
  // Row Fixer configures the renderer before its own layout pass. This hook
  // keeps YouTube responsible for grouping cards, shelves and continuations.
  const tag = 'ytd-rich-grid-renderer';
  const marker = 'data-tubelean-native-rows';
  const caps = [[380,1,1,2],[640,2,2,3],[900,3,2,4],[1200,4,3,5]];
  const controller = element => element.polymerController || element.inst || element;
  let config;
  let raw;
  let uninstall;
  let waiting = false;
  const activePasses = new WeakMap();

  function counts(instance) {
    const element = instance.hostElement || instance;
    const surface = element.closest?.('ytd-browse')?.getAttribute('page-subtype');
    if (surface && !['home','subscriptions','channels'].includes(surface)) return null;
    const channel = surface === 'channels' || instance.isChannelPage;
    if (!surface && !channel && !['/','/feed/subscriptions'].includes(location.pathname)) return null;
    const narrow = config.adaptiveRows && caps.find(([width]) => element.clientWidth > 0 && element.clientWidth <= width);
    const videos = (channel ? config.channelVideos : config.homeVideos) || (config.adaptiveRows ? 5 : 0);
    const posts = channel ? 0 : config.homePosts || (config.adaptiveRows ? 3 : 0);
    const shorts = config.hideShorts ? 0 : channel ? config.channelShorts : config.homeShorts;
    return {
      elementsPerRow: narrow ? Math.min(videos,narrow[1]) : videos,
      postsPerRow: narrow ? Math.min(posts,narrow[2]) : posts,
      slimItemsPerRow: narrow ? Math.min(shorts,narrow[3]) : shorts
    };
  }
  function refresh() {
    for (const element of document.querySelectorAll(tag)) {
      element.removeAttribute(marker);
      const instance = controller(element);
      try { instance.refreshGridLayout?.(); } catch { /* An uninitialized renderer can retry on its own. */ }
    }
  }
  function install() {
    const prototype = Object.getPrototypeOf(controller(document.createElement(tag)));
    const replacements = new Map();
    function wrap(key, wrapper) {
      const original = prototype[key];
      if (typeof original !== 'function') return;
      const descriptor = Object.getOwnPropertyDescriptor(prototype,key);
      const replacement = wrapper(original);
      Object.defineProperty(prototype,key,{ configurable:true,writable:true,value:replacement });
      replacements.set(key,{descriptor,replacement});
    }
    function restore() {
      for (const [key,{descriptor,replacement}] of replacements) {
        if (prototype[key] !== replacement) continue;
        if (descriptor) Object.defineProperty(prototype,key,descriptor);
        else delete prototype[key];
      }
    }
    try {
      wrap('refreshGridLayout', original => function (...args) {
        if (!config || activePasses.has(this)) return original.apply(this,args);
        const sizes = counts(this);
        const values = Object.entries(sizes || {}).filter(([,value]) => value > 0);
        if (!values.length) return original.apply(this,args);
        const saved = new Map();
        activePasses.set(this,sizes);
        let succeeded = false;
        try {
          for (const [key,value] of values) {
            const descriptor = Object.getOwnPropertyDescriptor(this,key);
            if (descriptor && !descriptor.configurable) continue;
            Object.defineProperty(this,key,{configurable:true,get:() => value,set() {}});
            saved.set(key,descriptor);
          }
          const result = original.apply(this,args);
          succeeded = true;
          return result;
        } finally {
          for (const [key,descriptor] of saved) {
            if (descriptor) Object.defineProperty(this,key,descriptor);
            else delete this[key];
            if (succeeded) Reflect.set(this,key,sizes[key]);
          }
          activePasses.delete(this);
          if (succeeded && saved.size) (this.hostElement || this).setAttribute?.(marker,'');
        }
      });
      if (!replacements.size) return;
      wrap('calcElementsPerRow', original => function (tileWidth,...args) {
        const sizes = activePasses.get(this) || (config && counts(this));
        const chosen = tileWidth === 194 ? sizes?.slimItemsPerRow : tileWidth === 310 ? sizes?.elementsPerRow : 0;
        return chosen || original.call(this,tileWidth,...args);
      });
      wrap('calcMaxSlimElementsPerRow', original => function (...args) {
        const sizes = activePasses.get(this) || (config && counts(this));
        return sizes?.slimItemsPerRow || original.apply(this,args);
      });
      uninstall = restore;
    } catch {
      restore();
    }
  }
  function configure() {
    const value = document.documentElement?.getAttribute('data-tubelean-grid');
    if (value === raw) return;
    raw = value;
    try { config = value ? JSON.parse(value) : null; } catch { config = null; }
    if (!config) {
      if (uninstall) {
        uninstall();
        uninstall = undefined;
        refresh();
      }
      return;
    }
    if (customElements.get(tag)) {
      if (!uninstall) install();
      if (uninstall) refresh();
    } else if (!waiting) {
      waiting = true;
      customElements.whenDefined(tag).then(() => {
        waiting = false;
        if (!config) return;
        if (!uninstall) install();
        if (uninstall) refresh();
      });
    }
  }
  window.addEventListener('tubelean:grid',configure);
  configure();
})();
