(() => {
  'use strict';

  const D = window.Chapter03;
  const P = window.Chapter03Puzzles;
  const R = window.RadioAI;
  const audio = window.SceneAudio ? new window.SceneAudio() : null;
  const $ = (id) => document.getElementById(id);
  const KEY = 'ongdia.chapter03.v1';

  let s = D.initial();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw) s = D.restore(raw);
  } catch (_) {}

  let queue = [];
  const portraits = {
    'Bạn': 'ban',
    'Duyên': 'duyen',
    'Thảo': 'thao',
    'Mạnh': 'manh',
    'Minh Anh': 'minh-anh'
  };

  const sceneIntros = {
    ridge_entry: [
      ['Thảo', 'Có tiếng đá lăn phía trước. Cả nhóm dừng lại để gọi bác Minh Anh.']
    ],
    crack_zone: [
      ['Thảo', 'Sườn đồi có gì khác thường. Từ chỗ đang đứng, em hãy quan sát kỹ.']
    ],
    mudflow_bend: [
      ['Duyên', 'Nước đục tràn qua đường rồi cô ơi!']
    ],
    boulder_pass: [
      ['Thảo', 'Đá chắn lối chính. Bác Minh Anh đã kiểm tra một lối vòng cho cả nhóm.']
    ]
  };

  function triggerScreenShake(duration = 550) {
    const stage = $('stage');
    if (!stage) return;
    if (window.FxQuality && !window.FxQuality.allowShake()) {
      if (audio) audio.play('thunder');
      return;
    }
    stage.classList.remove('screen-shake');
    void stage.offsetWidth;
    stage.classList.add('screen-shake');
    if (audio) audio.play('thunder');
    setTimeout(() => {
      stage.classList.remove('screen-shake');
    }, duration);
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
    if (s.complete) return 'Chương 03 hoàn thành. Đã vượt qua sườn đồi sạt lở!';
    if (s.scene === 'ridge_entry') {
      return s.solved.includes('ridge_entry')
        ? 'Đi cùng cô Thảo đến chỗ quan sát sườn đồi.'
        : 'Dùng bộ đàm để gọi trưởng làng.';
    }
    if (s.scene === 'crack_zone') {
      return s.solved.includes('crack_zone')
        ? 'Theo cô Thảo đi tiếp đến khúc cua.'
        : 'Xem ba dấu hiệu trên sườn đồi rồi báo cô Thảo.';
    }
    if (s.scene === 'mudflow_bend') {
      return s.solved.includes('mudflow_bend')
        ? 'Đi cùng cô Thảo theo lối vòng.'
        : 'Chọn việc cần làm khi nước tràn qua đường.';
    }
    if (s.scene === 'boulder_pass') {
      return s.solved.includes('boulder_pass')
        ? 'Ôn lại điều vừa học trước khi sang Chương 04.'
        : 'Xếp các việc cần làm khi đá chắn lối.';
    }
    return 'Di chuyển an toàn theo hướng dẫn.';
  }

  function render() {
    const scene = D.scenes[s.scene];
    if (!scene) return;

    $('spots').hidden = !s.started;
    $('scene-name').textContent = scene.name;
    $('landscape').style.backgroundImage = `url('${AssetPath.bg('assets/chapter03/' + scene.art + '.webp')}')`;
    AssetPath.prefetch((scene.links || []).filter(id => D.scenes[id]).map(id => AssetPath.bg('assets/chapter03/' + D.scenes[id].art + '.webp')));
    $('landscape').style.backgroundPosition = scene.position || 'center';
    $('objective').textContent = objective();
    $('progress').textContent = `${s.solved.length}/4 câu đố · ${s.clues.length}/10 manh mối`;

    const voiceBtn = $('voice-toggle');
    if (voiceBtn) {
      const voiceOn = !!window.VoiceTTS?.isEnabled?.();
      (voiceBtn.querySelector('.label') || voiceBtn).textContent = 'Giọng đọc: ' + (voiceOn ? 'bật' : 'tắt');
      voiceBtn.setAttribute('aria-pressed', voiceOn ? 'true' : 'false');
    }

    $('spots').replaceChildren();
    const puzzleSolved = s.solved.includes(s.scene);
    for (const p of scene.spots) {
      const btn = document.createElement('button');
      const isExit = p.type === 'exit' || p.type === 'chapter_advance';
      let label = p.label;
      if (p.id === 'radio-crack' && s.minhAnhReported) {
        label = '✓ Đã báo trưởng làng';
      }
      if (p.id === 'blocked_path' && s.manhDissuaded) {
        label = '✓ Đã can ngăn Bác Mạnh';
      }
      btn.className = 'spot ' + (isExit ? 'exit ' : '') + (s.clues.includes(p.id) || s.solved.includes(p.puzzle) ? 'seen' : '');
      btn.dataset.spot = p.id;
      btn.dataset.actionKind = p.type;
      if (puzzleSolved ? p.id.startsWith('to-') || p.type === 'chapter_advance' : p.type === 'puzzle') {
        btn.dataset.primary = 'true';
      }
      if (isExit) {
        btn.dataset.locked = String(p.type === 'exit' ? !D.canTravel(s, p.to) : !s.solved.includes('boulder_pass'));
      }
      btn.style.left = p.x + '%';
      btn.style.top = p.y + '%';
      btn.textContent = label;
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

    // Move party toward spot
    s.position.x = Math.max(15, Math.min(85, p.x));
    s.position.y = Math.max(75, Math.min(90, p.y + 12));
    render();

    if (p.type === 'radio_call') {
      openIncidentTalk(p.id, {
        channel: 'minh_anh',
        title: 'Báo bác Minh Anh',
        prompt: 'Báo nơi em đang đứng và điều em thấy.',
        quickReply: 'Bác ơi, sườn đồi có đất nứt, cây nghiêng và nước đục.',
        storyReply: 'Bác nghe rõ. Các cháu ở cùng cô Thảo. Bác sẽ kiểm tra lối đi.',
        stateKey: 'minhAnhReported'
      });
      return;
    }

    if (p.id === 'blocked_path') {
      if (!s.clues.includes('blocked_path')) {
        s.clues.push('blocked_path');
        save();
      }
      triggerScreenShake(450);
      openIncidentTalk(p.id, {
        channel: 'manh',
        title: 'Nhắc bác Mạnh dừng lại',
        prompt: 'Bác Mạnh định trèo qua tảng đá. Em nói gì với bác?',
        quickReply: 'Bác ơi, đừng trèo qua đá. Mình chờ cô dẫn đi lối vòng nhé.',
        storyReply: 'Bác nghe rồi. Cả nhóm chờ cô Thảo dẫn đi.',
        stateKey: 'manhDissuaded'
      });
      return;
    }

    if (p.id === 'pebble_slide' || p.id === 'sound_rumble') {
      triggerScreenShake(400);
    }

    if (p.type === 'clue') {
      if (!s.clues.includes(p.id)) {
        s.clues.push(p.id);
        save();
      }
      speak([[p.speaker, p.text]]);
      return;
    }

    if (p.type === 'puzzle') {
      openPuzzleModal(p.puzzle);
      return;
    }

    if (p.type === 'exit') {
      if (D.canTravel(s, p.to)) {
        s.scene = p.to;
        if (!s.visited.includes(p.to)) {
          s.visited.push(p.to);
          render();
          speak(sceneIntros[p.to] || []);
        } else {
          render();
        }
        if (p.to === 'boulder_pass' || p.to === 'mudflow_bend') {
          triggerScreenShake(500);
        }
        save();
      } else {
        speak([['Thảo', `Hoàn thành việc này trước nhé. ${objective()}`]]);
      }
      return;
    }

    if (p.type === 'chapter_advance') {
      if (s.solved.includes('boulder_pass')) {
        showCompletionModal();
      } else {
        speak([['Mạnh', 'Em hãy tìm đường vòng trước nhé.']]);
      }
      return;
    }
  }

  function speak(lines) {
    queue = lines.slice();
    $('dialogue').hidden = false;
    advanceDialogue();
  }

  function advanceDialogue() {
    if (!queue.length) {
      $('dialogue').hidden = true;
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

  function focusSceneAction(spotId) {
    requestAnimationFrame(() => {
      const source = document.querySelector(`[data-spot="${spotId}"]`);
      const action = document.querySelector(`[data-action-for="${spotId}"]`);
      (action?.getClientRects().length ? action : source)?.focus({ preventScroll: true });
    });
  }

  function openIncidentTalk(spotId, talk) {
    const panel = $('panel');
    const scene = s.scene;
    let request;
    panel.innerHTML = `
      <div class="panel-top">
        <button id="ch3-close-talk" type="button" aria-label="Đóng hội thoại">×</button>
      </div>
      <h2>${talk.title}</h2>
      <p>${talk.prompt}</p>
      <button id="ch3-quick-talk" class="primary" type="button">${talk.quickReply}</button>
      <details class="ch3-optional">
        <summary>Tự viết lời nhắn</summary>
        <textarea id="ch3-talk-input" rows="3" aria-label="Lời nhắn của em"></textarea>
        <div class="buttons"><button id="ch3-send-talk" type="button">Gửi lời nhắn</button></div>
      </details>
      <p id="ch3-talk-response" role="status"></p>
    `;
    $('modal').hidden = false;
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });

    const close = $('ch3-close-talk');
    const quick = $('ch3-quick-talk');
    const submit = $('ch3-send-talk');
    const input = $('ch3-talk-input');
    const response = $('ch3-talk-response');
    const finish = (reply) => {
      s[talk.stateKey] = true;
      save();
      render();
      response.textContent = reply;
      quick.disabled = true;
      submit.disabled = true;
      close.focus({ preventScroll: true });
      response.scrollIntoView({ block: 'nearest' });
    };
    close.onclick = () => {
      request?.abort();
      $('modal').hidden = true;
      focusSceneAction(spotId);
    };
    quick.onclick = () => finish(talk.storyReply);
    submit.onclick = async () => {
      const message = input.value.trim();
      if (!message) {
        response.textContent = 'Viết một câu rồi gửi lời nhắn.';
        return;
      }
      quick.disabled = true;
      submit.disabled = true;
      response.textContent = 'Đang gửi lời nhắn…';
      request = new AbortController();
      const timeout = setTimeout(() => request.abort(), 8000);
      let reply = talk.storyReply;
      try {
        const res = await fetch(window.OngdiaApi.url('/api/radio/chat'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: request.signal,
          body: JSON.stringify({ channel: talk.channel, playerName: 'Bạn', message, chapter: 3, scene })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const result = await res.json();
        if (typeof result.reply_text === 'string' && result.reply_text.trim()) reply = result.reply_text;
      } catch (_) {
        // Tiếp tục đoạn hội thoại có sẵn khi không gọi được bộ đàm.
      } finally {
        clearTimeout(timeout);
      }
      if (panel.contains(response) && !$('modal').hidden) finish(reply);
    };
  }

  function openPuzzleModal(puzzleId) {
    const puzzle = P.puzzles[puzzleId];
    if (!puzzle) return;

    const panel = $('panel');
    panel.innerHTML = `
      <div class="panel-top">
        <button id="close-puzzle" type="button" aria-label="Đóng câu đố">×</button>
      </div>
      <h2>${puzzle.title}</h2>
      <p>${puzzle.intro}</p>
      <div id="puzzle-body"></div>
      <p id="puzzle-feedback" role="status"></p>
      <div class="buttons">
        <button id="submit-puzzle" class="primary" type="button">Xác nhận</button>
        <button id="hint-puzzle" type="button" aria-expanded="false" aria-controls="puzzle-hint">Gợi ý</button>
      </div>
      <p id="puzzle-hint" hidden>${puzzle.hint}</p>
    `;

    $('modal').hidden = false;
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
    function closePuzzle() {
      $('modal').hidden = true;
      focusSceneAction(`puzzle-${puzzleId}`);
    }
    $('close-puzzle').onclick = closePuzzle;
    $('hint-puzzle').onclick = () => {
      const hint = $('puzzle-hint');
      hint.hidden = !hint.hidden;
      $('hint-puzzle').setAttribute('aria-expanded', String(!hint.hidden));
      if (!hint.hidden) hint.scrollIntoView({ block: 'nearest' });
    };

    const body = $('puzzle-body');
    const feedback = $('puzzle-feedback');
    const submit = $('submit-puzzle');
    const inspected = new Set();
    let userState = puzzle.kind === 'sequence' ? [] : '';
    let solved = false;

    if (puzzle.kind === 'sequence') {
      body.innerHTML = `
        <div class="puzzle-cards" id="cards">
          ${puzzle.options.map(([val, label]) => `<button type="button" class="card-btn" data-val="${val}" aria-pressed="false">${label}</button>`).join('')}
        </div>
        <ol class="puzzle-slots" id="slots" aria-label="Thứ tự đã chọn">
          ${puzzle.answer.map(() => '<li>Chưa chọn</li>').join('')}
        </ol>
      `;

      const cards = body.querySelectorAll('.card-btn');
      cards.forEach((btn) => {
        btn.onclick = () => {
          const val = btn.dataset.val;
          if (userState.includes(val)) {
            userState = userState.filter((v) => v !== val);
          } else {
            userState.push(val);
          }
          btn.setAttribute('aria-pressed', String(userState.includes(val)));
          renderSequenceSlots(userState, puzzle);
          feedback.textContent = '';
        };
      });
    } else {
      if (puzzle.kind === 'observation') {
        body.innerHTML = `
          <div class="observation-cards">
            ${puzzle.cues.map((cue, index) => `
              <button type="button" data-cue="${cue.id}" aria-pressed="false" aria-label="Xem ảnh ${index + 1}: ${cue.label}">
                <img src="assets/sau-con-mua/cues/${cue.image}-m.webp" width="720" height="538" alt="">
                <span>Ảnh ${index + 1}</span>
              </button>`).join('')}
          </div>
          <p id="observation-detail" role="status">Đã xem 0/${puzzle.cues.length} ảnh.</p>
        `;
      }
      body.insertAdjacentHTML('beforeend', `
        <fieldset class="puzzle-choices" ${puzzle.kind === 'observation' ? 'hidden' : ''}>
          <legend>${puzzle.question || 'Chọn một câu trả lời'}</legend>
          ${puzzle.options.map(([value, label]) => `
            <label><input type="radio" name="ch3-puzzle-choice" value="${value}"><span>${label}</span></label>`).join('')}
        </fieldset>
      `);
      body.querySelectorAll('[data-cue]').forEach((button) => {
        button.onclick = () => {
          const cue = puzzle.cues.find((item) => item.id === button.dataset.cue);
          inspected.add(cue.id);
          button.setAttribute('aria-pressed', 'true');
          button.querySelector('span').textContent = cue.label;
          $('observation-detail').textContent = `${cue.detail} Đã xem ${inspected.size}/${puzzle.cues.length} ảnh.`;
          body.querySelector('fieldset').hidden = inspected.size < puzzle.cues.length;
          feedback.textContent = '';
          if (!s.clues.includes(cue.id)) {
            s.clues.push(cue.id);
            save();
          }
        };
      });
      body.querySelectorAll('input').forEach((input) => {
        input.onchange = () => {
          userState = input.value;
          feedback.textContent = '';
        };
      });
    }

    submit.onclick = () => {
      if (solved) {
        closePuzzle();
        return;
      }
      if (puzzle.kind === 'observation' && inspected.size < puzzle.cues.length) {
        feedback.textContent = `Em còn ${puzzle.cues.length - inspected.size} ảnh chưa xem.`;
        return;
      }
      if (puzzle.kind === 'sequence' && userState.length < puzzle.answer.length) {
        feedback.textContent = `Chọn thêm ${puzzle.answer.length - userState.length} thẻ nữa.`;
        return;
      }
      if (!userState) {
        feedback.textContent = 'Chọn một câu trả lời trước khi xác nhận.';
        return;
      }
      if (!P.correct(puzzleId, userState)) {
        feedback.textContent = puzzle.retry?.[userState] || 'Thứ tự chưa đúng. Chạm lại vào thẻ để bỏ chọn hoặc mở gợi ý.';
        return;
      }
      if (!s.solved.includes(puzzleId)) s.solved.push(puzzleId);
      save();
      render();
      if (audio) audio.play('unlock');
      solved = true;
      feedback.textContent = puzzle.feedback;
      body.querySelectorAll('button, input').forEach((control) => { control.disabled = true; });
      $('hint-puzzle').hidden = true;
      $('puzzle-hint').hidden = true;
      submit.textContent = 'Về cảnh chơi';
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

  const DEBRIEF_QUESTION = 'Khi thấy đất nứt và cây nghiêng trên sườn đồi, em sẽ làm gì?';

  async function performDebriefEvaluation(playerAnswer) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(window.OngdiaApi.url('/api/debrief/evaluate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ chapter: 3, question: DEBRIEF_QUESTION, playerAnswer })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result = await res.json();
      return result.feedback;
    } catch (_) {
      return 'Chưa nhận được nhận xét. Em có thể thử lại hoặc tiếp tục với câu hỏi ôn nhanh.';
    } finally {
      clearTimeout(timeout);
    }
  }

  function showCompletionModal() {
    const panel = $('panel');
    panel.innerHTML = `
      <div class="panel-top">
        <button id="close-ch3-debrief" type="button" aria-label="Đóng phần ôn nhanh">×</button>
      </div>
      <h2>Ôn nhanh trước khi đi tiếp</h2>
      <fieldset class="puzzle-choices" ${s.complete ? 'hidden' : ''}>
        <legend>${DEBRIEF_QUESTION}</legend>
        <label><input type="radio" name="ch3-recap" value="closer"><span>Đến gần để xem vết nứt sâu bao nhiêu.</span></label>
        <label><input type="radio" name="ch3-recap" value="report"><span>Giữ khoảng cách, báo cho cô và ở cùng nhóm.</span></label>
        <label><input type="radio" name="ch3-recap" value="continue"><span>Đi tiếp vì chưa thấy đất đá chắn đường.</span></label>
      </fieldset>
      <p id="ch3-debrief-status" role="status"></p>
      <div class="buttons">
        <button id="ch3-debrief-submit" class="primary" type="button" ${s.complete ? 'hidden' : ''}>Xác nhận</button>
        <a id="ch3-unlock-ch4" href="chapter04.html" class="primary" ${s.complete ? '' : 'hidden'} style="padding:11px 17px;border-radius:4px">Sang Chương 04 →</a>
      </div>
      <details class="ch3-optional">
        <summary>Giải thích thêm bằng lời của em</summary>
        <p>Em có thể viết hoặc nói để nhận nhận xét từ bác Minh Anh.</p>
        <div class="voice-input-wrapper">
          <textarea id="ch3-debrief-input" rows="3" aria-label="Lời giải thích của em"></textarea>
          <button id="ch3-mic-btn" class="voice-mic-btn btn-mic-debrief" type="button" aria-label="Nói câu trả lời" title="Nói câu trả lời">🎤</button>
        </div>
        <div class="buttons">
          <button id="ch3-debrief-explain" type="button">Gửi lời giải thích</button>
        </div>
        <p id="ch3-debrief-result" role="status"></p>
      </details>
    `;
    $('modal').hidden = false;
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
    $('close-ch3-debrief').onclick = () => {
      window.VoiceInput?.stopAll();
      $('modal').hidden = true;
      focusSceneAction('finish-ch03');
    };

    const status = $('ch3-debrief-status');
    $('ch3-debrief-submit').onclick = () => {
      const answer = panel.querySelector('input[name="ch3-recap"]:checked')?.value;
      if (!answer) {
        status.textContent = 'Chọn một việc em sẽ làm.';
        return;
      }
      if (answer !== 'report') {
        status.textContent = 'Các dấu hiệu đã thấy từ xa đủ để báo cho cô. Em có thể chọn lại.';
        return;
      }
      s.complete = true;
      s.passedBadge = 'PASS CHƯƠNG 03: ĐỘI VIÊN TRINH SÁT ĐỊA HÌNH';
      save();
      render();
      if (audio) audio.play('unlock');
      status.textContent = 'Em đã biết nhận ra dấu hiệu và báo cho cô. Chương 03 hoàn thành!';
      panel.querySelector('fieldset').hidden = true;
      $('ch3-debrief-submit').hidden = true;
      $('ch3-unlock-ch4').hidden = false;
      $('ch3-unlock-ch4').focus();
    };

    const submit = $('ch3-debrief-explain');
    const input = $('ch3-debrief-input');
    const response = $('ch3-debrief-result');
    submit.onclick = async () => {
      const explanation = input.value.trim();
      if (!explanation) {
        response.textContent = 'Viết hoặc nói một câu trước khi gửi.';
        return;
      }
      submit.disabled = true;
      response.textContent = 'Đang gửi lời giải thích…';
      response.textContent = await performDebriefEvaluation(explanation) || 'Chưa nhận được nhận xét.';
      submit.disabled = false;
    };
    if (window.VoiceInput) {
      window.VoiceInput.attach({ input, button: $('ch3-mic-btn'), lang: 'vi-VN' });
    }
  }

  function initRain() {
    const canvas = $('rain');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = (canvas.width = canvas.clientWidth || 1600);
    let h = (canvas.height = canvas.clientHeight || 900);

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
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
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
      if (density <= 0) {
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
    const soundButton = $('sound');
    function updateSound() {
      audio?.setEnabled(s.sound);
      soundButton.setAttribute('aria-pressed', String(s.sound));
      soundButton.querySelector('.label').textContent = s.sound ? 'Âm thanh: bật' : 'Âm thanh: tắt';
    }
    updateSound();
    if (s.started && s.sound) {
      document.addEventListener('click', () => { if (s.sound) audio?.start(); }, { once: true });
    }
    soundButton.onclick = () => {
      s.sound = !s.sound;
      updateSound();
      if (s.sound) audio?.start();
      save();
    };
    $('start').onclick = () => {
      $('intro').hidden = true;
      s.started = true;
      if (s.sound) audio?.start();
      triggerScreenShake(650);
      save();
      render();
      speak(sceneIntros.ridge_entry);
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
      const notes = Object.values(D.scenes).flatMap((scene) => scene.spots)
        .filter((spot) => s.clues.includes(spot.id));
      panel.innerHTML = `
        <div class="panel-top">
          <small style="color:var(--gold)">SỔ TAY</small>
          <button id="close-journal">Đóng ×</button>
        </div>
        <h2>Điều em đã quan sát (${notes.length})</h2>
        ${notes.length ? `<ul>${notes.map((note) => `<li><strong>${note.label}</strong> — ${note.text}</li>`).join('')}</ul>` : '<p>Các dấu hiệu em tìm được sẽ xuất hiện ở đây.</p>'}
        <h3>Điều cần nhớ</h3>
        <p>Khi thấy dấu hiệu bất thường, giữ khoảng cách, báo cho người lớn và ở cùng nhóm. Chờ cô hướng dẫn lối đi khi đường bị đá hoặc nước chắn.</p>
      `;
      $('modal').hidden = false;
      panel.scrollTop = 0;
      panel.focus({ preventScroll: true });
      $('close-journal').onclick = () => {
        $('modal').hidden = true;
        $('journal').focus({ preventScroll: true });
      };
    };

    window.addEventListener('keydown', (e) => {
      if (!$('modal').hidden || document.activeElement?.closest('#radio-modal')) return;
      if (!$('dialogue').hidden && (e.code === 'Space' || e.code === 'Enter') &&
          !e.target?.closest?.('button, a, input, textarea, select')) {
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
      if (!scene.contains(e.target) || e.target.closest('button, a, #scene-caption, #mission, #dialogue')) return;
      const rect = scene.getBoundingClientRect();
      const clickX = ((e.clientX - rect.left) / rect.width) * 100;
      s.position.x = Math.max(12, Math.min(88, clickX));
      render();
    });
  }

  function syncControls() {
    if (window.FxQuality) window.FxQuality.setPaused(document.hidden || !$('modal').hidden || !$('dialogue').hidden);
    if (!window.MobileControls || !window.MobileControls.setContext) return;
    if (!s.started) window.MobileControls.setContext('title');
    else if (!$('modal').hidden) window.MobileControls.setContext('modal');
    else if (!$('dialogue').hidden) window.MobileControls.setContext('dialogue');
    else window.MobileControls.setContext('browse');
  }

  function watchControlContext() {
    syncControls();
    document.addEventListener('visibilitychange', syncControls);
    if (typeof MutationObserver !== 'function') return;
    const observer = new MutationObserver(syncControls);
    for (const id of ['modal', 'dialogue', 'intro']) {
      if ($(id)) observer.observe($(id), { attributes: true, attributeFilter: ['hidden'] });
    }
    if ($('panel')) observer.observe($('panel'), { childList: true });
  }

  function init() {
    if (R && typeof R.initRadioAI === 'function') {
      R.initRadioAI({ chapter: 3, scene: s.scene, playerName: 'Bạn' });
    }
    if (window.MobileControls) {
      window.MobileControls.mount(document.body);
    }
    watchControlContext();
    if (window.InputAdapter) {
      window.InputAdapter.onActionChange((action, isActive) => {
        if (!isActive || action !== window.InputAdapter.ACTIONS.INTERACT || !$('modal').hidden || !s.started) return;
        if (document.activeElement?.closest('#radio-modal')) return;
        if (!$('dialogue').hidden) {
          advanceDialogue();
          return;
        }
        let closestSpot = null;
        let minDist = 30;
        for (const spot of D.scenes[s.scene].spots) {
          const distance = Math.abs(spot.x - s.position.x);
          if (distance >= minDist) continue;
          minDist = distance;
          closestSpot = spot;
        }
        if (closestSpot) onSpotClick(closestSpot);
      });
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
