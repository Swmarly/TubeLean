const { test } = require('node:test');
const assert = require('node:assert/strict');
const settings = require('../src/settings');
const shorts = require('../src/shorts');
const { cleanURL } = require('../src/interface');
const { chooseQuality } = require('../src/player');

test('Shorts routing preserves timestamps, hashes and playlist context', () => {
  for (const host of ['www.youtube.com','m.youtube.com','youtube.com']) {
    assert.equal(shorts.redirect(`https://${host}/shorts/abcdefghijk?t=57&list=abc#chapters`),
      `https://${host === 'youtube.com' ? 'www.youtube.com' : host}/watch?v=abcdefghijk&t=57&list=abc#chapters`);
  }
  assert.equal(shorts.redirect('https://www.youtube.com/shorts/abcdefghijk?v=wrong'),
    'https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(shorts.redirect('https://youtube.com/shorts/INyYVuFN1bg?is=AYQDpAI1k5MYgcTo'),
    'https://www.youtube.com/watch?v=INyYVuFN1bg');
  for (const channel of ['@creator','channel/UCtest','c/creator','user/creator']) {
    assert.equal(shorts.redirect('https://www.youtube.com/' + channel + '/shorts?sort=foo'),
      'https://www.youtube.com/' + channel + '/videos?sort=foo');
  }
  for (const [host,path] of [['www.youtube.com','watch?v=abcdefghijk'],['www.youtube.com','shorts/bad'],
    ['www.youtube.com','shorts/'],['another.example','shorts/abcdefghijk']]) {
    assert.equal(shorts.redirect(`https://${host}/${path}`), null);
  }
});
test('quality ceiling, missing levels, enhanced quality, and unrecognized levels', () => {
  assert.equal(chooseQuality(['hd2160','hd1440','hd1080'],1440),'hd1440');
  assert.equal(chooseQuality(['hd2160','hd1080','hd720'],1440),'hd1080');
  assert.equal(chooseQuality(['hd1080','hd720','large'],1440),'hd1080');
  assert.equal(chooseQuality(['hd720','large','medium'],1440),'hd720');
  assert.equal(chooseQuality(['hd720','hd4320','hd1080'],0),'hd4320');
  assert.equal(chooseQuality(['hd1080','hd1080_premium','hd720'],1080),'hd1080_premium');
  assert.equal(chooseQuality(['hd2160','auto','unknown'],144),undefined);
});
test('settings merges legacy versionless data and validates imports', () => {
  const parsed = settings.read({version:1,maxQuality:720,hideShorts:false,unknown:'ignored'},true);
  assert.equal(parsed.redirectShorts,true);
  assert.equal(parsed.hideShorts,false);
  assert.equal(parsed.maxQuality,720);
  assert.equal(parsed.unknown,undefined);
  assert.equal(settings.read({speed:3}).speed,0);
  assert.equal(settings.read({wheelStep:12}).wheelStep,12);
  assert.equal(settings.read({homeVideos:15,homePosts:6,homeShorts:12,channelVideos:15,channelShorts:15},true).homeShorts,12);
  assert.equal(settings.read({homeVideos:16}).homeVideos,0);
  assert.throws(() => settings.read({homePosts:7},true));
  for (const invalid of [null, [], {}, {version:2,enabled:true}, {volume:-2}, {enabled:'false'}]) {
    assert.throws(() => settings.read(invalid,true));
  }
});
test('share cleanup preserves video, time, playlist and fragment', () => {
  assert.equal(cleanURL('https://youtu.be/abcdefghijk?si=test&t=1&list=123#ref'),
    'https://youtu.be/abcdefghijk?t=1&list=123#ref');
  assert.equal(cleanURL('https://example.com/?si=test'),'https://example.com/?si=test');
  assert.equal(cleanURL('invalid'),'invalid');
});
