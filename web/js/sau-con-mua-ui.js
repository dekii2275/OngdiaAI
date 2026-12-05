/**
 * Sau Cơn Mưa — UI Controller & Interaction Engine
 * Phân đoạn giáo dục kỹ năng phòng tránh sạt lở & sơ tán an toàn (Tiểu học Lớp 3–5)
 */
(function () {
  'use strict';

  // Mobile variant helper; AssetPath is absent in Node tests, so fall back to the input.
  const bgUrl = url => ((typeof window !== 'undefined' && window.AssetPath) ? window.AssetPath.bg(url) : url);
  const sceneUrl = url => window.AssetPath?.scene(url) || url;

  let engine = null;
  let telemetry = null;
  let scenarioConfig = null;
  let soundEnabled = true;
  let ambientEngine = null;
  let idleTimer = null;
  let minhChatTurns = 0;
  let currentRecapIndex = 0;

  // DOM Elements
  const els = {};

  function initElements() {
    els.viewport = document.getElementById('stage-viewport');
    els.bgLayer = document.getElementById('background-layer');
    els.hotspotsLayer = document.getElementById('hotspots-layer');
    els.charactersLayer = document.getElementById('characters-layer');
    els.charAn = document.getElementById('char-an');
    els.charMinh = document.getElementById('char-minh');
    els.charTeacher = document.getElementById('char-teacher');

    els.dialogueBox = document.getElementById('dialogue-box');
    els.speakerAvatar = document.getElementById('speaker-avatar');
    els.speakerName = document.getElementById('speaker-name');
    els.speechText = document.getElementById('speech-text');
    els.choiceButtons = document.getElementById('choice-buttons');

    els.btnSound = document.getElementById('btn-sound');
    els.btnHelp = document.getElementById('btn-teacher-help');

    // Route Layer (S4)
    els.routeLayer = document.getElementById('route-layer');
    els.routeCanvas = document.getElementById('route-canvas');
    els.roadblockMarker = document.getElementById('roadblock-marker');

    // Cinematic Intro
    els.cinematicIntro = document.getElementById('cinematic-intro');
    els.introCaption = document.getElementById('intro-caption');
    els.introProgressBar = document.getElementById('intro-progress-bar');
    els.btnSkipIntro = document.getElementById('btn-skip-intro');

    // Modals
    els.helpModal = document.getElementById('help-modal');
    els.helpPictures = document.getElementById('help-pictures');
    els.btnHelpUnsure = document.getElementById('btn-help-unsure');

    els.minhModal = document.getElementById('minh-chat-modal');
    els.minhChatLog = document.getElementById('minh-chat-log');
    els.minhInput = document.getElementById('minh-input');
    els.btnSendMinh = document.getElementById('btn-send-minh');
    els.btnSkipChat = document.getElementById('btn-skip-chat');

    els.recapContainer = document.getElementById('recap-container');
    els.recapQuiz = document.getElementById('recap-quiz');
    els.cardsResult = document.getElementById('cards-result');
    els.cardReport = document.getElementById('card-report');
    els.cardSafety = document.getElementById('card-safety');
    els.cardGroup = document.getElementById('card-group');
    els.recapFooter = document.getElementById('recap-footer');
    els.btnReplay = document.getElementById('btn-replay');

    els.cueModal = document.getElementById('cue-zoom-modal');
    els.cueTitle = document.getElementById('cue-zoom-title');
    els.cueImg = document.getElementById('cue-zoom-img');
    els.cueDesc = document.getElementById('cue-zoom-desc');
    els.btnCloseCue = document.getElementById('btn-close-cue');

    // Educator Dashboard
    els.btnOpenEducator = document.getElementById('btn-open-educator');
    els.educatorModal = document.getElementById('educator-modal');
    els.educatorScoreBadge = document.getElementById('educator-score-badge');
    els.loListContainer = document.getElementById('lo-list-container');
    els.metricDuration = document.getElementById('metric-duration');
    els.metricHints = document.getElementById('metric-hints');
    els.metricStatus = document.getElementById('metric-status');
    els.btnExportTelemetry = document.getElementById('btn-export-telemetry');
    els.btnCloseEducator = document.getElementById('btn-close-educator');

    els.hotspotCrack = document.getElementById('hotspot-crack');
    els.hotspotTree = document.getElementById('hotspot-tree');
    els.hotspotStream = document.getElementById('hotspot-stream');
  }

  // Audio helper using Web Audio API synth if audio.js is not loaded
  function playClickSound() {
    if (!soundEnabled) return;
    try {
      const ctx = window.AudioContext ? new (window.AudioContext || window.webkitAudioContext)() : null;
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch (_) {}
  }

  function playAlertSound() {
    if (!soundEnabled) return;
    try {
      const ctx = window.AudioContext ? new (window.AudioContext || window.webkitAudioContext)() : null;
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(330, ctx.currentTime);
      osc.frequency.setValueAtTime(495, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch (_) {}
  }

  // Reset & track idle timer for teacher hint (20s & 40s)
  function resetIdleTimer() {
    if (idleTimer) clearTimeout(idleTimer);
    if (els.btnHelp) els.btnHelp.classList.remove('pulse-help');

    idleTimer = setTimeout(() => {
      if (els.btnHelp) els.btnHelp.classList.add('pulse-help');
      if (engine) {
        const state = engine.getState();
        const stageDef = scenarioConfig.stages.find(s => s.id === state.stage);
        if (stageDef && stageDef.decision_id) {
          engine.dispatch({ type: 'HINT_TIMEOUT', decision_id: stageDef.decision_id });
          if (telemetry) {
            telemetry.logEvent({
              event_id: 'hint-' + stageDef.decision_id + '-' + Date.now(),
              type: 'hint_shown',
              decision_id: stageDef.decision_id,
              stage: state.stage
            });
          }
        }
      }
    }, 20000);
  }

  const routeAnchors = [
    [0.74, 0.86],
    [0.44, 0.82],
    [0.25, 0.74],
    [0.17, 0.61],
    [0.25, 0.49],
    [0.36, 0.42]
  ];

  const mixPoint = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // Round the walking turns while keeping each waypoint on the painted track.
  const routePath = routeAnchors.flatMap((point, index) => {
    if (index === 0 || index === routeAnchors.length - 1) return [point];
    const incoming = mixPoint(point, routeAnchors[index - 1], .17);
    const outgoing = mixPoint(point, routeAnchors[index + 1], .17);
    return Array.from({ length: 5 }, (_, step) => {
      const t = step / 4;
      return mixPoint(mixPoint(incoming, point, t), mixPoint(point, outgoing, t), t);
    });
  });
  const routeLengths = routePath.reduce((lengths, point, index) => {
    const before = routePath[index - 1];
    if (before) lengths.push(lengths[index - 1] + Math.hypot((point[0] - before[0]) * 16 / 9, point[1] - before[1]));
    return lengths;
  }, [0]);
  const routeLength = routeLengths.at(-1);

  function positionOnRoute(distance) {
    const after = routeLengths.findIndex(length => length > distance);
    const index = after < 0 ? routePath.length - 1 : Math.max(1, after);
    const min = routeLengths[index - 1], max = routeLengths[index];
    const before = routePath[index - 1], point = routePath[index];
    const [x, y] = mixPoint(before, point, (Math.min(distance, routeLength) - min) / (max - min));
    return { x, y, facing: point[0] < before[0] ? 'left' : 'right' };
  }

  function drawRoutePath(anchors) {
    if (!els.routeCanvas) return;
    const ctx = els.routeCanvas.getContext('2d');
    if (!ctx) return;
    const w = els.routeCanvas.width;
    const h = els.routeCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const pts = (anchors || routeAnchors).map(([x, y]) => ({ x: x * w, y: y * h }));
    if (pts.length < 2) return;

    ctx.beginPath();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.moveTo(routePath[0][0] * w, routePath[0][1] * h);
    for (const [x, y] of routePath.slice(1)) ctx.lineTo(x * w, y * h);
    ctx.setLineDash([]);
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#2a342de0';
    ctx.stroke();
    ctx.setLineDash([18, 12]);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#f2db9c';
    ctx.stroke();

    pts.forEach((pt, idx) => {
      ctx.beginPath();
      ctx.setLineDash([]);
      ctx.arc(pt.x, pt.y, idx === pts.length - 1 ? 14 : 9, 0, Math.PI * 2);
      ctx.fillStyle = '#f2db9c';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#2A4A3A';
      ctx.stroke();
    });
  }

  function routeActors() {
    return [
      [els.charAn, 'boy', 0, .007],
      [els.charMinh, 'minh', -.105, .015],
      [els.charTeacher, 'teacher', .09, -.009]
    ].map(([element, id, spacing, lane]) => ({ element, id, spacing, lane, gait: window.SceneCharacters.createGait(id) }));
  }

  function placeRouteParty(actors, progress, travel = 0, seconds = 0) {
    const characters = window.SceneCharacters;
    for (const actor of actors) {
      const { x, y, facing } = positionOnRoute(progress + actor.spacing);
      const position = { x: x * 100, y: (y + actor.lane) * 100 };
      characters.placeActor(actor.element, 'after_route', actor.id, position);
      actor.element.dataset.facing = facing;
      characters.advanceGait(actor.gait, travel * 100, characters.heightAt('after_route', actor.id, position.y), seconds);
      characters.renderWalker(actor.element.querySelector('img'), actor.id, actor.gait);
      if (travel > 0 && actor.id === 'boy') window.MobileViewport?.sceneCamera(document.getElementById('stage-canvas'))?.follow(x);
    }
  }

  function animatePartyRoute(onFinish) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onFinish();
      return;
    }
    const actors = routeActors();
    let start, previousTime, previousDistance = 0;
    function frame(now) {
      start ??= now;
      const seconds = Math.min(.05, (now - (previousTime ?? now)) / 1000);
      const t = Math.min(1, (now - start) / 3150);
      const progress = (routeLength - .09) * t * t * (3 - 2 * t);
      placeRouteParty(actors, progress, progress - previousDistance, seconds);
      previousTime = now;
      previousDistance = progress;
      if (t < 1) requestAnimationFrame(frame);
      else onFinish();
    }
    requestAnimationFrame(frame);
  }

  // Update View & Character Positions
  function setView(viewName, showCues = viewName === 'school') {
    if (!els.bgLayer) return;
    if (els.charactersLayer.dataset.view !== viewName) {
      window.MobileViewport?.sceneCamera(document.getElementById('stage-canvas'))?.focusAt(viewName === 'route' ? .74 : .41);
    }
    els.charactersLayer.dataset.view = viewName;
    if (els.hotspotsLayer) els.hotspotsLayer.hidden = !showCues;
    if (viewName !== 'route') {
      const positions = viewName === 'school' ? [[37, 84], [47, 82], [58, 81]] : [[43, 84], [50, 83], [57, 81]];
      for (const [index, actor] of routeActors().entries()) {
        const [x, y] = positions[index];
        delete actor.element.dataset.facing;
        window.SceneCharacters.placeActor(actor.element, 'after_' + viewName, actor.id, { x, y });
        window.SceneCharacters.renderWalker(actor.element.querySelector('img'), actor.id, actor.gait);
      }
    }

    if (viewName === 'school') {
      els.bgLayer.style.backgroundImage = `url('${sceneUrl('assets/sau-con-mua/backgrounds/bg_school.webp')}')`;
      if (els.routeLayer) els.routeLayer.classList.add('hidden');
      if (els.roadblockMarker) els.roadblockMarker.classList.add('hidden');
    } else if (viewName === 'route') {
      els.bgLayer.style.backgroundImage = `url('${sceneUrl('assets/sau-con-mua/backgrounds/bg_route.webp')}')`;
      if (els.routeLayer) {
        els.routeLayer.classList.remove('hidden');
        drawRoutePath(routeAnchors);
      }
      const actors = routeActors();
      for (const actor of actors) window.SceneCharacters.preloadWalk(actor.id);
      placeRouteParty(actors, 0);
    } else if (viewName === 'assembly') {
      els.bgLayer.style.backgroundImage = `url('${sceneUrl('assets/sau-con-mua/backgrounds/bg_assembly.webp')}')`;
      if (els.routeLayer) els.routeLayer.classList.add('hidden');
      if (els.roadblockMarker) els.roadblockMarker.classList.add('hidden');
    }
  }

  function updateSpeakerPortrait(charId, emotion) {
    if (!els.speakerAvatar) return;
    const cast = window.SceneCharacters.cast;
    const character = cast[charId === 'an' ? 'boy' : charId] || cast.teacher;
    els.speakerAvatar.src = character.portrait;
    els.speakerAvatar.dataset.emotion = emotion || 'neutral';
  }

  function renderDialogue(speaker, text, charId, emotion) {
    if (els.speakerName) els.speakerName.textContent = speaker;
    if (els.speechText) els.speechText.textContent = text;
    updateSpeakerPortrait(charId, emotion);
  }

  function renderChoices(choices) {
    if (!els.choiceButtons) return;
    els.choiceButtons.innerHTML = '';

    (choices || []).forEach(choice => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.dataset.choice = choice.id;
      btn.textContent = choice.label;
      const select = choice.onSelect || (() => handleChoiceClick(choice));
      btn.onclick = () => {
        playClickSound();
        resetIdleTimer();
        select();
      };
      els.choiceButtons.appendChild(btn);
    });
  }

  function handleChoiceClick(choice) {
    const prevState = engine.getState();
    const currentStageDef = scenarioConfig.stages.find(s => s.id === prevState.stage) || {};
    const decisionId = currentStageDef.decision_id || (prevState.stage === 'S2_HELP' ? 'D2' : null);

    // Telemetry log choice
    if (telemetry && decisionId) {
      const attempt = (prevState.attempts_by_decision[decisionId] || 0) + 1;
      const hasSupport = prevState.support_by_decision[decisionId] === true;
      telemetry.logEvent({
        event_id: 'choice-' + decisionId + '-' + attempt + '-' + Date.now(),
        type: 'choice_selected',
        decision_id: decisionId,
        stage: prevState.stage,
        payload: {
          choice_id: choice.id,
          attempt,
          support_before_choice: hasSupport ? 'hint' : 'none'
        }
      });
    }

    if (choice.id === 'open_minh_chat') {
      openMinhChatModal();
      return;
    }

    if (choice.id === 'guided_route') {
      if (els.choiceButtons) {
        els.choiceButtons.innerHTML = '<p class="route-walk-status" role="status">Đang di chuyển…</p>';
      }
      animatePartyRoute(() => {
        engine.dispatch({ type: 'CHOOSE', choice_id: 'guided_route' });
        renderCurrentState();
      });
      return;
    }

    if (choice.id === 'closed_shortcut') {
      if (els.roadblockMarker) els.roadblockMarker.classList.remove('hidden');
      playAlertSound();
      engine.dispatch({ type: 'CHOOSE', choice_id: 'closed_shortcut' });
      renderDialogue('Cô Thảo', 'Lối tắt ven sườn dốc đã bị đóng do nguy cơ sạt trượt đất! Các em theo lối cô hướng dẫn nhé.', 'teacher', 'serious');
      return;
    }

    const res = engine.dispatch({ type: 'CHOOSE', choice_id: choice.id });

    if (res.movement === 'blocked') {
      playAlertSound();
      renderDialogue('Cô Thảo', res.feedback || 'Khu vực đó nguy hiểm. Chúng ta cần ở cùng nhóm và tuân theo hướng dẫn!', 'teacher', 'serious');
      return;
    }

    if (choice.id === 'need_help_describing' || choice.id === 'unsure' || res.next_stage === 'S2_HELP') {
      openS2HelpModal();
      return;
    }

    renderCurrentState();
  }

  // Open S2_HELP modal with picture cards
  function openS2HelpModal() {
    if (!els.helpModal || !els.helpPictures) return;
    els.helpPictures.innerHTML = '';

    const cues = [
      { id: 'ground_crack', label: 'Vệt nứt đất ngoài hàng rào', img: 'assets/sau-con-mua/cues/cue_crack.webp' },
      { id: 'tilted_tree', label: 'Cây ven sườn dốc bị nghiêng', img: 'assets/sau-con-mua/cues/cue_tree.webp' },
      { id: 'muddy_stream', label: 'Dòng nước suối đỏ quánh phù sa', img: 'assets/sau-con-mua/cues/cue_stream.webp' }
    ];

    cues.forEach(cue => {
      const card = document.createElement('div');
      card.className = 'cue-card';
      card.innerHTML = `
        <img src="${bgUrl(cue.img)}" alt="${cue.label}">
        <span>${cue.label}</span>
      `;
      card.onclick = () => {
        playClickSound();
        if (telemetry) {
          telemetry.logEvent({
            event_id: 's2-help-cue-' + cue.id + '-' + Date.now(),
            type: 'choice_selected',
            decision_id: 'D2',
            stage: 'S2_HELP',
            payload: { choice_id: cue.id, attempt: 2, support_before_choice: 'hint' }
          });
        }
        engine.dispatch({ type: 'CHOOSE', choice_id: cue.id });
        els.helpModal.classList.add('hidden');
        renderCurrentState();
      };
      els.helpPictures.appendChild(card);
    });

    els.btnHelpUnsure.onclick = () => {
      playClickSound();
      if (telemetry) {
        telemetry.logEvent({
          event_id: 's2-help-unsure-' + Date.now(),
          type: 'choice_selected',
          decision_id: 'D2',
          stage: 'S2_HELP',
          payload: { choice_id: 'still_unsure', attempt: 2, support_before_choice: 'hint' }
        });
      }
      engine.dispatch({ type: 'CHOOSE', choice_id: 'still_unsure' });
      els.helpModal.classList.add('hidden');
      renderCurrentState();
    };

    els.helpModal.classList.remove('hidden');
  }

  // Open Minh Chat Modal (D3)
  function openMinhChatModal() {
    if (!els.minhModal) return;
    minhChatTurns = 0;
    if (els.minhChatLog) {
      els.minhChatLog.innerHTML = `
        <div class="chat-msg npc-msg"><strong>Minh:</strong> Tớ để quên bức tranh ở chỗ cũ rồi. Tớ muốn quay lại lấy quá...</div>
      `;
    }
    if (els.minhInput) {
      els.minhInput.disabled = false;
      els.minhInput.value = '';
    }
    if (els.btnSendMinh) els.btnSendMinh.disabled = false;

    els.btnSkipChat.onclick = () => {
      playClickSound();
      engine.dispatch({ type: 'CHOOSE', choice_id: 'continue_with_teacher' });
      els.minhModal.classList.add('hidden');
      renderCurrentState();
    };

    els.btnSendMinh.onclick = sendMinhMessage;
    els.minhInput.onkeydown = (e) => {
      if (e.key === 'Enter') sendMinhMessage();
    };

    els.minhModal.classList.remove('hidden');
  }

  async function sendMinhMessage() {
    if (!els.minhInput) return;
    const text = els.minhInput.value.trim();
    if (!text) return;

    // Append Player msg
    const playerMsgDiv = document.createElement('div');
    playerMsgDiv.className = 'chat-msg player-msg';
    playerMsgDiv.innerHTML = `<strong>Em:</strong> ${text}`;
    els.minhChatLog.appendChild(playerMsgDiv);
    els.minhInput.value = '';

    minhChatTurns++;
    playClickSound();

    let replyText = 'Ừ, tớ sẽ đi cùng cô và các bạn.';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    try {
      const state = engine.getState();
      const res = await fetch(window.OngdiaApi.url('/api/sau-con-mua/npc-reply'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          request_id: 'chat-' + Date.now(),
          stage_revision: state.stage_revision,
          player_text: text
        })
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data.reply_text) replyText = data.reply_text;
      } else {
        throw new Error('Response not ok: ' + res.status);
      }
    } catch (_) {
      clearTimeout(timeoutId);
      const fallback = (typeof window !== 'undefined' && window.OfflineFallback) || (typeof global !== 'undefined' && global.OfflineFallback);
      if (fallback && typeof fallback.classifyNpc === 'function') {
        const classified = fallback.classifyNpc(text);
        if (classified && classified.reply_text) {
          replyText = classified.reply_text;
        } else if (classified && classified.intent === 'cooperate_safety') {
          replyText = 'Cảm ơn bạn... Bạn nói đúng, mẹ chỉ cần mình bình an trở về. Mình sẽ không tiếc bức tranh nữa, mình đi cùng các bạn!';
        }
      }
    }

    const npcMsgDiv = document.createElement('div');
    npcMsgDiv.className = 'chat-msg npc-msg';
    npcMsgDiv.innerHTML = `<strong>Minh:</strong> ${replyText}`;
    els.minhChatLog.appendChild(npcMsgDiv);
    els.minhChatLog.scrollTop = els.minhChatLog.scrollHeight;

    if (minhChatTurns >= 2) {
      els.minhInput.disabled = true;
      els.btnSendMinh.disabled = true;
      const alertDiv = document.createElement('div');
      alertDiv.className = 'chat-msg notice-msg';
      alertDiv.innerHTML = `<em>Minh đã lắng nghe em và đồng ý sơ tán. Hãy bấm "Đi cùng cô ngay"!</em>`;
      els.minhChatLog.appendChild(alertDiv);
      els.minhChatLog.scrollTop = els.minhChatLog.scrollHeight;
    }
  }

  // Open S5 Recap Modal & Quiz
  function startRecapScreen() {
    if (!els.recapContainer) return;
    currentRecapIndex = 0;
    els.recapContainer.classList.remove('hidden');
    if (els.cardsResult) els.cardsResult.classList.add('hidden');
    if (els.recapFooter) els.recapFooter.classList.add('hidden');
    renderRecapQuestion();
  }

  function renderRecapQuestion() {
    if (!scenarioConfig.recap || currentRecapIndex >= scenarioConfig.recap.length) {
      finishRecap();
      return;
    }

    const r = scenarioConfig.recap[currentRecapIndex];
    els.recapQuiz.innerHTML = `
      <div class="recap-question">
        <span class="q-tag">Câu hỏi ôn tập ${currentRecapIndex + 1}/${scenarioConfig.recap.length}</span>
        <p class="q-title">${r.question}</p>
        <div class="q-choices" id="recap-choices-box"></div>
      </div>
    `;

    const box = document.getElementById('recap-choices-box');
    (r.choices || []).forEach(choice => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = choice.label;
      btn.onclick = () => {
        playClickSound();
        engine.dispatch({ type: 'RECAP_ANSWER', recap_id: r.id, recap_choice_id: choice.id });
        currentRecapIndex++;
        renderRecapQuestion();
      };
      box.appendChild(btn);
    });
  }

  function finishRecap() {
    els.recapQuiz.innerHTML = `<h3 class="congrats-text">🎉 Chúc mừng em đã hoàn thành xuất sắc đợt diễn tập sơ tán an toàn!</h3>`;
    if (telemetry) {
      telemetry.logEvent({
        event_id: 'session-finish-' + Date.now(),
        type: 'session_completed',
        payload: {}
      });
    }

    const rubric = (telemetry && window.evaluateRubric) 
      ? window.evaluateRubric(telemetry.getEvents()) 
      : { totalScore: 8, childCards: { tell_adult: true, safety_first: true, stay_with_group: true } };

    if (els.cardsResult) {
      els.cardsResult.classList.remove('hidden');
      if (els.cardReport) els.cardReport.style.opacity = rubric.childCards.tell_adult ? '1' : '0.5';
      if (els.cardSafety) els.cardSafety.style.opacity = rubric.childCards.safety_first ? '1' : '0.5';
      if (els.cardGroup) els.cardGroup.style.opacity = rubric.childCards.stay_with_group ? '1' : '0.5';
    }

    if (els.recapFooter) {
      els.recapFooter.classList.remove('hidden');
    }

    if (els.btnReplay) {
      els.btnReplay.onclick = () => {
        playClickSound();
        engine.dispatch({ type: 'REPLAY' });
        els.recapContainer.classList.add('hidden');
        renderCurrentState();
      };
    }

    if (els.btnOpenEducator) {
      els.btnOpenEducator.onclick = () => {
        playClickSound();
        openEducatorDashboard();
      };
    }
  }

  function openEducatorDashboard() {
    if (!els.educatorModal) return;
    const events = telemetry ? telemetry.getEvents() : [];
    const report = window.generateEducatorReport 
      ? window.generateEducatorReport(events) 
      : { summaryScore: '8/8', totalDurationMs: 0, hintsCount: 0, status: 'completed', objectives: {} };

    if (els.educatorScoreBadge) els.educatorScoreBadge.textContent = report.summaryScore;
    if (els.metricDuration) els.metricDuration.textContent = Math.round(report.totalDurationMs / 1000) + ' giây';
    if (els.metricHints) els.metricHints.textContent = report.hintsCount;
    if (els.metricStatus) els.metricStatus.textContent = report.status === 'completed' ? 'Hoàn thành' : 'Chưa xong';

    if (els.loListContainer) {
      els.loListContainer.innerHTML = '';
      Object.values(report.objectives || {}).forEach(obj => {
        const item = document.createElement('div');
        item.className = 'lo-item';
        item.innerHTML = `
          <span class="lo-status-icon">${obj.achieved ? '✅' : '⚠️'}</span>
          <div class="lo-text">
            <p class="lo-title">${obj.title}</p>
            <p class="lo-details">${obj.details}</p>
          </div>
        `;
        els.loListContainer.appendChild(item);
      });
    }

    if (els.btnExportTelemetry) {
      els.btnExportTelemetry.onclick = () => {
        playClickSound();
        const jsonStr = JSON.stringify(report, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `telemetry-report-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      };
    }

    if (els.btnCloseEducator) {
      els.btnCloseEducator.onclick = () => {
        playClickSound();
        els.educatorModal.classList.add('hidden');
      };
    }

    els.educatorModal.classList.remove('hidden');
  }

  // Open Cue Zoom Modal
  function showCueZoom(title, imgUrl, desc, cueId) {
    if (!els.cueModal) return;
    els.cueTitle.textContent = title;
    els.cueImg.src = bgUrl(imgUrl);
    els.cueDesc.textContent = desc;
    els.cueModal.classList.remove('hidden');

    if (engine && cueId) {
      engine.dispatch({ type: 'VIEW_CUE', cue_id: cueId });
      if (telemetry) {
        telemetry.logEvent({
          event_id: 'view-cue-' + cueId + '-' + Date.now(),
          type: 'cue_viewed',
          cue_id: cueId,
          stage: engine.getState().stage
        });
      }
    }
  }

  function setupHotspots() {
    if (els.hotspotCrack) {
      els.hotspotCrack.onclick = () => {
        playClickSound();
        showCueZoom(
          'Vết nứt trên lối đất ngoài hàng rào',
          'assets/sau-con-mua/cues/cue_crack.webp',
          'Mặt đất ẩm ướt xuất hiện các vết nứt nẻ kéo dài. Đây là dấu hiệu cảnh báo đất ngậm no nước và có nguy cơ sạt trượt!',
          'ground_crack'
        );
      };
    }

    if (els.hotspotTree) {
      els.hotspotTree.onclick = () => {
        playClickSound();
        showCueZoom(
          'Cây ven sườn dốc bị nghiêng bất thường',
          'assets/sau-con-mua/cues/cue_tree.webp',
          'Thân cây trên sườn đất bị nghiêng ngả do lớp đất bên dưới bị xê dịch. Cần tránh xa sườn dốc ngay!',
          'tilted_tree'
        );
      };
    }

    if (els.hotspotStream) {
      els.hotspotStream.onclick = () => {
        playClickSound();
        showCueZoom(
          'Dòng suối đỏ đục ngầu cuộn xiết',
          'assets/sau-con-mua/cues/cue_stream.webp',
          'Nước suối đổi màu đục ngầu đỏ quánh bùn đất và cuộn sóng mạnh. Đây là tín hiệu lũ bùn đá hoặc sạt lở từ thượng nguồn đang tràn xuống!',
          'muddy_stream'
        );
      };
    }

    if (els.btnCloseCue) {
      els.btnCloseCue.onclick = () => {
        playClickSound();
        els.cueModal.classList.add('hidden');
      };
    }
  }

  function setupHeaderControls() {
    if (els.btnSound) {
      els.btnSound.onclick = () => {
        soundEnabled = !soundEnabled;
        els.btnSound.setAttribute('aria-pressed', String(soundEnabled));
        document.getElementById('sound-icon').textContent = soundEnabled ? '🔊' : '🔇';
        document.getElementById('sound-label').textContent = soundEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt';
        if (ambientEngine) ambientEngine.toggle(soundEnabled);
      };
    }

    if (els.btnHelp) {
      els.btnHelp.onclick = () => {
        playClickSound();
        const state = engine.getState();
        if (state.stage === 'S1') {
          renderDialogue('Cô Thảo', 'Cô đang ở đây cùng các em. Nếu thấy đất nứt hay điều gì bất thường ngoài hàng rào, em hãy nói ngay cho cô biết nhé!');
        } else if (state.stage === 'S2') {
          openS2HelpModal();
        } else if (state.stage === 'S3') {
          renderDialogue('Cô Thảo', 'Đồ vật có thể tìm lại sau, an toàn của các em là trên hết. Hãy cùng cô nhắc bạn Minh đi theo đoàn nhé!');
        } else if (state.stage === 'S4') {
          renderDialogue('Cô Thảo', 'Em hãy đi theo lối mòn chính cô chỉ dẫn, tránh các lối tắt ven mép dốc đã bị đóng nhé!');
        }
      };
    }
  }

  let introInterval = null;
  let introTimer = null;

  function playCinematicIntro(onComplete) {
    if (!els.cinematicIntro) {
      if (onComplete) onComplete();
      return;
    }

    els.cinematicIntro.classList.remove('hidden');
    const shots = [
      document.getElementById('intro-shot-1'),
      document.getElementById('intro-shot-2'),
      document.getElementById('intro-shot-3')
    ];
    const captions = [
      'Mưa đã kéo dài nhiều giờ...',
      'Bạn An và bạn Minh đang tập hợp cùng cô Thảo ở sân trường.',
      'Hôm nay, cả lớp cùng cô tập cách quan sát và sơ tán an toàn nhé!'
    ];

    let currentShot = 0;
    let elapsed = 0;
    const totalDuration = 12000; // 12 seconds
    const intervalMs = 100;

    function showShot(idx) {
      shots.forEach((s, i) => {
        if (s) {
          if (i === idx) s.classList.add('shot-active');
          else s.classList.remove('shot-active');
        }
      });
      if (els.introCaption) els.introCaption.textContent = captions[idx] || captions[0];
    }

    showShot(0);

    const finishIntro = () => {
      clearInterval(introInterval);
      clearTimeout(introTimer);
      if (els.cinematicIntro) els.cinematicIntro.classList.add('hidden');
      if (onComplete) onComplete();
    };

    if (els.btnSkipIntro) {
      els.btnSkipIntro.onclick = () => {
        playClickSound();
        finishIntro();
      };
    }

    introInterval = setInterval(() => {
      elapsed += intervalMs;
      if (els.introProgressBar) {
        els.introProgressBar.style.width = Math.min(100, (elapsed / totalDuration) * 100) + '%';
      }
      const newShot = Math.min(2, Math.floor((elapsed / totalDuration) * 3));
      if (newShot !== currentShot) {
        currentShot = newShot;
        showShot(currentShot);
      }
      if (elapsed >= totalDuration) {
        finishIntro();
      }
    }, intervalMs);
  }

  // Render the current state based on Engine
  function renderCurrentState() {
    resetIdleTimer();
    const state = engine.getState();
    const stageId = state.stage;

    if (telemetry) {
      telemetry.logEvent({
        event_id: 'enter-' + stageId + '-' + state.stage_revision,
        type: 'stage_entered',
        stage: stageId
      });
    }

    if (stageId === 'S0') {
      setView('school', false);
      renderDialogue('Giới thiệu', 'Mưa lớn đã kéo dài nhiều giờ. Bạn An và bạn Minh đang đứng đợi cùng cô Thảo.');
      const start = () => {
        engine.dispatch({ type: 'START' });
        renderCurrentState();
      };
      renderChoices([
        { id: 'start_game', label: 'Bắt đầu', onSelect: start },
        { id: 'play_intro', label: 'Xem giới thiệu', onSelect: () => playCinematicIntro(start) }
      ]);
      return;
    }

    if (stageId === 'S1') {
      setView('school');
      renderDialogue('Cô Thảo', 'Mưa đã kéo dài. Các em ở cùng cô nhé. Có điều gì làm em lo, hãy nói với cô!', 'teacher', 'neutral');
      renderChoices([
        { id: 'report_teacher', label: 'Báo cô Thảo' },
        { id: 'approach_cue', label: 'Đi gần hơn để xem' },
        { id: 'wait_for_friend', label: 'Chờ bạn xem trước' }
      ]);
      return;
    }

    if (stageId === 'S2') {
      setView('school');
      renderDialogue('Cô Thảo', 'Em thấy điều gì, ở đâu?', 'teacher', 'encouraging');
      renderChoices([
        { id: 'describe_crack', label: 'Có vệt nứt trên lối đất ngoài hàng rào.' },
        { id: 'need_help_describing', label: 'Em chưa biết nói thế nào.' },
        { id: 'unsure', label: 'Em không chắc.' }
      ]);
      return;
    }

    if (stageId === 'S2_HELP') {
      setView('school');
      openS2HelpModal();
      return;
    }

    if (stageId === 'S3') {
      setView('route');
      renderDialogue('Bạn Minh', 'Tớ để quên bức tranh ở chỗ cũ. Tớ muốn quay lại lấy.', 'minh', 'worried');
      renderChoices([
        { id: 'continue_with_teacher', label: 'Mình đi cùng cô trước nhé' },
        { id: 'ask_teacher', label: 'Nhờ cô giúp Minh' },
        { id: 'return_for_drawing', label: 'Cùng Minh quay lại' },
        { id: 'open_minh_chat', label: '💬 Nhắn tin khuyên Minh' }
      ]);
      return;
    }

    if (stageId === 'S4') {
      setView('route');
      renderDialogue('Cô Thảo', 'Cô vừa nhận hướng dẫn. Các em chú ý di chuyển theo lối an toàn cô chỉ dẫn nhé.', 'teacher', 'neutral');
      renderChoices([
        { id: 'guided_route', label: 'Đi theo lối cô chỉ' },
        { id: 'closed_shortcut', label: 'Chọn lối tắt đã đóng' }
      ]);
      return;
    }

    if (stageId === 'S5' || stageId === 'END') {
      setView('assembly');
      renderDialogue('Cô Thảo', 'Cả nhóm đã đến điểm tập kết an toàn trên đỉnh đồi. Các em tiếp tục ở cùng cô nhé!', 'teacher', 'encouraging');
      renderChoices([
        { id: 'open_recap', label: 'Ôn tập kiến thức & Xem thành tích ⭐' }
      ]);
      const btn = els.choiceButtons.querySelector('.choice-btn');
      if (btn) {
        btn.onclick = () => {
          playClickSound();
          startRecapScreen();
        };
      }
      return;
    }
  }

  async function init() {
    initElements();
    setupHotspots();
    setupHeaderControls();

    // Load Scenario Config
    try {
      let res = await fetch('data/sau-con-mua/scenario.json');
      if (!res.ok) res = await fetch('/plan/sau-con-mua/content/scenario.json');
      scenarioConfig = await res.json();
    } catch (_) {
      // Fallback if running from custom file scheme
      scenarioConfig = window.__SCENARIO_CONFIG__ || {};
    }

    if (window.SauConMuaLoader && scenarioConfig.id) {
      scenarioConfig = window.SauConMuaLoader.loadAndValidateScenario(scenarioConfig);
    }

    if (window.SauConMuaEngine && scenarioConfig.stages) {
      engine = new window.SauConMuaEngine(scenarioConfig);
    }

    if (window.TelemetryLogger) {
      telemetry = new window.TelemetryLogger('session-' + Date.now());
    }

    if (window.ProceduralStormAmbient) {
      ambientEngine = new window.ProceduralStormAmbient();
    }

    renderCurrentState();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
