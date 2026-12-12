const TubeSettings = (() => {
  const qualities = [0, 4320, 2160, 1440, 1080, 720, 480, 360, 240, 144];
  const speeds = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const defaults = Object.freeze({
    enabled: true, hideShorts: true, redirectShorts: true,
    autoQuality: false, maxQuality: 0, enforceQuality: false,
    speed: 0, volume: -1, rememberVolume: false, noNext: false,
    noCaptions: false, originalAudio: false, noStable: false, noAmbient: false,
    noTrailers: false, noPreviews: false, theater: false, noAutoplay: false,
    annotations: false, cards: false, teasers: false, ends: false,
    postPlayback: false, watermark: false, shopping: false, playerPromos: false,
    merchandise: false, banners: false, premium: false, community: false, sponsored: false,
    comments: false, related: false, expand: false, cleanShare: false,
    fullWindow: false, wheel: false, wheelStep: 5, theme: 'system'
  });
  function valid(key, value) {
    if (typeof defaults[key] === 'boolean') return typeof value === 'boolean';
    if (key === 'theme') return ['system', 'light', 'dark'].includes(value);
    if (key === 'maxQuality') return qualities.includes(value);
    if (key === 'speed') return speeds.includes(value);
    if (key === 'volume') return Number.isInteger(value) && value >= -1 && value <= 100;
    if (key === 'wheelStep') return Number.isInteger(value) && value >= 1 && value <= 25;
    return false;
  }
  function read(value, strict = false) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      if (strict) throw new Error('Expected a settings object.');
      return { ...defaults };
    }
    if (value.version !== undefined && value.version !== 1) {
      if (strict) throw new Error('Unsupported settings version.');
      return { ...defaults };
    }
    const settings = { ...defaults };
    let recognized = 0;
    for (const [key, entry] of Object.entries(value)) {
      if (!Object.hasOwn(defaults, key)) continue;
      if (valid(key, entry)) {
        settings[key] = entry;
        recognized++;
      } else if (strict) throw new Error('Invalid setting: ' + key);
    }
    if (strict && !recognized) throw new Error('No recognized settings.');
    return settings;
  }
  return { defaults, read, qualities, speeds };
})();
if (typeof module !== 'undefined') module.exports = TubeSettings;
