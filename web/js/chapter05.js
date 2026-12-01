(() => {
  'use strict';

  const D = window.Chapter05;
  const P = window.Chapter05Puzzles;
  const R = window.RadioAI;
  const $ = (id) => document.getElementById(id);
  const KEY = 'ongdia.chapter05.v1';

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
    summit_gate: [
      ['Cô Thảo', 'Cả nhóm tới cổng rồi. Em giúp cô điểm danh nhé.']
    ],
    command_post: [
      ['Minh Anh', 'Cả nhóm đã đến đủ. Em kể bác nghe chỗ nào trên đường cần báo cho các nhóm đi sau.']
    ],
    safe_hall: [
      ['Minh', 'Mẹ mình cũng ở đây. Cảm ơn cậu đã đợi mình!'],
      ['Cô Thảo', 'Trước khi kết thúc, em hãy chọn một điều mình sẽ nhớ.']
    ]
  };

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
      $('save').textContent = 'ĐÃ LƯU HÀNH TRÌNH';
    } catch (_) {
      $('save').textContent = 'KHÔNG THỂ LƯU';
    }
  }

  function objective() {
    if (s.complete && s.scene === 'safe_hall') return 'Xem lại chứng nhận hoàn thành hành trình.';
    if (s.scene === 'summit_gate') {
      return (s.solved.includes('summit_gate') || s.solved.includes('gate_march'))
        ? 'Vào trạm cùng cả nhóm.'
        : 'Điểm danh cả nhóm trước khi vào trạm.';
    }
    if (s.scene === 'command_post') {
      return (s.solved.includes('command_post') || s.solved.includes('incident_dispatch'))
        ? 'Vào hội trường nghỉ cùng cả nhóm.'
        : 'Báo bác Minh Anh điều em thấy trên đường.';
    }
    if (s.scene === 'safe_hall') {
      return 'Chọn một điều em sẽ nhớ để kết thúc hành trình.';
    }
    return 'Di chuyển an toàn theo hướng dẫn.';
  }

  function render() {
    const scene = D.scenes[s.scene];
    if (!scene) return;

    $('spots').hidden = !s.started;
    $('scene-name').textContent = scene.name;
    const landscape = $('landscape');
    if (landscape) {
      landscape.style.backgroundImage = `url('${AssetPath.bg('assets/chapter05/' + scene.art + '.webp')}')`;
      AssetPath.prefetch((scene.links || []).filter(id => D.scenes[id]).map(id => AssetPath.bg('assets/chapter05/' + D.scenes[id].art + '.webp')));
      landscape.style.backgroundPosition = scene.position || 'center';
      landscape.classList.remove('sunrise-glow', 'hearth-fire');
      if (s.scene === 'summit_gate') landscape.classList.add('sunrise-glow');
      if (s.scene === 'safe_hall') landscape.classList.add('hearth-fire');
    }
    $('objective').textContent = objective();
    const steps = [s.solved.includes('summit_gate') || s.solved.includes('gate_march'), s.solved.includes('command_post') || s.solved.includes('incident_dispatch'), s.complete];
    $('progress').textContent = `${steps.filter(Boolean).length}/3 việc chính`;

    const voiceBtn = $('voice-toggle');
    if (voiceBtn) {
      const voiceOn = !!window.VoiceTTS?.isEnabled?.();
      (voiceBtn.querySelector('.label') || voiceBtn).textContent = 'Giọng đọc: ' + (voiceOn ? 'bật' : 'tắt');
      voiceBtn.setAttribute('aria-pressed', voiceOn ? 'true' : 'false');
    }

    // Minhanh world sprite at command_post
    const minhAnhWorld = $('minhanh-world');
    if (minhAnhWorld) {
      minhAnhWorld.hidden = !s.started || s.scene !== 'command_post';
    }

    const nextSpot = {
      summit_gate: D.canTravel(s, 'command_post') ? 'to-command_post' : 'puzzle-summit_gate',
      command_post: D.canTravel(s, 'safe_hall') ? 'to-safe_hall' : 'puzzle-command_post',
      safe_hall: 'cert-award'
    }[s.scene];
    $('spots').replaceChildren();
    for (const p of scene.spots) {
      const btn = document.createElement('button');
      const isSpecial = p.type === 'exit' || p.type === 'cert_award' || p.type === 'gate_march' || p.type === 'medical_triage';
      const isSolved = s.clues.includes(p.id) || s.solved.includes(p.puzzle) || s.solved.includes(p.type) ||
        (p.type === 'gate_march' && D.canTravel(s, 'command_post'));
      btn.dataset.spot = p.id;
      btn.dataset.actionKind = p.type;
      if (p.id === nextSpot) btn.dataset.primary = 'true';
      if (p.type === 'exit' && !D.canTravel(s, p.to)) btn.dataset.locked = 'true';
      btn.className = 'spot ' + (isSpecial ? 'exit ' : '') + (isSolved ? 'seen' : '');
      btn.style.left = p.x + '%';
      btn.style.top = p.y + '%';
      btn.textContent = p.type === 'cert_award' && s.complete ? 'Xem chứng nhận' : p.label;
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
      speak([[p.speaker, p.text]]);
      return;
    }

    if (p.type === 'gate_march') {
      openAttendance();
      return;
    }

    if (p.type === 'medical_triage') {
      openMedicalTriageModal();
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
        save();
      } else {
        speak([['Minh Anh', s.scene === 'summit_gate' ? 'Cả nhóm điểm danh trước khi vào trạm nhé.' : 'Em báo cho bác những gì vừa thấy trên đường nhé.']]);
      }
      return;
    }

    if (p.type === 'cert_award') {
      if (s.complete) showCertificateModal();
      else openGraduationDebriefModal();
      return;
    }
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
        <small style="color:var(--gold);letter-spacing:1px">TỔNG KẾT THỰC ĐỊA</small>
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
      <div id="puzzle-next" class="short-choices" hidden>
        <button class="primary" id="puzzle-done">${puzzleId === 'command_post' ? 'Vào hội trường →' : 'Về hội trường →'}</button>
        ${puzzleId === 'command_post' ? '<button id="puzzle-dispatch">Xem dự thảo điện báo</button>' : ''}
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
              <option value="">-- Chọn quyết định chính xác --</option>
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
      if (puzzle.kind === 'matching' && Object.values(userState).filter(Boolean).length < puzzle.rows.length) {
        fb.textContent = 'Em còn tình huống chưa ghép.';
        return;
      }
      const isCorrect = P.correct(puzzleId, userState);
      if (isCorrect) {
        fb.textContent = puzzleId === 'command_post' ? 'Bác Minh Anh đã biết chỗ cần cảnh báo.' : 'Em đã ghép đúng các tình huống.';
        fb.style.color = '#73d13d';
        if (!s.solved.includes(puzzleId)) {
          s.solved.push(puzzleId);
          save();
        }
        render();
        $('submit-puzzle').hidden = true;
        $('puzzle-next').hidden = false;
        $('puzzle-done').focus({ preventScroll: true });
        $('puzzle-done').onclick = () => {
          $('modal').hidden = true;
          if (puzzleId === 'command_post') {
            onSpotClick(D.scenes.command_post.spots.find(spot => spot.to === 'safe_hall'));
          }
        };
        if (puzzleId === 'command_post') $('puzzle-dispatch').onclick = openIncidentDispatchModal;
      } else {
        fb.textContent = '✗ Quyết định chưa chuẩn xác. Hãy đọc kỹ gợi ý và thử lại!';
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

  function openAttendance() {
    const panel = $('panel');
    panel.innerHTML = `
      <div class="panel-top"><h2>Điểm danh ở cổng</h2><button id="close-attendance" aria-label="Đóng">×</button></div>
      <p>Bạn, Duyên, Minh, cô Thảo và bác Mạnh đứng trước cổng. Em báo có bao nhiêu người?</p>
      <div class="short-choices" id="attendance-choices">
        <button id="attendance-four">4 người</button>
        <button id="attendance-five">5 người</button>
      </div>
      <p id="attendance-feedback" role="status"></p>
      <button id="attendance-proceed" class="primary" hidden>Vào trạm cùng cả nhóm →</button>
    `;
    $('modal').hidden = false;
    $('close-attendance').onclick = () => { $('modal').hidden = true; };
    $('attendance-four').onclick = () => {
      $('attendance-feedback').textContent = 'Em đếm lại nhé. Có cả em trong nhóm.';
    };
    function showCheckedIn() {
      $('attendance-choices').hidden = true;
      $('attendance-feedback').textContent = 'Đã điểm danh đủ 5 người. Cả nhóm có thể vào trạm.';
      $('attendance-proceed').hidden = false;
      $('attendance-proceed').focus({ preventScroll: true });
    }
    $('attendance-five').onclick = () => {
      if (!s.solved.includes('summit_gate')) s.solved.push('summit_gate');
      save();
      render();
      showCheckedIn();
    };
    $('attendance-proceed').onclick = () => {
      $('modal').hidden = true;
      onSpotClick(D.scenes.summit_gate.spots.find(spot => spot.to === 'command_post'));
    };
    if (D.canTravel(s, 'command_post')) showCheckedIn();
  }

  function openIncidentDispatchModal() {
    const hazards = ['Đất nứt bên sườn đồi', 'Đá chắn lối và nước tràn ở khúc cua', 'Tay vịn cầu tre bị hỏng'];
    const panel = $('panel');
    panel.innerHTML = `
      <div class="panel-top"><h2>Dự thảo điện báo</h2><button id="close-dispatch-modal" aria-label="Đóng">×</button></div>
      <p>Bác Minh Anh ghi lại những điểm nhóm em đã quan sát:</p>
      <ul>${hazards.map(hazard => `<li>${hazard}</li>`).join('')}</ul>
      <p id="dispatch-status" role="status"></p>
      <div id="dispatch-output" class="dispatch-sheet" hidden>
        <div class="dispatch-header"><strong>Bản nháp trong game</strong><span class="dispatch-code"></span></div>
        <p class="dispatch-content"></p>
      </div>
      <div class="short-choices">
        <button id="btn-compile-dispatch">Tạo bản nháp</button>
        <button id="btn-dispatch-proceed" class="primary">Vào hội trường →</button>
      </div>
    `;
    $('modal').hidden = false;
    const draft = $('dispatch-output');
    const status = $('dispatch-status');
    const generate = $('btn-compile-dispatch');
    let request;
    $('close-dispatch-modal').onclick = () => { request?.abort(); $('modal').hidden = true; };
    $('btn-dispatch-proceed').onclick = () => {
      request?.abort();
      $('modal').hidden = true;
      onSpotClick(D.scenes.command_post.spots.find(spot => spot.to === 'safe_hall'));
    };
    generate.onclick = async () => {
      if (generate.disabled) return;
      generate.disabled = true;
      status.textContent = 'Đang soạn bản nháp…';
      request = new AbortController();
      const timer = setTimeout(() => request.abort(), 5000);
      let dispatchResult;
      try {
        const response = await fetch(window.OngdiaApi.url('/api/tactical/incident-dispatch'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: request.signal,
          body: JSON.stringify({ hazards })
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        dispatchResult = await response.json();
      } catch (_) {
        dispatchResult = null;
      } finally {
        clearTimeout(timer);
      }
      if (!draft.isConnected || $('modal').hidden) return;

      draft.querySelector('.dispatch-code').textContent = dispatchResult?.dispatchCode || 'Bản nháp';
      draft.querySelector('.dispatch-content').textContent = dispatchResult?.reportText ||
        `Cả nhóm 5 người đã tới nhà văn hóa. Cần báo cho các nhóm đi sau về các điểm sau:\n${hazards.join('\n')}`;
      draft.hidden = false;
      status.textContent = 'Bản nháp đã sẵn sàng để xem.';
      if (!s.solved.includes('incident_dispatch')) s.solved.push('incident_dispatch');
      save();
    };
  }

  function openMedicalTriageModal() {
    const cases = [
      { id: 'hypothermia', situation: 'Minh mặc áo ướt và đang run. Em nói gì với cô Thảo?', report: 'Cô ơi, áo Minh ướt và bạn đang run.', distractor: 'Mình cứ ngồi chờ Minh hết run.' },
      { id: 'laceration', situation: 'Em thấy bác Mạnh bị rách ở chân. Em báo gì cho người phụ trách?', report: 'Bác Mạnh bị rách ở chân và đang cần giúp.', distractor: 'Chỉ báo rằng bác Mạnh đã đến nơi.' },
      { id: 'co_hazard', situation: 'Có bếp than đang cháy trong một phòng kín. Em nói gì với người phụ trách?', report: 'Có bếp than đang cháy trong phòng kín.', distractor: 'Chuyện này chưa cần báo cho ai.' }
    ];
    const panel = $('panel');
    let index = 0;

    function renderCase() {
      const current = cases[index];
      panel.innerHTML = `
        <div class="panel-top"><h2>Báo người lớn khi cần giúp</h2><button id="close-triage-modal" aria-label="Đóng">×</button></div>
        <p>Tình huống ${index + 1}/${cases.length}</p>
        <p>${current.situation}</p>
        <div class="short-choices" id="help-choices">
          <button data-report-cue="${current.id}" id="help-report">${current.report}</button>
          <button id="help-wait">${current.distractor}</button>
        </div>
        <p id="help-feedback" role="status"></p>
        <button id="help-next" class="primary" hidden>${index < cases.length - 1 ? 'Tình huống tiếp theo →' : 'Về hội trường →'}</button>
      `;
      $('close-triage-modal').onclick = () => { $('modal').hidden = true; };
      $('help-wait').onclick = () => {
        $('help-feedback').textContent = 'Người lớn cần biết em thấy gì để có thể giúp. Hãy thử báo lại.';
      };
      $('help-report').onclick = () => {
        $('help-feedback').textContent = 'Em đã báo rõ điều cần chú ý để người lớn tới giúp.';
        $('help-choices').hidden = true;
        $('help-next').hidden = false;
        $('help-next').focus({ preventScroll: true });
      };
      $('help-next').onclick = () => {
        if (index < cases.length - 1) {
          index += 1;
          renderCase();
          panel.scrollTop = 0;
          panel.querySelector('h2').setAttribute('tabindex', '-1');
          panel.querySelector('h2').focus({ preventScroll: true });
          return;
        }
        if (!s.solved.includes('medical_triage')) s.solved.push('medical_triage');
        save();
        render();
        $('modal').hidden = true;
      };
    }

    renderCase();
    $('modal').hidden = false;
  }

  function openGraduationDebriefModal() {
    const question = 'Khi cô báo sơ tán mà em còn để quên đồ trong lớp, em sẽ làm gì?';
    const panel = $('panel');
    panel.innerHTML = `
      <div class="panel-top"><h2>Một điều em sẽ nhớ</h2><button id="close-debrief-modal" aria-label="Đóng">×</button></div>
      <p>${question}</p>
      <div class="short-choices" id="graduation-choices">
        <button id="graduation-safety">Ở cùng nhóm, đi theo cô và để đồ lại.</button>
        <button id="graduation-belongings">Quay lại lấy đồ rồi chạy theo nhóm.</button>
      </div>
      <p id="debrief-status" role="status"></p>
      <div class="short-choices" id="graduation-next" hidden>
        <button id="graduation-certificate" class="primary">Xem chứng nhận →</button>
        <details>
          <summary>Kể thêm bằng lời của em</summary>
          <form id="graduation-note" class="short-choices">
            <label for="debrief-input">Em học được điều gì từ hành trình?</label>
            <div class="voice-input-wrapper">
              <textarea id="debrief-input" rows="2" maxlength="400" required></textarea>
              <button id="btn-mic-debrief" class="voice-mic-btn btn-mic-debrief" type="button" aria-label="Nói câu trả lời">🎤</button>
            </div>
            <button id="btn-submit-debrief" type="submit">Nhận lời nhận xét</button>
            <p id="debrief-result" role="status"></p>
          </form>
        </details>
      </div>
    `;
    $('modal').hidden = false;
    const status = $('debrief-status');
    const openCertificate = $('graduation-certificate');
    let request;
    $('close-debrief-modal').onclick = () => { request?.abort(); $('modal').hidden = true; };
    $('graduation-belongings').onclick = () => {
      status.textContent = 'Quay lại sẽ khiến em tách khỏi nhóm. Em có thể chọn lại.';
    };
    $('graduation-safety').onclick = () => {
      status.textContent = 'Em đã chọn ở cùng nhóm và ưu tiên an toàn.';
      s.complete = true;
      if (!s.solved.includes('safe_hall')) s.solved.push('safe_hall');
      s.certPraise ||= status.textContent;
      save();
      render();
      $('graduation-choices').hidden = true;
      $('graduation-next').hidden = false;
      openCertificate.focus({ preventScroll: true });
    };
    openCertificate.onclick = () => { request?.abort(); showCertificateModal(); };

    const input = $('debrief-input');
    const resultEl = $('debrief-result');
    const submit = $('btn-submit-debrief');
    window.VoiceInput?.attach({ input, button: $('btn-mic-debrief'), lang: 'vi-VN' });
    $('graduation-note').onsubmit = async (event) => {
      event.preventDefault();
      const playerAnswer = input.value.trim();
      if (!playerAnswer || submit.disabled) return;
      request = new AbortController();
      const timer = setTimeout(() => request.abort(), 5000);
      submit.disabled = true;
      resultEl.textContent = 'Đang đọc câu trả lời…';
      try {
        const response = await fetch(window.OngdiaApi.url('/api/debrief/evaluate'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: request.signal,
          body: JSON.stringify({ chapter: 5, question: 'Em học được điều gì từ hành trình?', playerAnswer })
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const result = await response.json();
        if (!resultEl.isConnected || $('modal').hidden) return;
        resultEl.textContent = result.feedback || 'Cảm ơn em đã chia sẻ.';
        if (result.passed && typeof result.feedback === 'string') {
          s.certPraise = result.feedback;
          save();
        }
      } catch (_) {
        if (!resultEl.isConnected || $('modal').hidden) return;
        resultEl.textContent = 'Cảm ơn em đã kể lại. Em có thể xem chứng nhận ngay.';
      } finally {
        clearTimeout(timer);
        submit.disabled = false;
      }
    };
  }

  function showCertificateModal() {
    const feedback = s.certPraise || 'Em đã hoàn thành hành trình, ở cùng nhóm và ưu tiên an toàn.';
    const panel = $('panel');
    panel.innerHTML = `
      <div class="cert-card">
        <div class="cert-header">CƠN MƯA LỚN</div>
        <div class="cert-title">CHỨNG NHẬN CHIẾN SĨ NHÍ AN TOÀN</div>
        <div class="cert-recipient">DÀNH CHO EM VÀ LỚP 4B</div>
        <p class="cert-body">
          Em đã hoàn thành hành trình 5 chương, từ lớp học đến điểm tập kết trên đồi.
        </p>

        <div class="cert-praise-box">
          <div class="cert-praise-title">Điều em đã làm được</div>
          <p id="cert-feedback" class="cert-feedback"></p>
        </div>

        <div class="cert-badge-row">
          <span class="cert-badge">Quan sát dấu hiệu</span>
          <span class="cert-badge">Ở cùng nhóm</span>
          <span class="cert-badge">Báo người lớn</span>
        </div>
      </div>
      <div class="buttons" id="certificate-actions" style="justify-content:center">
        <button id="btn-print-cert" style="font-size:13px">🖨️ In / Lưu Chứng Nhận (PDF)</button>
        <a href="index.html" class="primary" style="display:inline-flex;align-items:center;padding:10px 20px;border-radius:4px">Trở về Trang Chủ Tổng Hành Trình 🏠</a>
        <button id="close-cert">Về hội trường</button>
      </div>
    `;
    panel.scrollTop = 0;
    $('modal').hidden = false;
    $('cert-feedback').textContent = feedback;
    $('close-cert').onclick = () => { $('modal').hidden = true; };

    $('btn-print-cert').onclick = () => {
      window.print();
    };
  }

  function initRain() {
    const canvas = $('rain');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = (canvas.width = canvas.offsetWidth || 1600);
    let h = (canvas.height = canvas.offsetHeight || 900);

    const drops = [];
    for (let i = 0; i < 40; i++) {
      drops.push({
        x: Math.random() * w,
        y: Math.random() * h,
        l: Math.random() * 12 + 6,
        vy: Math.random() * 8 + 10,
        vx: Math.random() * 1 - 2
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
      ctx.strokeStyle = 'rgba(210, 230, 240, 0.16)';
      ctx.lineWidth = 1;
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
      speak(sceneIntros.summit_gate);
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
      panel.innerHTML = `
        <div class="panel-top">
          <small style="color:var(--gold)">SỔ TAY TỔNG KẾT 5 CHƯƠNG</small>
          <button id="close-journal">Đóng ×</button>
        </div>
        <h2>Điều cần nhớ qua 5 chương</h2>
        <ul style="line-height:2;padding-left:20px;font-size:13px;color:#d2d9d1">
          <li><strong>Chương 01:</strong> Sơ tán từ lớp học 4B ra cổng sau trường.</li>
          <li><strong>Chương 02:</strong> Phân tích 3 tuyến đường và vượt Cầu Bắc an toàn.</li>
          <li><strong>Chương 03:</strong> Quan sát dấu hiệu rồi báo cho người lớn.</li>
          <li><strong>Chương 04:</strong> Giúp Minh ở cùng nhóm, tìm lối khác khi gặp cầu bị hỏng.</li>
          <li><strong>Chương 05:</strong> Điểm danh và kể cho bác Minh Anh điều em đã thấy.</li>
        </ul>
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
      R.initRadioAI({ chapter: 5, scene: s.scene, playerName: 'Bạn' });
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
