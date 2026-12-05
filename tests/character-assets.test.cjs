const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { cast, speakers, portraitForSpeaker, createGait, advanceGait, gaitPose, heightAt } = require('../web/js/characters.js');
const web = path.resolve(__dirname, '../web');

test('the six shared characters and all their poses have transparent WebP assets', () => {
  assert.equal(Object.keys(cast).length, 6);
  const hashes = new Set();
  for (const [id, character] of Object.entries(cast)) {
    assert.equal(speakers[character.name], id);
    assert.ok(character.crown >= 0 && character.ground <= 1 && character.crown < character.ground);
    for (const source of [...Object.values(character.images), character.portrait]) {
      assert.ok(source.startsWith('assets/characters/' + character.folder + '/'));
      const png = fs.readFileSync(path.join(web, source));
      assert.equal(png.toString('ascii', 0, 4) + png.toString('ascii', 8, 12), 'RIFFWEBP', source);
      assert.equal(png.toString('ascii', 12, 16), 'VP8X', source);
      assert.ok(png[20] & 0x10, source + ' must preserve RGBA alpha');
      const width = 1 + png.readUIntLE(24, 3), height = 1 + png.readUIntLE(27, 3);
      assert.ok(width >= 256 && height >= 256, source + ' must be at least 256px (sized for mobile)');
      const hash = createHash('sha256').update(png).digest('hex');
      assert.ok(!hashes.has(hash), source + ' must be an independent asset');
      hashes.add(hash);
    }
  }
  const walk = ['walk-1', 'walk-2', 'walk-3', 'walk-4'];
  for (const id of ['boy', 'teacher', 'minh', 'worker']) {
    assert.deepEqual(cast[id].poses, ['idle', ...walk]);
  }
  assert.deepEqual(cast.girl.poses, ['idle', 'bear', ...walk, ...walk.map(pose => 'bear-' + pose)]);
});

test('footsteps follow distance, vary between actors, settle at a stop and preserve Duyên’s teddy', () => {
  const gait = createGait('girl');
  const an = createGait('boy');
  const poses = new Set();
  assert.equal(gaitPose(gait, true), 'bear');
  for (let frame = 0; frame < 90; frame++) {
    advanceGait(gait, .4, 34, 1 / 60);
    advanceGait(an, .4, 34, 1 / 60);
    poses.add(gaitPose(gait, true));
  }
  assert.notEqual(gaitPose(gait), gaitPose(an));
  for (const pose of cast.girl.poses.filter(name => name.startsWith('bear-walk'))) {
    assert.ok(poses.has(pose), pose);
  }
  for (let frame = 0; frame < 30; frame++) advanceGait(gait, 0, 34, 1 / 60);
  assert.equal(gaitPose(gait, true), 'bear');
  advanceGait(gait, .4, 34, 1 / 60, true);
  assert.equal(gaitPose(gait), 'idle');
});

test('each scene sets a ground perspective and keeps the same height ratios across the cast', () => {
  const scenes = ['classroom', 'hallway', 'after_school', 'after_route', 'after_assembly'];
  for (const chapter of ['02', '03', '04', '05']) {
    scenes.push(...Object.keys(require('../web/js/chapter' + chapter + '-data.js').scenes));
  }
  for (const scene of scenes) {
    const nearer = heightAt(scene, 'boy', 88);
    const farther = heightAt(scene, 'boy', 76);
    assert.ok(nearer > farther && farther > 0, scene);
    assert.ok(heightAt(scene, 'teacher', 88) > nearer * 1.15, scene);
    assert.ok(Math.abs(heightAt(scene, 'girl', 88) / nearer - .98) < .001, scene);
  }
  assert.ok(heightAt('classroom', 'boy', 86) > heightAt('bamboo_bridge', 'boy', 86));
  assert.ok(heightAt('after_route', 'boy', 42) < heightAt('after_route', 'boy', 85) / 2);
});

test('the teacher, player and Minh use their shared portrait under each speaking name', () => {
  for (const [id, names] of [
    ['teacher', ['Thảo', 'Cô Thảo']],
    ['boy', ['Bạn', 'An', 'Bạn An']],
    ['minh', ['Minh', 'Bạn Minh']]
  ]) {
    for (const name of names) assert.equal(portraitForSpeaker(name), cast[id].portrait, name);
  }
});

// Read the TrueType cmap so a missing Vietnamese glyph cannot silently fall back
// to an unrelated system font. This also checks the downloaded files are fonts.
function hasGlyph(font, code) {
  let cmap;
  for (let offset = 12, count = font.readUInt16BE(4); count--; offset += 16) {
    if (font.toString('ascii', offset, offset + 4) === 'cmap') cmap = font.readUInt32BE(offset + 8);
  }
  assert.ok(cmap, 'TrueType cmap required');
  for (let offset = cmap + 4, count = font.readUInt16BE(cmap + 2); count--; offset += 8) {
    const sub = cmap + font.readUInt32BE(offset + 4), format = font.readUInt16BE(sub);
    if (format !== 4) continue;
    const segments = font.readUInt16BE(sub + 6) / 2, ends = sub + 14;
    const starts = ends + segments * 2 + 2, deltas = starts + segments * 2, ranges = deltas + segments * 2;
    for (let i = 0; i < segments; i++) {
      if (code < font.readUInt16BE(starts + i * 2) || code > font.readUInt16BE(ends + i * 2)) continue;
      const delta = font.readInt16BE(deltas + i * 2), range = font.readUInt16BE(ranges + i * 2);
      if (!range) return ((code + delta) & 65535) !== 0;
      const glyph = font.readUInt16BE(ranges + i * 2 + range + (code - font.readUInt16BE(starts + i * 2)) * 2);
      return glyph !== 0 && ((glyph + delta) & 65535) !== 0;
    }
  }
  return false;
}

test('both bundled font families cover every Vietnamese vowel and tone, uppercase and lowercase', () => {
  const vowels = 'aăâeêioôơuưy';
  const marks = ['', '\u0300', '\u0301', '\u0303', '\u0309', '\u0323'];
  let characters = 'đĐ';
  for (const vowel of vowels) for (const mark of marks) characters += (vowel + mark).normalize('NFC');
  characters += characters.toUpperCase();
  for (const filename of ['BeVietnamPro-Regular.ttf', 'BeVietnamPro-SemiBold.ttf', 'Lora-Variable.ttf']) {
    const font = fs.readFileSync(path.join(__dirname, '..', 'art-source', 'fonts', filename));
    for (const character of new Set(characters)) assert.ok(hasGlyph(font, character.codePointAt(0)), filename + ': missing ' + character);
  }
});
