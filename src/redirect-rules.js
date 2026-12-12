importScripts('settings.js');

const hosts = ['www.youtube.com', 'm.youtube.com', 'youtube.com'];
const ignored = '(?:is|si|v)=[^&#]*';
const queryText = '[^#]+';

// Keep each RE2 pattern below Chromium's compiled size limit.
const queries = [
  ['', '', 1],
  ['\\?(' + queryText + ')', '&\\2', 1],
  ['\\?' + ignored, '', 5],
  ['\\?' + ignored + '&(' + queryText + ')', '&\\2', 4],
  ['\\?(' + queryText + ')&' + ignored, '&\\2', 3],
  ['\\?(' + queryText + ')&' + ignored + '&(' + queryText + ')', '&\\2&\\3', 2]
];

const rules = hosts.flatMap((host, index) => {
  const target = host === 'youtube.com' ? 'www.youtube.com' : host;
  return queries.map(([query, suffix, priority], offset) => ({
    id: index * queries.length + offset + 1,
    priority,
    condition: {
      regexFilter: '^https://' + host.replaceAll('.', '\\.') + '/shorts/([A-Za-z0-9_-]{11})/?' + query + '$',
      isUrlFilterCaseSensitive: true,
      resourceTypes: ['main_frame']
    },
    action: {
      type: 'redirect',
      redirect: { regexSubstitution: 'https://' + target + '/watch?v=\\1' + suffix }
    }
  }));
});

let pending = Promise.resolve();
function syncRules() {
  pending = pending.then(async () => {
    const { settings } = await chrome.storage.local.get('settings');
    const { enabled, redirectShorts } = TubeSettings.read(settings);
    const current = await chrome.declarativeNetRequest.getDynamicRules();
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: current.map(rule => rule.id),
      addRules: enabled && redirectShorts ? rules : []
    });
  }).catch(error => console.error('TubeLean could not update redirect rules.', error));
}

chrome.runtime.onInstalled.addListener(syncRules);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.settings) return;
  const before = TubeSettings.read(changes.settings.oldValue);
  const after = TubeSettings.read(changes.settings.newValue);
  if ((before.enabled && before.redirectShorts) !== (after.enabled && after.redirectShorts)) syncRules();
});
