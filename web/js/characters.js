/* Each pose and portrait is a standalone transparent WebP.
   Coordinates are fractions of the entire sprite and align the feet with the floor.
   The renderer preserves the original image and its generated alpha channel. */
(() => {
  const root = 'assets/characters/';
  const walking = ['walk-1', 'walk-2', 'walk-3', 'walk-4'];
  const bearWalking = ['bear-walk-1', 'bear-walk-2', 'bear-walk-3', 'bear-walk-4'];
  const cast = {
    boy: { name: 'Bạn', folder: 'ban', stature: 1, poses: ['idle', ...walking], ground: .982, crown: .014 },
    girl: { name: 'Duyên', folder: 'duyen', stature: .98, poses: ['idle', 'bear', ...walking, ...bearWalking], ground: .982, crown: .018 },
    teacher: { name: 'Thảo', folder: 'thao', stature: 1.21, poses: ['idle', ...walking], ground: .982, crown: .01 },
    minh: { name: 'Minh', folder: 'minh', stature: 1.02, poses: ['idle', ...walking], ground: .982, crown: .012 },
    chief: { name: 'Minh Anh', folder: 'minh-anh', stature: 1.25, poses: ['idle'], ground: .982, crown: .009 },
    worker: { name: 'Mạnh', folder: 'manh', stature: 1.27, poses: ['idle', ...walking], ground: .982, crown: .01 }
  };
  for (const character of Object.values(cast)) {
    character.portrait = root + character.folder + '/portrait.webp';
    character.images = Object.fromEntries(character.poses.map(pose => [pose, root + character.folder + '/' + pose + '.webp']));
  }
  const castFor = ids => Object.fromEntries(ids.filter(id => Object.hasOwn(cast, id)).map(id => [id, cast[id]]));

  // At the given foot position, An fills this much of the scene height.
  // The slope follows the floor toward the camera. Ground limits keep the group on the near bank.
  const perspective = {
    // Desk legs and the classroom threshold, then the hallway railing and columns.
    classroom: [86, 42, .65],
    hallway: [80, 34, .70],
    // Gates, the road signs and bridge railings.
    gate: [88, 32, .52, 77],
    junction: [88, 28, .49, 79],
    hill: [88, 29, .51, 83],
    suspension: [88, 26, .47, 86],
    north: [88, 29, .50, 78],
    concrete: [88, 28, .49, 85],
    highroad: [88, 28, .57, 86],
    refuge: [88, 26, .49, 83],
    // Roadside walls, exposed earth and steps.
    ridge_entry: [88, 28, .55, 84],
    crack_zone: [88, 30, .55, 84],
    mudflow_bend: [91, 27, .53, 91],
    boulder_pass: [88, 29, .52, 84],
    village_outskirts: [90, 27, .51, 89],
    isolation_post: [85, 35, .65, 81],
    bamboo_bridge: [89, 29, .52, 88],
    safe_ascent: [89, 29, .54, 85],
    // The gate posts, command desk and hall benches.
    summit_gate: [86, 29, .52, 80],
    command_post: [85, 41, .61, 78],
    safe_hall: [85, 38, .63, 79],
    after_school: [82, 29, .56],
    after_route: [85, 31, .48],
    after_assembly: [81, 24, .52]
  };

  function heightAt(scene, id, feetY) {
    const [referenceY, height, slope] = perspective[scene];
    return (height + (feetY - referenceY) * slope) * cast[id].stature;
  }

  function placeActor(element, scene, id, { x, y }) {
    element.style.left = x + '%';
    element.style.top = y + '%';
    element.style.height = heightAt(scene, id, y) + '%';
  }

  function faceHorizontal(sprite, fromX, toX) {
    if (Math.abs(toX - fromX) > .001) {
      const direction = toX < fromX ? 'left' : 'right';
      if (sprite.dataset.facing !== direction) sprite.dataset.facing = direction;
    }
  }

  const startingPhases = { boy: .25, girl: .67, teacher: .43, minh: .82, worker: .04 };
  function createGait(id) {
    const startingPhase = startingPhases[id] ?? .25;
    return { cycle: startingPhase, startingPhase, weight: 0 };
  }
  const motionPreference = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : null;

  // Measure travel and body height in the same units so cadence survives a resize.
  function advanceGait(gait, distance, height, seconds, reduced = false) {
    const moving = !reduced && distance > .002 && seconds > 0;
    if (moving) {
      const advance = Math.min(distance / (height * .60), seconds * 1.55);
      gait.cycle = (gait.cycle + advance) % 1;
    }
    const limit = Math.min(1, seconds * (moving ? 13 : 10));
    gait.weight += ((moving ? 1 : 0) - gait.weight) * limit;
    if (gait.weight < .02 || reduced) {
      gait.weight = 0;
      if (!moving) gait.cycle = gait.startingPhase;
    }
  }

  function gaitPose(gait, bear = false) {
    if (gait.weight < .18) return bear ? 'bear' : 'idle';
    return (bear ? bearWalking : walking)[Math.floor(gait.cycle * 4)];
  }

  function applyGait(element, gait) {
    const wave = Math.cos(gait.cycle * Math.PI * 4);
    const lift = ((wave - 1) * .62 * gait.weight).toFixed(2) + 'px';
    if (element.style.getPropertyValue('--step-lift') !== lift) element.style.setProperty('--step-lift', lift);
  }

  const decodedFrames = new Map();
  function requestFrame(source) {
    if (!decodedFrames.has(source)) {
      const frame = new Image();
      frame.fetchPriority = 'low';
      frame.src = source;
      decodedFrames.set(source, frame);
    }
    return decodedFrames.get(source);
  }

  function preloadWalk(id, bear = false) {
    if (motionPreference?.matches) return;
    for (const pose of bear ? bearWalking : walking) {
      const source = cast[id].images[pose];
      if (source) requestFrame(source);
    }
  }

  function renderWalker(image, id, gait, bear = false) {
    const model = cast[id];
    const idle = model.images[bear ? 'bear' : 'idle'];
    const pose = model.images[gaitPose(gait, bear)] || idle;
    const frame = pose === idle ? null : requestFrame(pose);
    const next = frame?.complete && frame.naturalWidth ? pose : idle;
    if (image.getAttribute('src') !== next) image.src = next;
    applyGait(image, gait);
  }

  const partyRigs = new WeakMap();
  const partyRoles = { player: 'boy', teacher: 'teacher', girl: 'girl', 'party-minh': 'minh', 'party-manh': 'worker' };
  const formation = {
    boy: [0, 0], teacher: [-.42, -.025], girl: [.41, .018],
    minh: [.78, -.018], worker: [-.83, -.037]
  };

  function getPartyRig(party) {
    if (partyRigs.has(party)) return partyRigs.get(party);
    const actors = Array.from(party.querySelectorAll('img')).map(image => {
      const id = partyRoles[image.id] || partyRoles[Object.keys(partyRoles).find(name => image.classList.contains(name))];
      if (!id) return null;
      const anchor = document.createElement('span');
      anchor.className = 'party-actor';
      anchor.dataset.actor = id;
      anchor.style.setProperty('--formation-x', formation[id][0]);
      anchor.style.setProperty('--formation-y', -formation[id][1]);
      image.before(anchor);
      anchor.append(image);
      preloadWalk(id, id === 'girl' && party.classList.contains('has-bear'));
      return { id, image, gait: createGait(id) };
    }).filter(Boolean);
    const rig = { actors, scene: null, position: null, target: null, frame: 0, timestamp: 0, speed: 0, bear: false };
    partyRigs.set(party, rig);
    return rig;
  }

  function drawParty(party, rig, position, timestamp, reduced) {
    const previous = rig.position || position;
    const seconds = rig.timestamp ? Math.min(.05, (timestamp - rig.timestamp) / 1000) : 0;
    const distance = Math.hypot((position.x - previous.x) * 16 / 9, position.y - previous.y);
    const height = heightAt(rig.scene, 'boy', position.y);
    const changed = !rig.position || distance > 0;
    const bear = party.classList.contains('has-bear');
    rig.position = position;
    rig.timestamp = timestamp;
    if (changed) {
      party.style.left = position.x + '%';
      party.style.top = position.y + '%';
      party.style.setProperty('--party-size', height);
    }
    if (!changed && bear === rig.bear && rig.actors.every(actor => actor.gait.weight === 0)) return;
    rig.bear = bear;
    for (const actor of rig.actors) {
      const feetY = position.y + height * formation[actor.id][1];
      const actorHeight = heightAt(rig.scene, actor.id, feetY);
      if (changed) actor.image.parentElement.style.setProperty('--actor-size', actorHeight);
      advanceGait(actor.gait, distance, actorHeight, seconds, reduced);
      renderWalker(actor.image, actor.id, actor.gait, actor.id === 'girl' && bear);
    }
  }

  function placeParty(party, position, scene, tracked = false, reduced = false) {
    const rig = getPartyRig(party);
    const y = Math.max(perspective[scene][3], position.y);
    const footScale = heightAt(scene, 'boy', y) * 9 / 16;
    const visibleOffsets = rig.actors.filter(actor => !actor.image.hidden).map(actor => formation[actor.id][0]);
    const leftMargin = (.28 - Math.min(0, ...visibleOffsets)) * footScale;
    const rightMargin = (.28 + Math.max(0, ...visibleOffsets)) * footScale;
    const target = { x: Math.min(100 - rightMargin, Math.max(leftMargin, position.x)), y };
    const sameScene = rig.scene === scene;
    if (sameScene) faceHorizontal(party, rig.position.x, target.x);
    else {
      rig.scene = scene;
      party.dataset.scene = scene;
      for (const actor of rig.actors) actor.gait = createGait(actor.id);
    }
    rig.target = target;
    if (tracked || !sameScene || reduced || motionPreference?.matches) {
      if (rig.frame) cancelAnimationFrame(rig.frame);
      rig.frame = 0;
      rig.speed = 0;
      if (!sameScene) rig.position = null;
      drawParty(party, rig, target, performance.now(), reduced || motionPreference?.matches);
      return;
    }
    if (rig.frame || Math.hypot(target.x - rig.position.x, target.y - rig.position.y) < .03) return;
    rig.speed = 0;
    rig.timestamp = performance.now();
    function follow(timestamp) {
      const seconds = Math.min(.05, (timestamp - rig.timestamp) / 1000);
      const gap = Math.hypot(rig.target.x - rig.position.x, rig.target.y - rig.position.y);
      const speed = Math.min(30, gap * 5);
      rig.speed += (speed - rig.speed) * Math.min(1, seconds * 11);
      const distance = Math.min(gap, rig.speed * seconds);
      const amount = gap < .07 ? 1 : distance / gap;
      drawParty(party, rig, {
        x: rig.position.x + (rig.target.x - rig.position.x) * amount,
        y: rig.position.y + (rig.target.y - rig.position.y) * amount
      }, timestamp, false);
      rig.frame = gap > .07 || rig.actors.some(actor => actor.gait.weight > .02) ? requestAnimationFrame(follow) : 0;
    }
    rig.frame = requestAnimationFrame(follow);
  }

  const speakers = {
    ...Object.fromEntries(Object.entries(cast).map(([id, character]) => [character.name, id])),
    'An': 'boy',
    'Bạn An': 'boy',
    'Bạn Minh': 'minh',
    'Cô Thảo': 'teacher',
    'Bác Mạnh': 'worker',
    'Bác Minh Anh': 'chief'
  };

  function portraitForSpeaker(speaker, fallback = 'boy') {
    const id = Object.hasOwn(speakers, speaker) ? speakers[speaker] : fallback;
    return cast[id].portrait;
  }

  const data = { cast, castFor, heightAt, placeActor, faceHorizontal, placeParty, portraitForSpeaker, speakers, createGait, advanceGait, gaitPose, applyGait, preloadWalk, renderWalker };
  if (typeof module === 'object' && module.exports) module.exports = data;
  else window.SceneCharacters = data;
})();
