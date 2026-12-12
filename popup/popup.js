(() => {
  const quality = TubeSettings.qualities.map(value => [value, value ? value + 'p' : 'Highest available']);
  const speeds = TubeSettings.speeds.map(value => [value, value ? value.toFixed(2) + '×' : 'YouTube default']);
  const rowsFor = key => [[0,'Default'], ...Array.from({length:TubeSettings.rowLimits[key]}, (_,i) => [i + 1,String(i + 1)])];
  const sections = {
    Shorts: [
      ['hideShorts','Hide Shorts everywhere'],
      ['redirectShorts','Redirect Shorts to regular videos']
    ],
    Playback: [
      ['autoQuality','Automatic quality'], ['maxQuality','Maximum quality',quality],
      ['enforceQuality','Enforce preferred quality',null,'Restore preferred quality after a player quality change, including manual changes when supported.'],
      ['speed','Default playback speed',speeds], ['volume','Default volume (%)',[-1,100,1],'Use −1 for the YouTube default.'],
      ['rememberVolume','Remember last-used volume'], ['noNext','Disable next-video autoplay'],
      ['noCaptions','Disable automatic captions'], ['originalAudio','Prefer original audio'],
      ['noStable','Disable stable volume',null,'Available only when the player exposes a stable-volume setting.'],
      ['noAmbient','Disable ambient mode'], ['noTrailers','Disable channel trailer autoplay'],
      ['theater','Automatically enable theater mode'], ['noAutoplay','Pause videos on open']
    ],
    'Clean Player': [
      ['annotations','Disable annotations'], ['cards','Hide information cards'],
      ['teasers','Hide information card teasers'], ['ends','Hide end-screen cards'],
      ['postPlayback','Hide post-playback recommendations'], ['watermark','Hide channel watermarks'],
      ['shopping','Hide shopping overlays'], ['playerPromos','Hide promotional overlays']
    ],
    Interface: [
      ['noPreviews','Hide thumbnail previews',null,'Hides known preview renderers. YouTube may still load preview media.'],
      ['merchandise','Hide merchandise shelves'], ['banners','Hide promotional banners'],
      ['premium','Hide Premium promotions'], ['community','Hide recommended community posts'],
      ['sponsored','Hide sponsored shelves'], ['comments','Hide comments'],
      ['related','Hide related videos'], ['expand','Expand video descriptions']
    ],
    Utilities: [
      ['fullWindow','Full-window player',null,'Turn this off in the popup to restore the normal layout.'],
      ['wheel','Scroll to adjust volume'], ['wheelStep','Volume increment (%)',[1,25,1]],
      ['cleanShare','Clean copied share links']
    ],
    'Feed layout': [
      ['homeVideos','Videos per row',rowsFor('homeVideos')],
      ['homePosts','Posts per row',rowsFor('homePosts')],
      ['homeShorts','Shorts per shelf row',rowsFor('homeShorts'),'Turn off hiding Shorts to use this setting.'],
      ['adaptiveRows','Fit rows on narrow screens',null,'Reduces configured row counts when the feed gets narrow.'],
      ['hideAvatars','Hide channel avatars on cards'],
      ['fullTitles','Show full video titles']
    ],
    'Channel layout': [
      ['channelVideos','Videos per row',rowsFor('channelVideos')],
      ['channelShorts','Shorts per row',rowsFor('channelShorts'),'Turn off hiding Shorts to use this setting.'],
      ['wideChannels','Widen channel grids']
    ],
    Settings: [['theme','Theme',[['system','System'],['light','Light'],['dark','Dark']]]]
  };
  const order = ['Shorts','Feed layout','Channel layout','Interface','Playback','Clean Player','Utilities','Settings'];
  const playerSections = ['Playback','Clean Player','Utilities'];
  const defaultOpen = ['Shorts','Feed layout','Playback','Settings'];

  const main = document.querySelector('main');
  const status = document.querySelector('#status');
  const nav = [...document.querySelectorAll('nav button')];
  const powerLabel = document.querySelector('#power-label');
  const controls = new Map([['enabled',document.querySelector('#enabled')]]);
  let state = TubeSettings.read();
  let collapsed = {};
  let renderVersion = 0;
  let saveQueue = Promise.resolve();
  document.querySelector('#version').textContent = 'v' + chrome.runtime.getManifest().version;
  for (const button of nav) {
    button.addEventListener('click', () => {
      main.dataset.page = button.dataset.page;
      main.scrollTop = 0;
      for (const item of nav) item.setAttribute('aria-pressed',String(item === button));
    });
  }

  function message(text) {
    status.textContent = text;
    status.hidden = !text;
  }
  function persist(change) {
    saveQueue = saveQueue.catch(() => {}).then(async () => {
      const { settings } = await chrome.storage.local.get('settings');
      await chrome.storage.local.set({ settings: { version: 1, ...change(TubeSettings.read(settings)) } });
    }).catch(() => message('Could not save settings.'));
    return saveQueue;
  }
  function render() {
    document.documentElement.dataset.theme = state.theme;
    powerLabel.textContent = state.enabled ? 'Enabled' : 'Paused';
    for (const [key, input] of controls) {
      if (input.type === 'checkbox') input.checked = state[key];
      else input.value = state[key];
    }
    for (const key of ['maxQuality','enforceQuality']) controls.get(key).disabled = !state.autoQuality;
    controls.get('wheelStep').disabled = !state.wheel;
    controls.get('homeShorts').disabled = state.hideShorts;
    controls.get('channelShorts').disabled = state.hideShorts;
  }
  for (const title of order) {
    const rows = sections[title];
    const details = document.createElement('details');
    details.dataset.page = title === 'Settings' ? 'settings' : playerSections.includes(title) ? 'player' : 'youtube';
    const heading = document.createElement('summary');
    heading.textContent = title;
    details.append(heading);
    details.open = defaultOpen.includes(title);
    for (const [key, name, values, hint] of rows) {
      const label = document.createElement('label');
      const text = document.createElement('span');
      text.textContent = name;
      const input = document.createElement(Array.isArray(values?.[0]) ? 'select' : 'input');
      input.id = key;
      if (hint) label.title = hint;
      if (!values) {
        input.type = 'checkbox';
        input.setAttribute('role','switch');
      } else if (input.tagName === 'SELECT') {
        for (const [value, caption] of values) input.add(new Option(caption,value));
      } else {
        input.type = 'number';
        [input.min,input.max,input.step] = values;
        input.required = true;
      }
      controls.set(key,input);
      label.append(text,input);
      details.append(label);
    }
    main.append(details);
  }

  for (const [key,input] of controls) {
    input.addEventListener('change', () => {
      if (!input.checkValidity()) {
        message('Enter a value from ' + input.min + ' to ' + input.max + '.');
        render();
        return;
      }
      const value = input.type === 'checkbox' ? input.checked : key === 'theme' ? input.value : Number(input.value);
      state[key] = value;
      message('');
      render();
      persist(saved => ({ ...saved, [key]: value }));
    });
  }
  const actions = document.createElement('div');
  actions.className = 'actions';
  main.lastElementChild.append(actions);
  function action(label, fn) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', fn);
    actions.append(button);
  }
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = '.json,application/json';
  file.hidden = true;
  actions.append(file);
  action('Import', () => file.click());
  file.addEventListener('change', async () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected) return;
    try {
      if (selected.size > 65536) throw new Error('Settings file is too large.');
      state = TubeSettings.read(JSON.parse(await selected.text()), true);
      const imported = state;
      render();
      message('Settings imported.');
      await persist(() => imported);
    } catch (error) {
      message(error instanceof SyntaxError ? 'Invalid JSON.' : error.message);
    }
  });
  action('Export', () => {
    const blob = new Blob([JSON.stringify({ version: 1, ...state }, null, 2)], { type:'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tubelean-settings.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  action('Reset defaults', () => {
    state = TubeSettings.read();
    render();
    message('Defaults restored.');
    persist(() => TubeSettings.read());
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.settings) return;
    renderVersion++;
    const version = renderVersion;
    void saveQueue.then(() => chrome.storage.local.get('settings')).then(({settings}) => {
      if (version !== renderVersion) return;
      state = TubeSettings.read(settings);
      render();
    }).catch(() => {});
  });
  chrome.storage.local.get(['settings','sections']).then(result => {
    if (!renderVersion) state = TubeSettings.read(result.settings);
    collapsed = result.sections || {};
    for (const details of main.children) {
      const title = details.querySelector('summary').textContent;
      if (typeof collapsed[title] === 'boolean') details.open = collapsed[title];
      details.addEventListener('toggle', () => {
        if (details.open === (collapsed[title] ?? defaultOpen.includes(title))) return;
        collapsed[title] = details.open;
        void chrome.storage.local.set({sections:collapsed}).catch(() => message('Could not save section layout.'));
      });
    }
    render();
    controls.get('enabled').disabled = false;
    main.inert = false;
  }).catch(() => message('Could not load settings.'));
})();
