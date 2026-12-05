(() => {
  'use strict';

  const guide = window.TeacherChatGuide;
  const chapterId = document.currentScript.dataset.chapter;
  const chapter = chapterId === 'after-rain' ? chapterId : Number(chapterId);
  const header = document.querySelector('.topbar .tools, header .header-controls');
  if (!header || !guide.chapters[chapter]) return;

  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'teacher-chat-launcher';
  launcher.setAttribute('aria-label', 'Hỏi cô Thảo');
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-controls', 'teacher-chat');
  launcher.innerHTML = 'Hỏi cô<span class="teacher-launcher-name"> Thảo</span>';
  header.prepend(launcher);

  const dialog = document.createElement('dialog');
  dialog.id = 'teacher-chat';
  dialog.className = 'teacher-chat';
  dialog.setAttribute('aria-labelledby', 'teacher-chat-title');
  dialog.innerHTML = `
    <header class="teacher-chat-header">
      <img src="assets/characters/thao/portrait.webp" alt="" width="50" height="50" loading="lazy">
      <div>
        <h2 id="teacher-chat-title">Cô Thảo</h2>
        <p>Trợ lý trong game</p>
      </div>
      <button class="teacher-chat-close" type="button" aria-label="Đóng trò chuyện">×</button>
    </header>
    <div class="teacher-chat-thread" aria-label="Tin nhắn" tabindex="0">
      <div class="teacher-chat-topic"></div>
      <p class="teacher-message teacher-reply teacher-intro">Em đang vướng chỗ nào? Kể cho cô nghe, mình cùng tìm bước tiếp theo nhé.</p>
      <div class="teacher-chat-prompts" aria-label="Câu hỏi gợi ý"></div>
      <div class="teacher-chat-messages" role="log" aria-live="polite" aria-relevant="additions"></div>
    </div>
    <form class="teacher-chat-form">
      <p class="teacher-chat-status" role="status"></p>
      <div class="teacher-chat-composer">
        <textarea rows="2" maxlength="${guide.maxMessageLength}" aria-label="Tin nhắn gửi cô Thảo" placeholder="Nhắn cho cô Thảo…" enterkeyhint="send"></textarea>
        <button type="submit" disabled>Gửi</button>
      </div>
    </form>`;
  document.body.append(dialog);

  const thread = dialog.querySelector('.teacher-chat-thread');
  const messages = dialog.querySelector('.teacher-chat-messages');
  const prompts = dialog.querySelector('.teacher-chat-prompts');
  const form = dialog.querySelector('form');
  const input = form.querySelector('textarea');
  const submit = form.querySelector('button');
  const status = dialog.querySelector('.teacher-chat-status');
  const close = dialog.querySelector('.teacher-chat-close');
  const history = [];
  let sending = false;

  dialog.querySelector('.teacher-chat-topic').textContent = chapter === 'after-rain' ? 'Sau Cơn Mưa' : 'Chương ' + chapter;
  for (const question of guide.chapters[chapter]) {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.textContent = question;
    choice.onclick = () => {
      if (sending || input.value.trim()) return;
      input.value = question;
      syncComposer();
      form.requestSubmit();
    };
    prompts.append(choice);
  }

  function gameContext() {
    let scene;
    if (chapter === 1) {
      const world = document.getElementById('world');
      scene = ['classroom', 'hallway', 'exterior'].find(name => world?.classList.contains(name));
    } else if (chapter === 'after-rain') {
      scene = document.getElementById('characters-layer')?.dataset.view;
    } else {
      scene = document.getElementById('party')?.dataset.scene;
    }
    return { chapter, scene };
  }

  function syncComposer() {
    submit.disabled = sending || !input.value.trim();
    for (const choice of prompts.children) choice.disabled = sending || !!input.value.trim();
  }

  function appendTurn(role, text) {
    const message = document.createElement('p');
    message.className = 'teacher-message ' + (role === 'user' ? 'teacher-question' : 'teacher-reply');
    const name = document.createElement('span');
    name.className = 'teacher-message-author';
    name.textContent = role === 'user' ? 'Em' : 'Cô Thảo';
    message.append(name, document.createTextNode(text));
    messages.append(message);
    history.push({ role, text });
  }

  async function fetchReply(message, context, recent) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
    try {
      const response = await fetch(window.OngdiaApi.url('/api/v1/teacher-chat/messages'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, context, history: recent }),
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Chat request failed');
      const data = await response.json();
      const text = data.reply?.text;
      if (typeof text !== 'string' || !text.trim() || text.length > guide.maxReplyLength) throw new Error('Invalid chat reply');
      return { text, mode: data.mode };
    } finally {
      clearTimeout(timeout);
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const message = input.value.trim();
    if (sending || !message || message.length > guide.maxMessageLength) return;
    const context = gameContext();
    const recent = history.slice(-guide.maxHistory);
    sending = true;
    input.value = '';
    prompts.hidden = true;
    appendTurn('user', message);
    status.textContent = 'Cô đang trả lời…';
    syncComposer();
    thread.scrollTop = thread.scrollHeight;

    try {
      const reply = await fetchReply(message, context, recent).catch(() => ({
        text: guide.guide(message, context, recent),
        mode: 'offline'
      }));
      const nearBottom = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 80;
      appendTurn('assistant', reply.text);
      status.textContent = reply.mode === 'ai' ? '' : reply.mode === 'offline' ? 'Gợi ý ngoại tuyến' : 'Gợi ý có sẵn';
      if (nearBottom) thread.scrollTop = thread.scrollHeight;
    } finally {
      sending = false;
      syncComposer();
    }
  });

  input.addEventListener('input', syncComposer);
  dialog.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.target === input && event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  dialog.addEventListener('keyup', event => event.stopPropagation());
  close.onclick = () => dialog.close();
  dialog.addEventListener('close', () => launcher.focus({ preventScroll: true }));
  launcher.onclick = () => {
    if (dialog.open) return;
    dialog.showModal();
    close.focus({ preventScroll: true });
    thread.scrollTop = thread.scrollHeight;
  };

  // Let a link open the chat without making the player start or resume a chapter.
  if (new URLSearchParams(location.search).get('chat') === 'thao') launcher.click();
})();
