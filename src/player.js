(() => {
  const resolutions = Object.freeze({
    tiny: 144, small: 240, medium: 360, large: 480, hd720: 720, hd1080: 1080,
    hd1440: 1440, hd2160: 2160, hd2880: 2880, hd4320: 4320
  });
  function chooseQuality(levels, maximum) {
    let best;
    let score = 0;
    for (const level of levels) {
      if (typeof level !== 'string') continue;
      const match = /^(.*?)(?:[_-](premium|enhanced))?$/.exec(level);
      const resolution = Object.hasOwn(resolutions, match[1]) ? resolutions[match[1]] : 0;
      if (!resolution || (maximum && resolution > maximum)) continue;
      const rank = resolution * 2 + Number(Boolean(match[2]));
      if (rank > score) {
        score = rank;
        best = level;
      }
    }
    return best;
  }

  if (typeof module !== 'undefined') {
    module.exports = { chooseQuality };
    return;
  }

  function call(player, method, ...args) {
    try { return player?.[method]?.(...args); } catch { return undefined; }
  }
  const delays = [100, 250, 500, 1000, 2000, 3500];
  let settings;
  let lifecycle;
  let session;
  let player;
  let video;
  let route;
  let timer;
  let attempts;
  let desiredQuality;
  let requestedQuality;
  let qualityOpen;
  let qualityHandler;
  let availableHandler;
  let volumeApplied;
  let speedApplied;
  let captionsApplied;
  let annotationsApplied;
  let annotationPlayer;
  let stableApplied;
  let audioApplied;
  let switchedAutoplay;
  let allowPlayback;
  let pausedForRoute;
  let userQuality;
  let rangePlayer;
  let initialSpeed;

  function currentRoute() {
    const url = new URL(location.href);
    if (url.pathname === '/watch') return 'watch:' + (url.searchParams.get('v') || '');
    if (url.pathname.startsWith('/live/')) return 'watch:' + url.pathname.slice(6);
    return 'page:' + url.pathname;
  }
  function onQualityChange() {
    if (!settings?.enforceQuality || !player || !desiredQuality) return;
    const current = call(player, 'getPlaybackQuality');
    if (typeof current !== 'string' || current === desiredQuality) return;
    // Coalesce feedback and avoid an event loop if a player rejects the chosen level.
    if (requestedQuality?.corrected) return;
    requestedQuality = { choice: desiredQuality, corrected: true, retried: false };
    schedule(150);
  }
  function applyQuality() {
    if (!settings.autoQuality || userQuality || (!qualityOpen && !settings.enforceQuality)) return false;
    const levels = call(player, 'getAvailableQualityLevels');
    if (!Array.isArray(levels) || !levels.length) return true;
    const choice = chooseQuality(levels, settings.maxQuality);
    if (!choice) return true;
    desiredQuality = choice;
    const actual = call(player, 'getPlaybackQuality');
    if (actual === choice) {
      requestedQuality = undefined;
      qualityOpen = false;
      return false;
    }
    if (typeof player.setPlaybackQualityRange !== 'function' && typeof player.setPlaybackQuality !== 'function') return true;
    if (requestedQuality?.choice !== choice || (requestedQuality.corrected && !requestedQuality.retried)) {
      const correcting = requestedQuality?.choice === choice;
      requestedQuality = { choice, corrected: correcting, retried: correcting, at: performance.now() };
      // A one-shot quality request must not pin the range against later manual choices.
      if (rangePlayer !== player && typeof player.setPlaybackQuality === 'function') {
        call(player, 'setPlaybackQuality', choice);
      } else {
        rangePlayer = player;
        call(player, 'setPlaybackQualityRange', choice, choice);
      }
      return true;
    }
    if (rangePlayer !== player && typeof player.setPlaybackQualityRange === 'function') {
      if (performance.now() - requestedQuality.at < 400) return true;
      rangePlayer = player;
      call(player, 'setPlaybackQualityRange', choice, choice);
    }
    if (!settings.enforceQuality) qualityOpen = false;
    return false;
  }

  function applyAudio() {
    if (!settings.originalAudio || audioApplied) return false;
    const tracks = call(player, 'getAvailableAudioTracks');
    if (!Array.isArray(tracks) || !tracks.length) return true;
    const original = tracks.find(track => track?.isOriginal === true ||
      track?.getIsOriginal?.() === true || track?.getLanguageInfo?.()?.isOriginal === true);
    if (!original) return true;
    if (typeof player.setAudioTrack !== 'function') return true;
    const current = call(player, 'getAudioTrack');
    if (current !== original && (!current?.getId || current.getId() !== original.getId?.())) {
      call(player, 'setAudioTrack', original);
    }
    audioApplied = true;
    return false;
  }

  function setAnnotations(target, enabled) {
    const button = target.querySelector('.ytp-settings-button[aria-expanded]');
    if (!button) return null;
    const wasOpen = button.getAttribute('aria-expanded') === 'true';
    const focus = document.activeElement;
    if (!wasOpen) button.click();
    try {
      // The annotations icon identifies the translated control in current players.
      const row = target.querySelector('.ytp-settings-menu [role="menuitemcheckbox"][aria-checked]:is([aria-label="Annotations"],:has(path[d^="M9.65 6.00L9.5 6H2.5"]))');
      if (!row) return null;
      const previous = row.getAttribute('aria-checked') === 'true';
      if (previous !== enabled) row.click();
      return (row.getAttribute('aria-checked') === 'true') === enabled ? previous : null;
    } finally {
      if (!wasOpen && button.getAttribute('aria-expanded') === 'true') {
        button.click();
        if (focus !== document.activeElement && focus?.isConnected) focus.focus({preventScroll:true});
      }
    }
  }

  function apply() {
    if (!settings || !route) return;
    const watch = route.startsWith('watch:');
    if (!watch && (!settings.noTrailers || !/^page:\/(?:@|channel\/|c\/|user\/)/.test(route))) return;
    const nextPlayer = document.querySelector(watch ? '#movie_player, #player .html5-video-player' :
      'ytd-channel-video-player-renderer .html5-video-player, ytd-channel-video-player-renderer #c4-player');
    const nextVideo = nextPlayer?.querySelector('video');
    if (nextPlayer !== player || nextVideo !== video) {
      if (player && nextPlayer !== player) annotationsApplied = false;
      bind(nextPlayer, nextVideo);
    }
    if (!video) {
      retry();
      return;
    }
    if (!watch) {
      pauseInitial();
      return;
    }
    if (settings.noAutoplay) pauseInitial();
    if (!speedApplied && settings.speed) {
      initialSpeed ??= video.defaultPlaybackRate;
      if (video.playbackRate !== settings.speed) video.playbackRate = settings.speed;
      if (video.defaultPlaybackRate !== settings.speed) video.defaultPlaybackRate = settings.speed;
      speedApplied = true;
    }
    const volumeTarget = settings.rememberVolume && Number.isInteger(settings.savedVolume) ?
      settings.savedVolume : settings.volume;
    if (!volumeApplied && volumeTarget >= 0) {
      if (Math.round(video.volume * 100) !== volumeTarget) setVolume(volumeTarget);
      volumeApplied = true;
    }
    let pending = applyQuality();
    if (settings.annotations && !annotationsApplied) {
      const previous = player.classList.contains('ad-showing') ? null : setAnnotations(player,false);
      annotationsApplied = previous !== null;
      if (previous) annotationPlayer = player;
      pending ||= !annotationsApplied;
    }
    if (settings.noCaptions && !captionsApplied) {
      const modules = call(player, 'getOptions');
      if (Array.isArray(modules) && modules.includes('captions')) {
        const track = call(player, 'getOption', 'captions', 'track');
        if (track && Object.keys(track).length) call(player, 'setOption', 'captions', 'track', {});
        captionsApplied = true;
      } else pending = true;
    }
    if (settings.noStable && !stableApplied) {
      const options = call(player, 'getOptions', 'audio');
      if (Array.isArray(options) && options.includes('stableVolume')) {
        if (call(player, 'getOption', 'audio', 'stableVolume') === true) call(player, 'setOption', 'audio', 'stableVolume', false);
        stableApplied = true;
      } else pending = true;
    }
    if (settings.noNext) {
      const toggle = player.querySelector('.ytp-autonav-toggle-button[aria-checked]');
      if (toggle) {
        if (toggle.getAttribute('aria-checked') === 'true') {
          toggle.click();
          switchedAutoplay = toggle;
        }
      } else pending = true;
    }
    if (settings.theater && !document.fullscreenElement) {
      const flexy = player.closest('ytd-watch-flexy');
      const button = player.querySelector('.ytp-size-button');
      if (flexy && button && !flexy.hasAttribute('theater') && !flexy.hasAttribute('theater-requested_')) button.click();
      else if (!flexy || !button) pending = true;
    }
    try { pending = applyAudio() || pending; } catch { /* Track object changed. */ }
    if (pending) retry();
  }
  function schedule(delay) {
    if (timer !== undefined) return;
    timer = setTimeout(() => {
      timer = undefined;
      apply();
    }, delay);
  }
  function retry() {
    if (timer === undefined && attempts < delays.length) schedule(delays[attempts++]);
  }
  function stopTimer() {
    clearTimeout(timer);
    timer = undefined;
  }
  function setVolume(value) {
    if (typeof player.setVolume === 'function') call(player, 'setVolume', value);
    else video.volume = value / 100;
  }
  function pauseInitial() {
    if (allowPlayback || pausedForRoute || video.paused || player?.classList.contains('ad-showing')) return;
    video.pause();
    pausedForRoute = true;
  }
  function wheel(event) {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
        !event.deltaY || event.target.closest?.('input, .ytp-settings-menu')) return;
    event.preventDefault();
    const target = Math.min(100, Math.max(0, Math.round(video.volume * 100) - Math.sign(event.deltaY) * settings.wheelStep));
    if (target !== Math.round(video.volume * 100)) setVolume(target);
  }
  function bind(nextPlayer, nextVideo) {
    release();
    if (rangePlayer && rangePlayer !== nextPlayer) releaseRange();
    player = nextPlayer;
    video = nextVideo;
    if (!video) return;
    session = new AbortController();
    const signal = session.signal;
    const watch = route.startsWith('watch:');
    if ((watch && settings.noAutoplay) || (!watch && settings.noTrailers)) {
      player.addEventListener('pointerdown', event => { if (event.isTrusted) allowPlayback = true; }, { signal });
      document.addEventListener('keydown', event => {
        if (event.isTrusted && [' ', 'k', 'K', 'Enter', 'MediaPlayPause'].includes(event.key) &&
            !event.target.closest?.('input,textarea,[contenteditable]')) allowPlayback = true;
      }, { signal });
      video.addEventListener('play', pauseInitial, { signal });
    }
    if (!watch) return;
    if (settings.wheel) player.addEventListener('wheel', wheel, { passive: false, signal });
    if (settings.rememberVolume) video.addEventListener('volumechange', () => {
      const value = Math.round(video.volume * 100);
      settings.savedVolume = value;
      window.dispatchEvent(new CustomEvent('tubelean:volume', { detail: value }));
    }, { signal });
    if (settings.autoQuality) {
      player.addEventListener('click', event => {
        const item = event.target.closest?.('.ytp-quality-menu .ytp-menuitem');
        if (event.isTrusted && item && !settings.enforceQuality) {
          userQuality = true;
          releaseRange();
        }
      }, { capture: true, signal });
      availableHandler = () => {
        if (settings.enforceQuality) requestedQuality = undefined;
        apply();
      };
      call(player, 'addEventListener', 'onAvailableQualityLevelsChange', availableHandler);
      if (settings.enforceQuality) {
        qualityHandler = onQualityChange;
        call(player, 'addEventListener', 'onPlaybackQualityChange', qualityHandler);
      }
    }
  }
  function release() {
    session?.abort();
    session = undefined;
    if (qualityHandler) call(player, 'removeEventListener', 'onPlaybackQualityChange', qualityHandler);
    if (availableHandler) call(player, 'removeEventListener', 'onAvailableQualityLevelsChange', availableHandler);
    qualityHandler = availableHandler = undefined;
    player = video = undefined;
  }
  function releaseRange() {
    if (!rangePlayer) return;
    call(rangePlayer, 'setPlaybackQualityRange', 'default', 'default');
    rangePlayer = undefined;
  }
  function navigate() {
    const next = currentRoute();
    if (route !== next) {
      route = next;
      stopTimer();
      release();
      releaseRange();
      attempts = 0;
      desiredQuality = requestedQuality = undefined;
      qualityOpen = true;
      userQuality = false;
      volumeApplied = speedApplied = captionsApplied = annotationsApplied = stableApplied = audioApplied = false;
      initialSpeed = undefined;
      switchedAutoplay = undefined;
      allowPlayback = pausedForRoute = false;
    }
    apply();
  }
  function configure() {
    const raw = document.documentElement?.getAttribute('data-tubelean-player');
    let next;
    try { next = raw && JSON.parse(raw); } catch { return; }
    if (next && typeof next !== 'object') return;
    const old = settings;
    if (old && JSON.stringify(old) === JSON.stringify(next)) return;
    lifecycle?.abort();
    stopTimer();
    if (switchedAutoplay?.isConnected && !next?.noNext && switchedAutoplay.getAttribute('aria-checked') === 'false') {
      switchedAutoplay.click();
      switchedAutoplay = undefined;
    }
    if (!next?.annotations && annotationPlayer) {
      const target = annotationPlayer.isConnected ? annotationPlayer : document.querySelector('#movie_player');
      if (target) setAnnotations(target,true);
      annotationPlayer = undefined;
    }
    if (video && speedApplied && old?.speed && !next?.speed) {
      if (video.defaultPlaybackRate === old.speed) video.defaultPlaybackRate = initialSpeed;
      if (video.playbackRate === old.speed) video.playbackRate = initialSpeed;
      initialSpeed = undefined;
    }
    release();
    if (!next?.autoQuality || old?.maxQuality !== next.maxQuality) releaseRange();
    settings = next;
    if (!settings) {
      route = undefined;
      switchedAutoplay = undefined;
      return;
    }
    if (!old || old.maxQuality !== next.maxQuality || old.autoQuality !== next.autoQuality ||
        old.enforceQuality !== next.enforceQuality) {
      requestedQuality = desiredQuality = undefined;
      qualityOpen = true;
      userQuality = false;
    }
    if (old?.speed !== next.speed) speedApplied = false;
    if (old?.volume !== next.volume || old?.rememberVolume !== next.rememberVolume) volumeApplied = false;
    if (old?.noCaptions !== next.noCaptions) captionsApplied = false;
    if (old?.annotations !== next.annotations) annotationsApplied = false;
    if (old?.originalAudio !== next.originalAudio) audioApplied = false;
    if (old?.noStable !== next.noStable) stableApplied = false;
    if (old?.noAutoplay !== next.noAutoplay || old?.noTrailers !== next.noTrailers) {
      allowPlayback = pausedForRoute = false;
    }
    attempts = 0;
    lifecycle = new AbortController();
    const signal = lifecycle.signal;
    for (const event of ['yt-navigate-finish', 'yt-page-data-updated', 'ytm-navigate-finish', 'popstate', 'pageshow', 'DOMContentLoaded']) {
      window.addEventListener(event, navigate, { capture: true, signal });
    }
    window.addEventListener('loadedmetadata', event => {
      if (event.target.matches?.('video.html5-main-video')) navigate();
    }, { capture: true, signal });
    navigate();
  }
  window.addEventListener('tubelean:configure', configure);
  configure();
})();
