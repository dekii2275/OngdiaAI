(() => {
  'use strict';

  const D = window.Chapter04;
  const P = window.Chapter04Puzzles;
  const R = window.RadioAI;
  const audio = window.SceneAudio ? new window.SceneAudio() : null;
  const $ = (id) => document.getElementById(id);
  const KEY = 'ongdia.chapter04.v1';

  let s = D.initial();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw) s = D.restore(raw);
  } catch (_) {}

  let queue = [];
  let afterDialogue = null;
  const portraits = {
    'Bạn': 'ban',
    'Duyên': 'duyen',
    'Thảo': 'thao',
    'Mạnh': 'manh',
    'Minh': 'minh',
    'Minh Anh': 'minh-anh'
  };

  const sceneIntros = {
    village_outskirts: [
      ['Cô Thảo', 'Bùn đã lấp ngõ. Đợi bác Mạnh chỉ lối tới trạm sơ tán nhé.']
    ],
    isolation_post: [
      ['Minh', 'Mình muốn quay lại lấy bức tranh vẽ tặng mẹ.']
    ],
    bamboo_bridge: [
      ['Bác Mạnh', 'Dừng ở đây. Tay vịn cầu đã lỏng, nước đang chảy xiết.']
    ],
    safe_ascent: [
      ['Duyên', 'Đèn nhà văn hóa kia rồi! Cả nhóm sắp tới nơi.']
    ]
  };

  function triggerBridgeSway(duration = 700) {
    const stage = $('stage');
    if (!stage) return;
    if (window.FxQuality && !window.FxQuality.allowShake()) return;
    stage.classList.add('bridge-sway');
    setTimeout(() => stage.classList.remove('bridge-sway'), duration);
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
      $('save').textContent = 'ĐÃ LƯU HÀNH TRÌNH';
    } catch (_) {
      $('save').textContent = 'KHÔNG THỂ LƯU';
    }
  }

  function objective() {
    if (s.complete) return 'Chương 04 hoàn thành. Đã đưa bạn Minh lên dốc an toàn!';
    if (s.scene === 'village_outskirts') {
      return s.solved.includes('village_outskirts')
        ? 'Tiến vào trạm sơ tán xóm tìm bạn Minh.'
        : 'Chọn cách đi tới trạm khi ngõ bị bùn lấp.';
    }
    if (s.scene === 'isolation_post') {
      if (!s.minhSaved) {
        return 'Nói chuyện với Minh hoặc nhờ cô Thảo giúp.';
      }
      return 'Cùng Minh đi theo cô Thảo.';
    }
    if (s.scene === 'bamboo_bridge') {
      return s.solved.includes('bamboo_bridge')
        ? 'Cùng Minh lên dốc theo lối được chỉ.'
        : 'Báo cô khi thấy cầu tre có dấu hiệu hư hỏng.';
    }
    if (s.scene === 'safe_ascent') {
      return s.solved.includes('safe_ascent')
        ? 'Cả đoàn tiến vào Đỉnh Đồi An Toàn (Chương 05).'
        : 'Sắp xếp đội hình bọc lót bảo vệ nhau leo dốc.';
    }
    return 'Di chuyển an toàn theo hướng dẫn.';
  }

  function render() {
    const scene = D.scenes[s.scene];
    if (!scene) return;

    $('spots').hidden = !s.started;
    $('scene-name').textContent = scene.name;
    $('landscape').style.backgroundImage = `url('${AssetPath.bg('assets/chapter04/' + scene.art + '.webp')}')`;
    AssetPath.prefetch((scene.links || []).filter(id => D.scenes[id]).map(id => AssetPath.bg('assets/chapter04/' + D.scenes[id].art + '.webp')));
    $('landscape').style.backgroundPosition = scene.position || 'center';
    $('objective').textContent = objective();
    $('progress').textContent = `${Object.keys(D.scenes).filter(id => s.solved.includes(id)).length}/4 nhiệm vụ`;

    const voiceBtn = $('voice-toggle');
    if (voiceBtn) {
      const voiceOn = !!window.VoiceTTS?.isEnabled?.();
      (voiceBtn.querySelector('.label') || voiceBtn).textContent = 'Giọng đọc: ' + (voiceOn ? 'bật' : 'tắt');
      voiceBtn.setAttribute('aria-pressed', voiceOn ? 'true' : 'false');
    }

    // Minh world sprite vs Party companion
    const minhWorld = $('minh-world');
    const partyMinh = $('party-minh');
    if (s.scene === 'isolation_post' && !s.minhSaved) {
      if (minhWorld) minhWorld.hidden = !s.started;
      if (partyMinh) partyMinh.hidden = true;
    } else {
      if (minhWorld) minhWorld.hidden = true;
      if (partyMinh) partyMinh.hidden = !s.minhSaved;
    }

    const nextSpot = {
      village_outskirts: D.canTravel(s, 'isolation_post') ? 'to-isolation_post' : 'puzzle-village_outskirts',
      isolation_post: D.canTravel(s, 'bamboo_bridge') ? 'to-bamboo_bridge' : 'chat-minh',
      bamboo_bridge: D.canTravel(s, 'safe_ascent') ? 'to-safe_ascent' : 'puzzle-bamboo_bridge',
      safe_ascent: s.solved.includes('safe_ascent') ? 'finish-ch04' : 'puzzle-safe_ascent'
    }[s.scene];
    $('spots').replaceChildren();
    for (const p of scene.spots) {
      const btn = document.createElement('button');
      const isExit = p.type === 'exit' || p.type === 'chapter_advance';
      btn.dataset.spot = p.id;
      btn.dataset.actionKind = p.type;
      if (p.id === nextSpot) btn.dataset.primary = 'true';
      if ((p.type === 'exit' && !D.canTravel(s, p.to)) || (p.type === 'chapter_advance' && !s.solved.includes('safe_ascent'))) {
        btn.dataset.locked = 'true';
      }
      const isSolved = s.clues.includes(p.id) || s.solved.includes(p.puzzle) || (p.type === 'minh_chat' && s.minhSaved);
      btn.className = 'spot ' + (isExit ? 'exit ' : '') + (isSolved ? 'seen' : '');
      btn.style.left = p.x + '%';
      btn.style.top = p.y + '%';
      btn.textContent = p.label;
      if (p.sub) {
        const sub = document.createElement('small');
        sub.textContent = p.sub;
        btn.appendChild(sub);
      }
      btn.onclick = () => onSpotClick(p);
      $('spots').appendChild(btn);
    }

    $('party').style.left = s.position.x + '%';
    $('party').style.top = s.position.y + '%';
    $('party').hidden = !s.started;
    $('scene-caption').hidden = !s.started;
    $('mission').hidden = !s.started;

    if (R && typeof R.setScene === 'function') {
      R.setScene(s.scene);
    }
  }

  function onSpotClick(p) {
    if (!$('dialogue').hidden || !$('modal').hidden) return;

    s.position.x = Math.max(15, Math.min(85, p.x));
    s.position.y = Math.max(75, Math.min(90, p.y + 12));
    render();

    if (p.type === 'clue') {
      if (!s.clues.includes(p.id)) {
        s.clues.push(p.id);
        save();
      }
      if (p.id === 'water_under_bridge' || p.id === 'bridge_handrail' || p.id === 'minh_trembling') {
        triggerBridgeSway(600);
      }
      speak([[p.speaker, p.text]]);
      return;
    }

    if (p.type === 'minh_chat') {
      openMinhAIChatModal();
      return;
    }

    if (p.type === 'puzzle') {
      if (p.puzzle === 'bamboo_bridge') {
        triggerBridgeSway(700);
        openBridgeDecision();
      } else {
        openPuzzleModal(p.puzzle);
      }
      return;
    }

    if (p.type === 'exit') {
      if (D.canTravel(s, p.to)) {
        s.scene = p.to;
        if (!s.visited.includes(p.to)) {
          s.visited.push(p.to);
          render();
          speak(sceneIntros[p.to] || [], p.to === 'isolation_post' && !s.minhSaved ? openMinhAIChatModal : undefined);
        } else {
          render();
        }
        if (p.to === 'bamboo_bridge') {
          triggerBridgeSway(800);
        }
        save();
      } else {
        if (s.scene === 'isolation_post' && !s.minhSaved) {
          speak([['Cô Thảo', 'Chúng ta không thể bỏ lại Minh! Hãy thuyết phục bạn ấy đặt tính mạng lên trên hết trước đã!']]);
        } else {
          speak([['Cô Thảo', 'Cần kiểm tra kỹ các điều kiện an toàn trước khi di chuyển!']]);
        }
      }
      return;
    }

    if (p.type === 'chapter_advance') {
      if (s.solved.includes('safe_ascent')) {
        showCompletionModal();
      } else {
        speak([['Bác Mạnh', 'Hãy hoàn thành sắp xếp đội hình an toàn trước khi lên đỉnh đồi!']]);
      }
      return;
    }
  }

  function openMinhAIChatModal() {
    const panel = $('panel');
    panel.innerHTML = `
      <div class="panel-top"><h2>Minh muốn quay lại lấy tranh</h2><button id="close-minh-chat" aria-label="Đóng">×</button></div>
      <p id="minh-bubble" role="status">“Bức tranh ấy mình vẽ tặng mẹ. Mình muốn quay lại lấy.”</p>
      <div class="short-choices">
        <button id="btn-quick-persuade">Tranh quý với cậu lắm. Mình đi cùng cô nhé.</button>
        <button id="btn-ask-thao">Nhờ cô Thảo nói chuyện với Minh.</button>
        <button id="btn-return-drawing">Mình quay lại tìm tranh cùng cậu.</button>
      </div>
      <details id="minh-free-answer">
        <summary>Nói theo cách của em</summary>
        <form id="minh-chat-form" class="short-choices">
          <label for="ai-chat-input">Em muốn nói gì với Minh?</label>
          <div class="voice-input-wrapper">
            <input id="ai-chat-input" maxlength="160" required>
            <button id="minh-mic" class="voice-mic-btn" type="button" aria-label="Nói với Minh">🎤</button>
          </div>
          <button id="btn-send-minh-ai" type="submit">Gửi lời nhắn</button>
        </form>
      </details>
      <button id="minh-continue" class="primary" hidden>Đi cùng Minh →</button>
    `;
    panel.scrollTop = 0;
    $('modal').hidden = false;
    const bubble = $('minh-bubble');
    const choices = panel.querySelector('.short-choices');
    const customAnswer = $('minh-free-answer');
    const next = $('minh-continue');
    window.VoiceInput?.attach({ input: $('ai-chat-input'), button: $('minh-mic'), lang: 'vi-VN' });
    let request;

    function confirm(reply) {
      request?.abort();
      s.minhSaved = true;
      if (!s.solved.includes('isolation_post')) s.solved.push('isolation_post');
      save();
      render();
      bubble.textContent = reply;
      choices.hidden = true;
      customAnswer.hidden = true;
      next.hidden = false;
      next.focus({ preventScroll: true });
      if (window.VoiceTTS?.isEnabled?.()) window.VoiceTTS.speak('Minh', reply);
    }

    $('close-minh-chat').onclick = () => { request?.abort(); $('modal').hidden = true; };
    $('btn-quick-persuade').onclick = () => confirm('“Cảm ơn cậu hiểu mình. Mình đi cùng cô.”');
    $('btn-ask-thao').onclick = () => confirm('“Cô Thảo nghe mình kể rồi. Mình sẽ đi cùng cô và các bạn.”');
    $('btn-return-drawing').onclick = () => {
      bubble.textContent = 'Đường về trường đã bị chia cắt. Em có thể an ủi Minh hoặc nhờ cô Thảo giúp.';
    };
    next.onclick = () => { $('modal').hidden = true; };

    $('minh-chat-form').onsubmit = async (event) => {
      event.preventDefault();
      const message = $('ai-chat-input').value.trim();
      const send = $('btn-send-minh-ai');
      if (!message || send.disabled) return;
      send.disabled = true;
      bubble.textContent = 'Minh đang đọc lời nhắn…';
      request = new AbortController();
      const timer = setTimeout(() => request.abort(), 5000);
      try {
        const response = await fetch(window.OngdiaApi.url('/api/radio/chat'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: request.signal,
          body: JSON.stringify({ channel: 'minh', playerName: 'Bạn', message, chapter: 4, scene: 'isolation_post' })
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        if (bubble.isConnected && !customAnswer.hidden && !$('modal').hidden) {
          bubble.textContent = data.reply_text || '“Cảm ơn cậu đã lắng nghe.”';
        }
      } catch (_) {
        if (bubble.isConnected && !customAnswer.hidden && !$('modal').hidden) {
          bubble.textContent = '“Mình muốn cô Thảo giúp.” Em có thể chọn một lời ở trên.';
        }
      } finally {
        clearTimeout(timer);
        send.disabled = false;
      }
    };
  }

  function openBridgeDecision() {
    const panel = $('panel');
    panel.innerHTML = `
      <div class="panel-top"><h2>Dừng trước cầu tre</h2><button id="close-bridge-decision" aria-label="Đóng">×</button></div>
      <p>Tay vịn đã lỏng. Nước đang chảy xiết bên dưới. Minh lo lắng nhìn cây cầu.</p>
      <div class="short-choices" id="bridge-choices">
        <button id="bridge-rush">Thử chạy nhanh qua cầu.</button>
        <button id="bridge-report">Báo cô Thảo và chờ chỉ dẫn.</button>
      </div>
      <p id="bridge-feedback" role="status"></p>
      <div class="short-choices" id="bridge-next" hidden>
        <button class="primary" id="bridge-detour">Đi cùng cô theo lối khác →</button>
        <button id="bridge-practice">Thử giữ thăng bằng trên đường khô</button>
      </div>
    `;
    $('modal').hidden = false;
    $('close-bridge-decision').onclick = () => { $('modal').hidden = true; };
    $('bridge-rush').onclick = () => {
      $('bridge-feedback').textContent = 'Cô Thảo giữ cả nhóm lại. Cầu đang hỏng và nước chảy xiết. Em muốn báo cho ai?';
    };
    $('bridge-report').onclick = () => {
      $('bridge-choices').hidden = true;
      $('bridge-feedback').textContent = '“Cả nhóm ở đây với cô. Bác Mạnh vừa báo có lối đường khô đã được kiểm tra.”';
      $('bridge-next').hidden = false;
      $('bridge-detour').focus({ preventScroll: true });
    };
    $('bridge-detour').onclick = completeDetour;
    $('bridge-practice').onclick = startDetourWalk;
  }

  function completeDetour() {
    if (!s.solved.includes('bamboo_bridge')) s.solved.push('bamboo_bridge');
    save();
    $('modal').hidden = true;
    render();
    speak([['Minh', 'Mình tới lối lên đồi rồi. Cảm ơn cậu đã đi cùng mình!']]);
  }

  function startDetourWalk() {
    const panel = $('panel');
    panel.innerHTML = `
      <div class="panel-top"><h2>Giữ nhịp trên đường khô</h2><button id="close-detour" aria-label="Đóng">×</button></div>
      <div class="detour-board">
        <p id="detour-instruction">Khi vạch nằm ở giữa, chạm <strong>Bước</strong>.</p>
        <div class="bridge-balance-bar" aria-hidden="true">
          <div class="bridge-balance-target"></div>
          <div id="bridge-balance-indicator" class="bridge-balance-indicator"></div>
        </div>
        <p id="detour-progress" role="status">0/3 bước cùng nhóm</p>
      </div>
      <div class="short-choices">
        <button id="detour-step" class="primary">Bước</button>
        <button id="detour-skip">Đi cùng cô →</button>
      </div>
    `;
    panel.scrollTop = 0;

    let steps = 0;
    let center = false;
    let frame;
    const start = performance.now();
    const marker = $('bridge-balance-indicator');
    const progress = $('detour-progress');
    const step = $('detour-step');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) $('detour-instruction').textContent = 'Chạm Bước để đi cùng nhóm.';

    function animate(now) {
      if (!step.isConnected || $('modal').hidden) return;
      const position = reducedMotion ? 50 : 50 + 32 * Math.sin((now - start) / 480);
      center = position >= 33 && position <= 67;
      marker.style.left = `${position}%`;
      marker.classList.toggle('in-range', center);
      if (!reducedMotion) frame = requestAnimationFrame(animate);
    }

    step.onclick = () => {
      if (center) {
        steps += 1;
        if (steps === 3) {
          cancelAnimationFrame(frame);
          completeDetour();
        } else progress.textContent = `${steps}/3 bước cùng nhóm`;
      } else {
        progress.textContent = `${steps}/3 bước · Đợi vạch vào giữa rồi thử lại.`;
      }
    };
    $('close-detour').onclick = () => { cancelAnimationFrame(frame); openBridgeDecision(); };
    $('detour-skip').onclick = () => { cancelAnimationFrame(frame); completeDetour(); };
    animate(start);
    step.focus({ preventScroll: true });
  }

  function speak(lines, done) {
    queue = lines.slice();
    afterDialogue = done || null;
    $('dialogue').hidden = false;
    advanceDialogue();
  }

  function advanceDialogue() {
    if (!queue.length) {
      $('dialogue').hidden = true;
      if (afterDialogue) {
        const fn = afterDialogue;
        afterDialogue = null;
        fn();
      }
      return;
    }
    const [speaker, text] = queue.shift();
    $('speaker').textContent = speaker;
    $('line').textContent = text;
    const pKey = portraits[speaker] || 'ban';
    $('portrait').src = `assets/characters/${pKey}/idle.webp`;
    $('portrait').alt = speaker;

    if (text.startsWith('[Bộ đàm') && audio) audio.play('radio');
    if (window.VoiceTTS?.isEnabled?.()) {
      window.VoiceTTS.speak(speaker, text);
    }
  }

  function openPuzzleModal(puzzleId) {
    const puzzle = P.puzzles[puzzleId];
    if (!puzzle) return;

    const panel = $('panel');
    panel.innerHTML = `
      <div class="panel-top">
        <small style="color:var(--gold);letter-spacing:1px">CÂU ĐỐ TÌNH HUỐNG THỰC ĐỊA</small>
        <button id="close-puzzle" style="padding:4px 10px">×</button>
      </div>
      <h2>${puzzle.title}</h2>
      <p>${puzzle.intro}</p>
      <details><summary>Gợi ý</summary><p>${puzzle.hint}</p></details>
      <div id="puzzle-body"></div>
      <p id="puzzle-feedback" role="status"></p>
      <div class="buttons">
        <button id="submit-puzzle" class="primary">Xác nhận câu trả lời ↵</button>
      </div>
    `;

    $('modal').hidden = false;
    $('close-puzzle').onclick = () => { $('modal').hidden = true; };

    const body = $('puzzle-body');
    let userState = null;

    if (puzzle.kind === 'sequence') {
      userState = [];
      body.innerHTML = `
        <ol class="puzzle-slots" id="slots">
          ${puzzle.answer.map(() => '<li>(Bấm thẻ bên dưới để xếp vào)</li>').join('')}
        </ol>
        <div class="puzzle-cards" id="cards">
          ${puzzle.options.map(([val, label]) => `<button type="button" class="card-btn" data-val="${val}">${label}</button>`).join('')}
        </div>
      `;

      const cards = body.querySelectorAll('.card-btn');
      cards.forEach((btn) => {
        btn.onclick = () => {
          const val = btn.dataset.val;
          if (userState.includes(val)) {
            userState = userState.filter((v) => v !== val);
            btn.style.opacity = '1';
          } else if (userState.length < puzzle.answer.length) {
            userState.push(val);
            btn.style.opacity = '0.4';
          }
          renderSequenceSlots(userState, puzzle);
        };
      });
    } else if (puzzle.kind === 'matching') {
      userState = {};
      body.innerHTML = puzzle.rows.map(([rId, rLabel]) => `
        <div class="match-row">
          <div><strong>${rLabel}</strong></div>
          <div>
            <select data-row="${rId}">
              <option value="">-- Chọn lý lẽ đối chiếu --</option>
              ${puzzle.options.map(([oVal, oText]) => `<option value="${oVal}">${oText}</option>`).join('')}
            </select>
          </div>
        </div>
      `).join('');

      body.querySelectorAll('select').forEach((sel) => {
        sel.onchange = (e) => {
          userState[e.target.dataset.row] = e.target.value;
        };
      });
    }

    $('submit-puzzle').onclick = () => {
      const fb = $('puzzle-feedback');
      if (puzzle.kind === 'sequence' && userState.length < puzzle.answer.length) {
        fb.textContent = `Em còn ${puzzle.answer.length - userState.length} thẻ chưa chọn.`;
        return;
      }
      const isCorrect = P.correct(puzzleId, userState);
      if (isCorrect) {
        fb.textContent = '✓ Chính xác! Bạn đã đưa ra quyết định an toàn chuẩn xác.';
        fb.style.color = '#73d13d';
        if (!s.solved.includes(puzzleId)) {
          s.solved.push(puzzleId);
          save();
        }
        setTimeout(() => {
          if (!fb.isConnected || $('modal').hidden) return;
          $('modal').hidden = true;
          render();
          speak([['Cô Thảo', 'Tuyệt vời lắm các em! Cả đoàn cùng nắm tay nhau tiến lên phía trước!']]);
        }, 1100);
      } else {
        fb.textContent = '✗ Quyết định chưa an toàn hoặc sai thứ tự. Hãy đọc kỹ gợi ý và thử lại!';
        fb.style.color = '#ff7875';
      }
    };
  }

  function renderSequenceSlots(arr, puzzle) {
    const slots = document.querySelectorAll('#slots li');
    slots.forEach((li, idx) => {
      if (arr[idx]) {
        const opt = puzzle.options.find(([v]) => v === arr[idx]);
        li.textContent = opt ? opt[1] : arr[idx];
        li.style.borderColor = 'var(--gold)';
        li.style.background = '#1a332d';
      } else {
        li.textContent = '(Chưa chọn)';
        li.style.borderColor = '#d5bd8760';
        li.style.background = '#0b1d22';
      }
    });
  }

  function showCompletionModal() {
    const panel = $('panel');
    panel.innerHTML = `
      <div class="panel-top"><h2>Cả nhóm đã lên dốc</h2><button id="close-ch4-end" aria-label="Đóng">×</button></div>
      <p>Minh đã đi cùng nhóm. Nếu đường trước mặt có dấu hiệu nguy hiểm, em làm gì?</p>
      <div class="short-choices" id="ch4-recap-choices">
        <button id="ch4-recap-right">Dừng lại, báo cô và đi cùng nhóm.</button>
        <button id="ch4-recap-wrong">Đi trước một mình để tìm đường.</button>
      </div>
      <p id="ch4-debrief-status" role="status"></p>
      <div class="short-choices">
        <a id="ch4-unlock-ch5" href="chapter05.html" class="primary" hidden>Chương 05 · Đỉnh đồi an toàn →</a>
      </div>
    `;
    $('modal').hidden = false;
    $('close-ch4-end').onclick = () => { $('modal').hidden = true; };
    $('ch4-recap-wrong').onclick = () => {
      $('ch4-debrief-status').textContent = 'Nếu đi một mình, cô và các bạn sẽ không biết em ở đâu. Em hãy chọn lại.';
    };
    function showPass() {
      $('ch4-recap-choices').hidden = true;
      $('ch4-debrief-status').textContent = 'Em đã giúp Minh ở lại với nhóm và chọn dừng khi thấy nguy hiểm.';
      $('ch4-unlock-ch5').hidden = false;
      $('ch4-unlock-ch5').focus({ preventScroll: true });
    }
    $('ch4-recap-right').onclick = () => {
      s.complete = true;
      s.passedBadge = 'PASS CHƯƠNG 04: CHIẾN SĨ CỨU HỘ ĐỒNG ĐỘI';
      save();
      render();
      if (audio) audio.play('unlock');
      showPass();
    };
    if (s.passedBadge) showPass();
  }

  function initRain() {
    const canvas = $('rain');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = (canvas.width = canvas.offsetWidth || 1600);
    let h = (canvas.height = canvas.offsetHeight || 900);

    const drops = [];
    for (let i = 0; i < 90; i++) {
      drops.push({
        x: Math.random() * w,
        y: Math.random() * h,
        l: Math.random() * 22 + 10,
        vy: Math.random() * 12 + 16,
        vx: Math.random() * 2 - 4
      });
    }

    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(() => {
        const width = canvas.offsetWidth;
        const height = canvas.offsetHeight;
        if (!width || !height || (width === w && height === h)) return;
        for (const drop of drops) {
          drop.x *= width / w;
          drop.y *= height / h;
        }
        w = canvas.width = width;
        h = canvas.height = height;
      }).observe(canvas);
    }

    function loop() {
      const density = window.FxQuality ? window.FxQuality.rainDensity() : 1;
      if (document.hidden || density <= 0) {
        ctx.clearRect(0, 0, w, h);
        setTimeout(loop, 500);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(210, 230, 240, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const rainCount = Math.round(drops.length * density);
      for (let i = 0; i < rainCount; i++) {
        const d = drops[i];
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.vx, d.y + d.l);
        d.x += d.vx;
        d.y += d.vy;
        if (d.y > h) {
          d.y = -d.l;
          d.x = Math.random() * w;
        }
      }
      ctx.stroke();
      requestAnimationFrame(loop);
    }
    loop();
  }

  function setupControls() {
    $('start').onclick = () => {
      $('intro').hidden = true;
      s.started = true;
      save();
      render();
      speak(sceneIntros.village_outskirts);
    };

    $('next').onclick = advanceDialogue;

    const voiceBtn = $('voice-toggle');
    if (voiceBtn) {
      voiceBtn.onclick = () => {
        if (window.VoiceTTS) {
          window.VoiceTTS.toggle();
          (voiceBtn.querySelector('.label') || voiceBtn).textContent = 'Giọng đọc: ' + (window.VoiceTTS.isEnabled() ? 'bật' : 'tắt');
          voiceBtn.setAttribute('aria-pressed', window.VoiceTTS.isEnabled() ? 'true' : 'false');
        }
      };
    }

    const soundBtn = $('sound');
    if (soundBtn && audio) {
      soundBtn.onclick = () => {
        audio.init();
        const on = !audio.enabled;
        audio.enabled = on;
        (soundBtn.querySelector('.label') || soundBtn).textContent = 'Âm thanh: ' + (on ? 'bật' : 'tắt');
        soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      };
    }

    $('btn-radio').onclick = () => {
      if (R && typeof R.toggleRadio === 'function') R.toggleRadio();
    };

    const footerRadio = $('btn-radio-footer');
    if (footerRadio) {
      footerRadio.onclick = () => {
        if (R && typeof R.toggleRadio === 'function') R.toggleRadio();
      };
    }

    $('journal').onclick = () => {
      const panel = $('panel');
      panel.innerHTML = `
        <div class="panel-top">
          <small style="color:var(--gold)">SỔ TAY CỨU HỘ VÀ TÂM LÝ</small>
          <button id="close-journal">Đóng ×</button>
        </div>
        <h2>Ghi nhận thực địa (${s.clues.length} manh mối)</h2>
        <ul style="line-height:2;padding-left:20px;font-size:13px;color:#d2d9d1">
          ${Object.values(D.scenes).flatMap(scene => scene.spots).filter(spot => s.clues.includes(spot.id)).map(spot => `<li>${spot.label}</li>`).join('')}
        </ul>
        <h3 style="margin-top:18px">Nguyên tắc sống còn:</h3>
        <p style="font-size:12px;color:#cbd5ce">1. Tính mạng con người là vô giá, không bao giờ quay lại vùng nguy hiểm lấy đồ đạc.<br>
        2. Gặp cầu hư hỏng thì dừng lại và báo cho người lớn.<br>
        3. Ở cùng nhóm và để ý bạn cần giúp đỡ.</p>
      `;
      $('modal').hidden = false;
      $('close-journal').onclick = () => { $('modal').hidden = true; };
    };

    window.addEventListener('keydown', (e) => {
      if (e.target.closest?.('button, a, select, input, textarea, summary')) return;
      if (!$('dialogue').hidden && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        advanceDialogue();
        return;
      }
      if ($('dialogue').hidden && $('modal').hidden && s.started) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          s.position.x = Math.max(12, s.position.x - 3);
          render();
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          s.position.x = Math.min(88, s.position.x + 3);
          render();
        }
      }
    });

    $('stage').addEventListener('click', (e) => {
      if (!$('dialogue').hidden || !$('modal').hidden || !s.started) return;
      const scene = window.MobileViewport?.sceneArea?.($('stage')) || $('stage');
      if (!scene.contains(e.target) || e.target.closest('button')) return;
      const rect = scene.getBoundingClientRect();
      const clickX = ((e.clientX - rect.left) / rect.width) * 100;
      s.position.x = Math.max(12, Math.min(88, clickX));
      render();
    });
  }

  // Ngữ cảnh bộ điều khiển cảm ứng: chỉ hiện D-pad trong mini-game WASD.
  function syncControls() {
    if (window.FxQuality) window.FxQuality.setPaused(!$('modal').hidden || !$('dialogue').hidden);
    if (!window.MobileControls || !window.MobileControls.setContext) return;
    if (!s.started) window.MobileControls.setContext('title');
    else if (!$('modal').hidden) window.MobileControls.setContext('modal');
    else if (!$('dialogue').hidden) window.MobileControls.setContext('dialogue');
    else window.MobileControls.setContext('browse');
  }

  function watchControlContext() {
    syncControls();
    if (typeof MutationObserver !== 'function') return;
    const observer = new MutationObserver(syncControls);
    for (const id of ['modal', 'dialogue', 'intro']) {
      if ($(id)) observer.observe($(id), { attributes: true, attributeFilter: ['hidden'] });
    }
    if ($('panel')) observer.observe($('panel'), { childList: true });
  }

  function init() {
    if (window.MobileControls) {
      window.MobileControls.mount(document.body);
    }
    watchControlContext();
    if (window.InputAdapter) {
      window.InputAdapter.onActionChange((action, isActive) => {
        const dirMap = {
          [window.InputAdapter.ACTIONS.UP]: 'w',
          [window.InputAdapter.ACTIONS.DOWN]: 's',
          [window.InputAdapter.ACTIONS.LEFT]: 'a',
          [window.InputAdapter.ACTIONS.RIGHT]: 'd'
        };
        const key = dirMap[action];
        if (key) {
          if (isActive) {
            if ($('dialogue').hidden && $('modal').hidden && s.started) {
              if (key === 'a') {
                s.position.x = Math.max(12, s.position.x - 3);
                render();
              } else if (key === 'd') {
                s.position.x = Math.min(88, s.position.x + 3);
                render();
              }
            }
          }
        } else if (action === window.InputAdapter.ACTIONS.INTERACT) {
          if (isActive) {
            if (!$('dialogue').hidden) {
              advanceDialogue();
            } else if ($('modal').hidden && s.started) {
              const currentScene = D.scenes[s.scene];
              if (currentScene && currentScene.spots) {
                let closestSpot = null;
                let minDist = 30;
                for (const p of currentScene.spots) {
                  const dist = Math.abs(p.x - s.position.x);
                  if (dist < minDist) {
                    minDist = dist;
                    closestSpot = p;
                  }
                }
                if (closestSpot) onSpotClick(closestSpot);
              }
            }
          }
        } else if (action === window.InputAdapter.ACTIONS.RADIO) {
          if (isActive) {
            const radioBtn = $('btn-radio');
            if (radioBtn) radioBtn.click();
          }
        }
      });
    }
    if (R && typeof R.initRadioAI === 'function') {
      R.initRadioAI({ chapter: 4, scene: s.scene, playerName: 'Bạn' });
    }
    setupControls();
    initRain();
    if (s.started) {
      $('intro').hidden = true;
    }
    render();
    syncControls();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
