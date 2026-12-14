import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const chrome = process.env.TUBELEAN_CHROMIUM;
assert(chrome, 'Set TUBELEAN_CHROMIUM to a Chromium or Chrome for Testing executable.');
const live = process.argv.includes('--live');
const livePlayer = process.argv.includes('--live-player');
const liveLayout = process.argv.includes('--live-layout');
const origin = 'https://www.youtube.com';
const rowCards = Array.from({length:8},(_,i)=>`<ytd-rich-item-renderer class="layout-card"><ytd-rich-grid-media><a id="avatar-link">Avatar</a><a id="video-title">Video ${i}</a></ytd-rich-grid-media></ytd-rich-item-renderer>`).join('');
const fixture = `<!doctype html><meta charset="utf-8"><title>TubeLean fixtures</title>
  <style>.fixture-grid{display:block;width:700px;max-width:100%}.fixture-grid>#contents{display:flex;flex-wrap:wrap}
    .layout-card{display:block;width:50%;height:30px} .layout-row-wrap{display:block}
    .fixture-grid>#contents>ytd-rich-section-renderer{flex:0 0 100%}</style>
  <ytd-rich-section-renderer id="shell"><div id="content"><ytd-rich-shelf-renderer is-shorts>
    <h2>Vidéos courtes</h2><a href="/shorts/abcdefghijk">Short</a>
  </ytd-rich-shelf-renderer></div></ytd-rich-section-renderer>
  <div id="mixed">
    <ytd-video-renderer id="short"><a id="thumbnail" href="/shorts/abcdefghijk">Short</a></ytd-video-renderer>
    <ytd-video-renderer id="regular"><a id="thumbnail" href="/watch?v=abcdefghijk">Vertical · 0:15</a></ytd-video-renderer>
  </div>
  <ytd-compact-video-renderer id="related-short"><a id="video-title" href="/shorts/abcdefghijk">Short</a></ytd-compact-video-renderer>
  <ytd-playlist-video-renderer id="playlist-short"><a id="video-title" href="/shorts/abcdefghijk">Short</a></ytd-playlist-video-renderer>
  <ytd-notification-renderer id="notice"><a href="/shorts/abcdefghijk">通知</a></ytd-notification-renderer>
  <ytd-guide-entry-renderer id="guide"><a href="/shorts">Shorts</a></ytd-guide-entry-renderer>
  <ytd-mini-guide-entry-renderer id="mini"><a href="/shorts">Shorts</a></ytd-mini-guide-entry-renderer>
  <yt-tab-shape id="tab"><a href="/@creator/shorts">Shorts</a></yt-tab-shape>
  <ytd-browse page-subtype="channels"><yt-tab-group-shape>
    <yt-tab-shape role="tab" tabindex="0" id="native-tab" tab-title="Shorts">Shorts</yt-tab-shape>
    <yt-tab-shape role="tab" tabindex="0" id="localized-tab" tab-title="Vidéos courtes">Vidéos courtes</yt-tab-shape>
    <yt-tab-shape role="tab" tabindex="0" id="videos-tab" tab-title="Vidéos">Vidéos</yt-tab-shape>
  </yt-tab-group-shape></ytd-browse>
  <ytd-browse page-subtype="channels"><ytd-two-column-browse-results-renderer id="fixture-wide">
    <div id="primary"><ytd-rich-grid-renderer></ytd-rich-grid-renderer>
    <ytd-reel-shelf-renderer id="fixture-shelf"><div id="contents"><ytm-shorts-lockup-view-model-v2>Short</ytm-shorts-lockup-view-model-v2></div></ytd-reel-shelf-renderer>
    </div></ytd-two-column-browse-results-renderer></ytd-browse>
  <ytd-browse page-subtype="home"><ytd-rich-grid-renderer id="fixture-grid" class="fixture-grid"><div id="contents">
  ${rowCards}
  <ytd-rich-item-renderer id="fixture-post" is-post class="layout-card"></ytd-rich-item-renderer>
  </div></ytd-rich-grid-renderer></ytd-browse>
  <ytd-search-filter-renderer id="search-shorts"><a href="/results?search_query=test&sp=EgIQCQ%253D%253D">Shorts</a></ytd-search-filter-renderer>
  <ytd-search-filter-renderer id="search-duration"><a href="/results?search_query=test&sp=EgIYBA%253D%253D">Under 3 minutes</a></ytd-search-filter-renderer>
  <ytm-reel-shelf-renderer id="mobile">Shorts</ytm-reel-shelf-renderer>
  <ytm-pivot-bar-item-renderer id="mobile-pivot"><div class="pivot-shorts" role="tab">Shorts</div></ytm-pivot-bar-item-renderer>
  <ytm-pivot-bar-item-renderer id="mobile-home"><div class="pivot-w2w" role="tab">Home</div></ytm-pivot-bar-item-renderer>
  <ytm-video-with-context-renderer id="mobile-card"><a class="media-item-thumbnail-container" href="/shorts/abcdefghijk">Short</a></ytm-video-with-context-renderer>
  <grid-shelf-view-model id="grid"><h2>Shorts grid</h2><div><a href="/shorts/abcdefghijk">Short</a></div></grid-shelf-view-model>
  <grid-shelf-view-model id="mixed-grid"><h2>Mixed grid</h2><div class="ytGridShelfViewModelGridShelfItem" id="grid-short"><a href="/shorts/abcdefghijk">Short</a></div><div class="ytGridShelfViewModelGridShelfItem" id="grid-regular"><a href="/watch?v=abcdefghijk">Regular</a></div></grid-shelf-view-model>
  <ytd-watch-flexy><div id="comments">Comments</div><div id="movie_player" class="html5-video-player">
  <video class="html5-main-video"></video>
  <button class="ytp-settings-button" aria-expanded="false">Settings</button>
  <span class="annotation" id="legacy-annotation">Legacy annotation</span>
  <a id="end" class="ytp-ce-element" href="/shorts/abcdefghijk">End</a>
  <a id="post" class="ytp-videowall-still" href="/shorts/abcdefghijk">Post playback</a>
  <div id="shorts-upnext" class="ytp-autonav-endscreen"><a class="ytp-autonav-endscreen-upnext-button" href="/shorts/abcdefghijk">Next Short</a></div>
  <div id="watch-upnext" class="ytp-autonav-endscreen"><a class="ytp-autonav-endscreen-upnext-button" href="/watch?v=abcdefghijk">Next video</a></div>
  </div></ytd-watch-flexy>
  <script>
  document.querySelector('ytd-browse').data = {contents:{twoColumnBrowseResultsRenderer:{tabs:[
    {tabRenderer:{title:'Vidéos',endpoint:{commandMetadata:{webCommandMetadata:{url:'/@creator/videos'}}}}},
    {tabRenderer:{title:'Vidéos courtes',endpoint:{commandMetadata:{webCommandMetadata:{url:'/@creator/shorts'}}}}}
  ]}}};
  const p = document.querySelector('#movie_player');
  window.settingsClicks = 0;
  p.querySelector('.ytp-settings-button').addEventListener('click', () => window.settingsClicks++);
  p.loadModule = name => {
    if (name === 'annotations_module') p.insertAdjacentHTML('beforeend',
      '<div class="ytp-iv-video-content"><div id="video-annotations"></div></div>');
  };
  p.unloadModule = name => {
    if (name === 'annotations_module') p.querySelector('.ytp-iv-video-content').remove();
  };
  p.loadModule('annotations_module');
  window.quality = 'auto'; window.requests = []; window.levels = ['hd2160','hd1080','hd720'];
  const events = new Map();
  const listen = p.addEventListener.bind(p), remove = p.removeEventListener.bind(p);
  p.addEventListener = (name, callback, options) => {
    if (!name.startsWith('on')) return listen(name, callback, options);
    if (!events.has(name)) events.set(name, new Set());
    events.get(name).add(callback);
  };
  p.removeEventListener = (name, callback, options) => {
    if (!name.startsWith('on')) return remove(name, callback, options);
    events.get(name)?.delete(callback);
  };
  window.handlers = () => [...events.values()].reduce((n, listeners) => n + listeners.size, 0);
  window.changeQuality = value => {
    quality = value;
    for (const callback of events.get('onPlaybackQualityChange') ?? []) callback(value);
  };
  p.getAvailableQualityLevels = () => levels;
  p.getPlaybackQuality = () => quality;
  p.setPlaybackQuality = value => { requests.push(value); changeQuality(value); };
  </script>`;

async function until(fn, description) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const result = await fn();
    if (result) return result;
    await wait(100);
  }
  throw new Error('Timed out: ' + description);
}

async function browser(extension, run) {
  const profile = await mkdtemp(join(tmpdir(), 'tubelean-'));
  const args = ['--headless=new','--remote-debugging-port=0','--enable-unsafe-extension-debugging',
    '--no-first-run','--disable-background-networking','--disable-component-update','--mute-audio',
    '--user-data-dir=' + profile,'about:blank'];
  const proc = spawn(chrome,args,{stdio:'ignore',windowsHide:true});
  let socket;
  try {
    const portFile = await until(() => readFile(join(profile,'DevToolsActivePort'),'utf8').catch(() => ''), 'DevTools port');
    const [port, path] = portFile.trim().split(/\r?\n/);
    socket = new WebSocket(`ws://127.0.0.1:${port}${path}`);
    await new Promise((resolve,reject) => {
      socket.addEventListener('open',resolve,{once:true});
      socket.addEventListener('error',reject,{once:true});
    });
    let next = 0;
    const replies = new Map();
    const intercepts = new Set();
    const listeners = new Map();
    function command(method, params = {}, sessionId) {
      const id = ++next;
      return new Promise((resolve,reject) => {
        replies.set(id,{resolve,reject});
        socket.send(JSON.stringify({id,method,params,sessionId}));
      });
    }
    socket.addEventListener('message', ({data}) => {
      const message = JSON.parse(data);
      if (message.id) {
        const reply = replies.get(message.id);
        replies.delete(message.id);
        if (message.error) reply.reject(new Error(message.error.message));
        else reply.resolve(message.result);
      } else if (message.method === 'Fetch.requestPaused' && intercepts.has(message.sessionId)) {
        void command('Fetch.fulfillRequest',{requestId:message.params.requestId,responseCode:200,
          responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'}],
          body:Buffer.from(fixture).toString('base64')},message.sessionId);
      }
      listeners.get(message.sessionId)?.(message.method,message.params);
    });
    let id;
    if (extension) ({id} = await command('Extensions.loadUnpacked',{path:process.env.TUBELEAN_EXTENSION || root}));
    async function page(mock = false) {
      const {targetId} = await command('Target.createTarget',{url:'about:blank'});
      const {sessionId} = await command('Target.attachToTarget',{targetId,flatten:true});
      const send = (method,params) => command(method,params,sessionId);
      if (mock) {
        intercepts.add(sessionId);
        await send('Fetch.enable',{patterns:[{urlPattern:'https://*.youtube.com/*',resourceType:'Document'}]});
      }
      async function evaluate(expression) {
        const response = await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
        if (response.exceptionDetails) throw new Error(response.result.description);
        return response.result.value;
      }
      const navigate = url => send('Page.navigate',{url});
      return {send,evaluate,navigate,command,onEvent: callback => listeners.set(sessionId,callback)};
    }
    return await run(page,id);
  } finally {
    socket?.close();
    proc.kill();
    await new Promise(resolve => {
      if (proc.exitCode !== null || proc.signalCode !== null) resolve();
      else proc.once('exit',resolve);
    });
    await rm(profile,{recursive:true,force:true,maxRetries:8,retryDelay:300});
  }
}

async function metrics(page) {
  await page.send('HeapProfiler.collectGarbage');
  const {metrics} = await page.send('Performance.getMetrics');
  const names = ['JSHeapUsedSize','TaskDuration','ScriptDuration','Nodes','JSEventListeners','LayoutCount','RecalcStyleCount'];
  return Object.fromEntries(metrics.filter(metric => names.includes(metric.name)).map(metric => [metric.name,metric.value]));
}

async function stress(page) {
  const result = await page.evaluate(`(async () => {
    const time = performance.now();
    const container = document.createElement('div');
    document.body.append(container);
    let hidden = 0;
    for (let i = 0; i < 60; i++) {
      history.replaceState({}, '', '/watch?v=' + String(i).padStart(11,'0'));
      window.dispatchEvent(new Event('yt-navigate-finish'));
      container.innerHTML = '<ytd-video-renderer><a id="thumbnail" href="/shorts/abcdefghijk">Short</a></ytd-video-renderer>'.repeat(60);
      hidden += Number(getComputedStyle(container.lastElementChild).display === 'none');
      await new Promise(requestAnimationFrame);
    }
    container.remove();
    history.replaceState({}, '', '/watch?v=abcdefghijk');
    window.dispatchEvent(new Event('yt-navigate-finish'));
    return { elapsedMs:performance.now()-time, batchesHidden:hidden };
  })()`);
  return { ...result, after:await metrics(page) };
}

if (liveLayout) {
  await browser(true, async (pageFactory,id) => {
    const page = await pageFactory();
    const popup = await pageFactory();
    await page.send('Emulation.setDeviceMetricsOverride',{width:1550,height:900,deviceScaleFactor:1,mobile:false});
    await page.navigate(origin + '/@veritasium/videos');
    await wait(3500);
    if (await page.evaluate("location.hostname === 'consent.youtube.com'")) {
      await page.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Reject all')?.click()");
    }
    const row = () => page.evaluate(`(() => {
      const grid = document.querySelector('ytd-rich-grid-renderer');
      const cards = [...(grid?.querySelectorAll('ytd-rich-item-renderer') ?? [])].map(x=>x.getBoundingClientRect()).filter(x=>x.width && x.height);
      return { firstRow:cards.filter(x=>x.top===cards[0]?.top).length,width:cards[0]?.width,total:cards.length,
        rendered:grid?.querySelectorAll('ytd-rich-item-renderer').length, native:grid?.hasAttribute('data-tubelean-native-rows'),
        url:location.href,title:document.title };
    })()`);
    const baseline = await until(async () => {
      const result = await row();
      return result.total >= 3 ? result : null;
    },'live channel video grid').catch(async error => { console.error(await row()); throw error; });
    await popup.navigate('chrome-extension://' + id + '/popup/popup.html');
    await popup.evaluate('chrome.storage.local.set({settings:{channelVideos:2,wideChannels:true}})');
    const enabled = await until(async () => {
      const result = await row();
      return result.firstRow === 2 && result.width > baseline.width && result.native ? result : null;
    },'live channel two-column layout').catch(async error => {
      console.error(await row(),await page.evaluate(`[...document.querySelectorAll('ytd-rich-grid-renderer')].map(x=>{
        const controller = x.polymerController || x.inst || x;
        return {cards:x.querySelectorAll('ytd-rich-item-renderer').length, height:x.getBoundingClientRect().height,
          data:x.data?.contents?.length, scroll:document.documentElement.scrollHeight,
          api:['refreshGridLayout','calcElementsPerRow','reflowContent'].map(key=>typeof controller[key]),
          gridSettings:document.documentElement.getAttribute('data-tubelean-grid')};
      })`));
      throw error;
    });
    console.log({baseline,enabled});
    await page.navigate(origin + '/@veritasium/videos?view=0');
    await until(async () => {
      const result = await row();
      return result.firstRow === 2 && result.native;
    },'stored row preference applies on a fresh channel document');
    await popup.evaluate('chrome.storage.local.set({settings:{hideShorts:false,redirectShorts:false,channelShorts:3}})');
    await until(() => popup.evaluate('chrome.declarativeNetRequest.getDynamicRules().then(rules=>rules.length === 0)'),'redirect rules disabled for Shorts layout check');
    await page.navigate(origin + '/@veritasium/shorts');
    const shelf = () => page.evaluate(`(() => {
      const card = document.querySelector('ytd-rich-item-renderer :is(ytm-shorts-lockup-view-model-v2,ytm-shorts-lockup-view-model)');
      if (!card?.getBoundingClientRect().width) return null;
      let node = card;
      return Array.from({length:5}, () => {
        const result = {tag:node.localName,id:node.id,width:node.getBoundingClientRect().width};
        node = node.parentElement;
        return result;
      });
    })()`);
    const three = await until(shelf,'live channel Shorts shelf');
    await popup.evaluate('chrome.storage.local.set({settings:{hideShorts:false,redirectShorts:false,channelShorts:6}})');
    const six = await until(async () => {
      const result = await shelf();
      return result?.[0].width < three[0].width ? result : null;
    },'live channel Shorts shelf resizes').catch(async error => {
      console.error({three, current:await shelf()});
      throw error;
    });
    console.log({shortsThree:three[0].width,shortsSix:six[0].width});
  });
} else if (live || livePlayer) {
  await browser(true, async (pageFactory,id) => {
    const page = await pageFactory();
    for (const url of livePlayer ? [origin + '/watch?v=jNQXAC9IVRw&hl=en'] : [origin + '/', 'https://youtube.com/shorts/INyYVuFN1bg?is=AYQDpAI1k5MYgcTo',
      origin + '/results?search_query=shorts', origin + '/shorts/jNQXAC9IVRw',
      origin + '/watch?v=jNQXAC9IVRw']) {
      await page.navigate(url);
      await wait(4200);
      const consent = await page.evaluate(`location.hostname === 'consent.youtube.com' &&
        [...document.querySelectorAll('button')].find(button => button.textContent.trim() === 'Reject all')?.textContent`);
      if (consent) {
        await page.evaluate(`[...document.querySelectorAll('button')].find(button => button.textContent.trim() === 'Reject all').click(); true`);
        await wait(4200);
      }
      const state = await page.evaluate(`JSON.stringify({
        url:location.href,title:document.title, videos:document.querySelectorAll('video').length,
        cards:document.querySelectorAll('ytd-rich-item-renderer,ytd-video-renderer').length,
        shorts:document.querySelectorAll('a[href^="/shorts/"]').length,
        visibleShorts:[...document.querySelectorAll('a[href^="/shorts/"]')].filter(a=>a.getClientRects().length).length,
        playerAPI:['setPlaybackQuality','setPlaybackQualityRange','getAvailableQualityLevels'].filter(name=>typeof document.querySelector('#movie_player')?.[name]==='function'),
        shortsShelves:[...document.querySelectorAll('ytd-reel-shelf-renderer,ytd-shorts-shelf-renderer,ytd-rich-shelf-renderer[is-shorts],grid-shelf-view-model')].map(el=>({
          tag:el.localName,visible:!!el.getClientRects().length, parent:el.parentElement?.localName,
          children:[...el.children].map(child=>[child.localName,child.className]),
          videoLinks:el.querySelectorAll('a[href^="/watch"]').length,
          shortsItems:el.querySelectorAll('yt-shorts-lockup-view-model,yt-shorts-lockup-view-model-v2').length
        })),
        extensionStyle:[...document.querySelectorAll('style')].some(x=>x.textContent.includes('ytm-shorts-lockup-view-model')),
        state:document.readyState
      })`);
      console.log(state);
    }
    const popup = await pageFactory();
    await popup.navigate('chrome-extension://' + id + '/popup/popup.html');
    const inspect = () => page.evaluate(`(() => {
      const player = document.querySelector('#movie_player'), video = player?.querySelector('video');
      return { quality:player?.getPlaybackQuality?.(), levels:player?.getAvailableQualityLevels?.(),
        width:video?.videoWidth,height:video?.videoHeight,ready:video?.readyState,time:video?.currentTime };
    })()`);
    await page.send('Runtime.evaluate',{expression:"document.querySelector('#movie_player')?.playVideo?.()",userGesture:true});
    await wait(1500);
    console.log('Playback baseline',await inspect());
    if (livePlayer) {
      await page.evaluate(`
        window.tubeLeanSettingsClicks = 0;
        document.addEventListener('click',e=>{
          if (e.target.closest?.('.ytp-settings-button')) window.tubeLeanSettingsClicks++;
        },true);
      `);
      const nativeState = () => page.evaluate(`(() => {
        const p = document.querySelector('#movie_player');
        return {annotations:!!p.querySelector('.ytp-iv-video-content .video-annotations'),
          speed:p.querySelector('video').playbackRate, expanded:p.querySelector('.ytp-settings-button').getAttribute('aria-expanded'),
          clicks:window.tubeLeanSettingsClicks};
      })()`);
      const before = await until(async () => {
        const state = await nativeState();
        return state.annotations ? state : null;
      },'annotation module loads on live YouTube');
      await popup.evaluate('chrome.storage.local.set({settings:{annotations:true,speed:1.5}})');
      const enabled = await until(async () => {
        const state = await nativeState();
        return !state.annotations && state.speed === 1.5 && state.expanded === 'false' ? state : null;
      },'native Annotations off and playback speed 1.5?');
      await popup.evaluate('chrome.storage.local.set({settings:{annotations:false}})');
      const restored = await until(async () => {
        const state = await nativeState();
        return state.annotations && state.speed === 1 && state.expanded === 'false' ? state : null;
      },'restore native annotations and playback speed');
      assert.equal(enabled.clicks,0);
      assert.equal(restored.clicks,0);
      console.log({before,enabled,restored});
    }
    await popup.evaluate('chrome.storage.local.set({settings:{autoQuality:true,maxQuality:144,enforceQuality:true}})');
    await wait(5000);
    console.log('Playback with 144p limit',await inspect());
  });
} else {
  const baseline = await browser(false, async pageFactory => {
    const page = await pageFactory(true);
    await page.send('Performance.enable');
    await page.navigate(origin + '/watch?v=abcdefghijk');
    await until(() => page.evaluate('!!window.handlers'),'baseline ready');
    const start = await metrics(page);
    await wait(3000);
    const end = await metrics(page);
    return { start, end, stress:await stress(page) };
  });

  const enabled = await browser(true, async (pageFactory,id) => {
    const page = await pageFactory(true);
    await page.send('Performance.enable');
    const go = async path => {
      await page.navigate(origin + path);
      await until(() => page.evaluate(`location.pathname === ${JSON.stringify(path.split('?')[0])} && !!window.handlers`),path);
    };
    await go('/watch?v=abcdefghijk');
    const hidden = id => page.evaluate(`getComputedStyle(document.getElementById('${id}')).display === 'none'`);
    await until(() => hidden('shell'),'Shorts stylesheet');
    const start = await metrics(page);
    await wait(3000);
    const end = await metrics(page);
    const churn = await stress(page);
    assert.equal(churn.batchesHidden,60);
    await until(() => hidden('localized-tab'),'localized anchorless channel tab');
    for (const id of ['shell','short','related-short','playlist-short','notice','guide','mini','tab','native-tab','search-shorts','mobile','mobile-pivot','mobile-card','grid','grid-short','end','post','shorts-upnext']) {
      assert(await hidden(id),id);
    }
    assert.equal(await hidden('regular'),false);
    assert.equal(await hidden('mixed'),false);
    assert.equal(await hidden('mixed-grid'),false);
    assert.equal(await hidden('grid-regular'),false);
    assert.equal(await hidden('search-duration'),false);
    assert.equal(await hidden('videos-tab'),false);
    assert.equal(await hidden('mobile-home'),false);
    assert.equal(await hidden('watch-upnext'),false);
    await page.evaluate(`document.querySelector('#mixed').insertAdjacentHTML('beforeend',
      '<ytd-reel-shelf-renderer id="dynamic">Dynamic Shorts</ytd-reel-shelf-renderer>')`);
    assert(await hidden('dynamic'));
    const initialHistory = await page.evaluate('history.length');
    await page.evaluate("history.pushState({}, '', '/shorts/abcdefghijk?t=5')");
    await until(() => page.evaluate("location.pathname === '/watch' && location.search.includes('t=5') && !!window.handlers"),'SPA redirect');
    assert.equal(await page.evaluate('history.length'),initialHistory + 1);
    await page.evaluate('history.back()');
    await until(() => page.evaluate("location.search === '?v=abcdefghijk'"),'history back');
    await page.evaluate('history.forward()');
    await until(() => page.evaluate("location.search.includes('t=5')"),'history forward');
    await page.navigate(origin + '/@creator/shorts');
    await until(() => page.evaluate("location.pathname === '/@creator/videos'"),'channel redirect');
    const newTab = await pageFactory(true);
    await newTab.navigate('https://m.youtube.com/shorts/abcdefghijk?t=25');
    await until(() => newTab.evaluate("location.host === 'm.youtube.com' && location.pathname === '/watch' && location.search.includes('t=25')"),'direct mobile tab redirect');
    const popup = await pageFactory();
    await popup.send('Emulation.setDeviceMetricsOverride',{width:360,height:164,deviceScaleFactor:1,mobile:false});
    await popup.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});
    await popup.navigate('chrome-extension://' + id + '/popup/popup.html');
    await until(() => popup.evaluate("document.querySelector('main')?.inert === false"),'popup ready');
    for (const category of ['youtube','player','settings']) {
      const panel = await popup.evaluate(`(() => {
        document.querySelector('nav [data-page="${category}"]').click();
        return document.querySelector('main').clientHeight;
      })()`);
      assert(panel >= 100, `${category} settings collapsed at the opening popup height (${panel}px)`);
    }
    await popup.evaluate("document.querySelector('nav [data-page=youtube]').click()");
    await popup.send('Emulation.setDeviceMetricsOverride',{width:360,height:650,deviceScaleFactor:1,mobile:false});
    await until(() => popup.evaluate('chrome.declarativeNetRequest.getDynamicRules().then(rules => rules.length > 0)'), 'early redirects enabled');
    const direct = await pageFactory(true);
    await direct.send('Network.enable');
    const requested = [];
    direct.onEvent((method, params) => {
      if (method === 'Network.responseReceived' && params.type === 'Document') requested.push(params.response.url);
    });
    await direct.navigate('https://youtube.com/shorts/INyYVuFN1bg?is=AYQDpAI1k5MYgcTo');
    await until(() => direct.evaluate("location.href === 'https://www.youtube.com/watch?v=INyYVuFN1bg' && !!window.handlers"),'clean direct redirect');
    assert.deepEqual(requested,['https://www.youtube.com/watch?v=INyYVuFN1bg']);
    await direct.navigate('https://m.youtube.com/shorts/abcdefghijk?is=test&t=30&list=abc#chapter');
    await until(() => direct.evaluate("location.href === 'https://m.youtube.com/watch?v=abcdefghijk&t=30&list=abc#chapter'"),'early redirect preserves timestamp, playlist and fragment');
    await go('/watch?v=abcdefghijk');
    function save(values) {
      return popup.evaluate(`chrome.storage.local.set({settings:${JSON.stringify(values)}})`);
    }
    await popup.evaluate("document.querySelector('#homeVideos').value = '4'; document.querySelector('#homeVideos').dispatchEvent(new Event('change'))");
    await until(() => popup.evaluate('chrome.storage.local.get("settings").then(x=>x.settings.homeVideos === 4)'),'row selector autosaves');
    const firstRow = () => page.evaluate(`(() => {
      const rects = [...document.querySelectorAll('.layout-card:not([is-post])')].map(x=>x.getBoundingClientRect());
      return rects.filter(x=>x.top===rects[0].top).length;
    })()`);
    await until(async () => (await firstRow()) === 4,'fixed four-column grid');
    const nativePage = await pageFactory(true);
    await nativePage.navigate(origin + '/');
    await until(() => nativePage.evaluate('!!window.handlers'),'native fixture loaded');
    await nativePage.evaluate(`(() => {
      class NativeGrid extends HTMLElement {
        calcElementsPerRow() { return 3; }
        refreshGridLayout() {
          this.elementsPerRow = this.calcElementsPerRow(310);
          this.postsPerRow = 3;
          if (this.id !== 'fixture-grid') return;
          const contents = this.querySelector('#contents');
          const count = this.elementsPerRow;
          contents.innerHTML = '<ytd-rich-item-renderer class="layout-card"></ytd-rich-item-renderer>'.repeat(count * 2)
            + '<ytd-rich-section-renderer id="fixture-section-break">Latest YouTube posts</ytd-rich-section-renderer>';
          for (const card of contents.querySelectorAll('.layout-card')) card.style.width = 100 / count + '%';
        }
      }
      customElements.define('ytd-rich-grid-renderer',NativeGrid);
      document.querySelector('#fixture-grid').refreshGridLayout();
    })()`);
    await save({homeVideos:5,homePosts:2});
    await until(() => nativePage.evaluate(`(() => {
      const grid = document.querySelector('#fixture-grid');
      const cards = [...grid.querySelectorAll('.layout-card')].map(x => x.getBoundingClientRect());
      return grid.hasAttribute('data-tubelean-native-rows') && grid.postsPerRow === 2 &&
        cards.length === 10 && cards.filter(x => x.top === cards[0].top).length === 5;
    })()`),'native renderer builds two five-card rows before posts');
    await save({enabled:false,homeVideos:5});
    await until(() => nativePage.evaluate(`(() => {
      const grid = document.querySelector('#fixture-grid');
      return !grid.hasAttribute('data-tubelean-native-rows') && grid.elementsPerRow === 3 &&
        grid.querySelectorAll('.layout-card').length === 6;
    })()`),'native controller restored on disable');
    await save({homeVideos:4,homePosts:2,adaptiveRows:true,hideAvatars:true,fullTitles:true});
    await until(async () => (await firstRow()) === 3,'responsive three-column grid');
    assert.equal(await page.evaluate("getComputedStyle(document.querySelector('.layout-card #avatar-link')).display"),'none');
    assert.equal(await page.evaluate("getComputedStyle(document.querySelector('.layout-card #video-title')).whiteSpace"),'normal');
    await page.evaluate("document.querySelector('#fixture-grid').style.width = '350px'");
    await until(async () => (await firstRow()) === 1,'responsive one-column grid');
    await save({hideShorts:false,wideChannels:true,channelShorts:6});
    await until(() => page.evaluate(`getComputedStyle(document.querySelector('#fixture-shelf')).getPropertyValue('--ytd-rich-grid-slim-items-per-row') === '6'
      && getComputedStyle(document.querySelector('#fixture-wide')).maxWidth === 'none'`),'channel shelf and wide layout');
    await until(() => popup.evaluate("!document.querySelector('#channelShorts').disabled"),'Shorts row controls become available');
    await save({enabled:false,homeVideos:4});
    await until(async () => (await firstRow()) === 2,'native grid restored with master off');
    await save({annotations:true});
    await until(() => page.evaluate("!document.querySelector('#video-annotations') && settingsClicks === 0"),'annotations removed without opening settings');
    assert(await hidden('legacy-annotation'));
    await page.navigate(origin + '/watch?v=abcdefghijk');
    await until(() => page.evaluate("window.handlers && !document.querySelector('#video-annotations') && settingsClicks === 0"),
      'annotation preference applies at video startup without clicking Settings');
    await save({annotations:false});
    await until(() => page.evaluate('!!document.querySelector("#video-annotations") && settingsClicks === 0'),'native annotations restored');
    await save({autoQuality:true,maxQuality:1440,speed:1.5,comments:true});
    await until(() => page.evaluate("quality === 'hd1080' && getComputedStyle(document.querySelector('#comments')).display === 'none'"),'quality and comments');
    assert.equal(await page.evaluate('document.querySelector("video").playbackRate'),1.5);
    await page.evaluate("changeQuality('hd720')");
    await wait(350);
    assert.equal(await page.evaluate('quality'),'hd720');
    await save({autoQuality:true,maxQuality:1440,enforceQuality:true});
    await until(() => page.evaluate("quality === 'hd1080'"),'quality enforcement enable');
    await page.evaluate("changeQuality('hd720')");
    await until(() => page.evaluate("quality === 'hd1080'"),'quality enforcement feedback');
    await save({enabled:false});
    await until(() => popup.evaluate('chrome.declarativeNetRequest.getDynamicRules().then(rules => rules.length === 0)'), 'early redirects disabled');
    await until(() => page.evaluate("handlers() === 0 && !document.documentElement.hasAttribute('data-tubelean-player')"),'player teardown');
    assert.equal(await hidden('shell'),false);
    assert.equal(await hidden('localized-tab'),false);
    await page.navigate(origin + '/shorts/abcdefghijk');
    await until(() => page.evaluate("location.pathname === '/shorts/abcdefghijk' && !!window.handlers"),'master disabled');
    await save({hideShorts:false,redirectShorts:true});
    await until(() => page.evaluate("location.pathname === '/watch'"),'redirect independent of hiding');
    assert.equal(await hidden('shell'),false);
    await save({hideShorts:true,redirectShorts:false});
    await until(() => popup.evaluate('chrome.declarativeNetRequest.getDynamicRules().then(rules => rules.length === 0)'), 'early redirects disabled independently');
    await page.navigate(origin + '/shorts/abcdefghijk');
    await until(() => page.evaluate("location.pathname === '/shorts/abcdefghijk' && !!window.handlers"),'hide independent of redirect');
    await until(() => hidden('shell'),'hide independent of redirect stylesheet');

    await popup.evaluate(`document.querySelector('#enabled').click()`);
    await until(() => popup.evaluate('chrome.storage.local.get("settings").then(x => x.settings.enabled === false)'), 'popup autosave');
    await save({});
    await popup.evaluate(`[...document.querySelectorAll('summary')].find(x=>x.textContent==='Utilities').parentElement.open = true`);
    await until(() => popup.evaluate('chrome.storage.local.get("sections").then(x => x.sections?.Utilities === true)'), 'popup section storage');
    await popup.evaluate(`[...document.querySelectorAll('summary')].find(x=>x.textContent==='Utilities').parentElement.open = false`);
    await until(() => popup.evaluate('chrome.storage.local.get("sections").then(x => x.sections?.Utilities === false)'), 'popup section close');
    const transfer = await mkdtemp(join(tmpdir(),'tubelean-settings-'));
    try {
      const file = join(transfer,'import.json');
      await writeFile(file,JSON.stringify({version:1,speed:1.5,maxQuality:720,autoQuality:true,theme:'light'}));
      await popup.send('DOM.enable');
      const {root} = await popup.send('DOM.getDocument');
      const {nodeId} = await popup.send('DOM.querySelector',{nodeId:root.nodeId,selector:'input[type=file]'});
      await popup.send('DOM.setFileInputFiles',{nodeId,files:[file]});
      await until(() => popup.evaluate('chrome.storage.local.get("settings").then(x => x.settings.speed === 1.5)'), 'popup JSON import');
      assert.equal(await popup.evaluate('document.documentElement.dataset.theme'),'light');
      await popup.command('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:transfer});
      await popup.evaluate("[...document.querySelectorAll('button')].find(x=>x.textContent==='Export').click()");
      const exported = await until(() => readFile(join(transfer,'tubelean-settings.json'),'utf8').catch(()=>''));
      assert.equal(JSON.parse(exported).maxQuality,720);
      await writeFile(file,'{"version":99,"enabled":false}');
      await popup.send('DOM.setFileInputFiles',{nodeId,files:[file]});
      await until(() => popup.evaluate("document.querySelector('#status').textContent.includes('Unsupported')"),'reject incompatible import');
      await popup.evaluate("[...document.querySelectorAll('button')].find(x=>x.textContent==='Reset defaults').click()");
      await until(() => popup.evaluate('chrome.storage.local.get("settings").then(x => x.settings.speed === 0 && x.settings.theme === "system")'),'reset defaults');
    } finally {
      await rm(transfer,{recursive:true,force:true});
    }
    await popup.evaluate("document.querySelector('#status').hidden = true");
    const height = await popup.evaluate('document.body.scrollHeight');
    const screenshot = await popup.send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:360,height,scale:1}});
    await mkdir(join(root,'docs'),{recursive:true});
    await writeFile(join(root,'docs','popup.png'),Buffer.from(screenshot.data,'base64'));
    return {start,end,stress:churn};
  });
  console.log(JSON.stringify({ baseline, enabled },null,2));
  console.log('Chromium fixture checks passed.');
}
