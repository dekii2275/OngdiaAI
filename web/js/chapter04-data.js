(function (root) {
  'use strict';

  const clue = (id, label, x, y, speaker, text) => ({ id, label, x, y, speaker, text, type: 'clue' });
  const exit = (id, label, to, x, y, sub = '') => ({ id, label, to, x, y, sub, type: 'exit' });

  const scenes = {
    village_outskirts: {
      name: 'Lối vào xóm đồi chia cắt',
      art: 'village_outskirts',
      position: 'left center',
      links: ['isolation_post'],
      spots: [
        clue('mud_debris', 'Rác gỗ ngập bùn', 22, 69, 'Mạnh', 'Bùn và rác che mất mặt đường. Cả nhóm chờ ở đây để bác kiểm tra lối khác.'),
        clue('flooded_yard', 'Sân nhà ngập nước', 52, 65, 'Bạn', 'Nước từ rãnh thoát nước tràn qua sân các nhà ven ngõ. Mực nước đang dâng chậm.'),
        { id: 'puzzle-village_outskirts', label: 'Chọn lối tới trạm', x: 75, y: 56, type: 'puzzle', puzzle: 'village_outskirts' },
        exit('to-isolation_post', 'Tiến vào trạm sơ tán xóm', 'isolation_post', 86, 70, 'Tìm gặp người dân')
      ]
    },
    isolation_post: {
      name: 'Trạm sơ tán tạm thời xóm đồi',
      art: 'isolation_post',
      position: 'center center',
      links: ['village_outskirts', 'bamboo_bridge'],
      spots: [
        clue('minh_crying', 'Bạn Minh ôm cặp khóc', 28, 68, 'Duyên', 'Minh ơi! Bác Trưởng làng dặn tất cả phải sơ tán lên nhà văn hóa gấp!'),
        clue('lost_drawing', 'Bức tranh 8/3 tặng mẹ', 50, 52, 'Minh', 'Bức tranh giải nhất ngày 8/3 mình để quên trong ngăn bàn lớp học... Mình muốn quay lại lấy...'),
        { id: 'chat-minh', label: 'Nói chuyện với Minh', x: 40, y: 76, type: 'minh_chat' },
        exit('to-bamboo_bridge', 'Tới cầu tre dã chiến', 'bamboo_bridge', 88, 72, 'Dìu Minh đi cùng'),
        exit('back-village_outskirts', 'Quay lại lối vào xóm', 'village_outskirts', 12, 85)
      ]
    },
    bamboo_bridge: {
      name: 'Trước cầu tre bị hỏng',
      art: 'bamboo_bridge',
      position: 'center center',
      links: ['isolation_post', 'safe_ascent'],
      spots: [
        clue('bridge_handrail', 'Tay vịn tre bị lỏng', 24, 48, 'Mạnh', 'Một mối buộc ở tay vịn đã bung. Bác sẽ báo để mọi người tránh lối này.'),
        clue('water_under_bridge', 'Nước chảy xiết', 50, 68, 'Bạn', 'Nước cuốn theo cả cành cây dưới cầu.'),
        clue('minh_trembling', 'Minh đang lo', 70, 58, 'Thảo', 'Minh ở cạnh cô nhé. Cả nhóm sẽ chờ cùng nhau.'),
        { id: 'puzzle-bamboo_bridge', label: 'Chọn cách xử lý', x: 82, y: 55, type: 'puzzle', puzzle: 'bamboo_bridge' },
        exit('to-safe_ascent', 'Lên dốc đá', 'safe_ascent', 88, 72, 'Theo lối vòng'),
        exit('back-isolation_post', 'Trở lại trạm sơ tán', 'isolation_post', 12, 85)
      ]
    },
    safe_ascent: {
      name: 'Dốc đá kiên cố lên đỉnh đồi',
      art: 'safe_ascent',
      position: 'right center',
      links: ['bamboo_bridge'],
      spots: [
        clue('stone_paving', 'Bậc đá tảng cổ vững chắc', 72, 69, 'Bạn', 'Con dốc này được lát đá tảng dày từ xưa, không bị xói lở. Nền đường rất vững chãi.'),
        clue('summit_beacon', 'Đèn vàng trạm chỉ huy', 80, 24, 'Duyên', 'Kìa! Đèn vàng nhà văn hóa thôn trên đỉnh đồi đã sáng rõ rồi!'),
        clue('minh_gratitude', 'Minh mỉm cười an lòng', 56, 78, 'Minh', 'Cảm ơn các bạn và cô Thảo đã không bỏ rơi mình... Mình hiểu rồi, còn người là còn tất cả.'),
        { id: 'puzzle-safe_ascent', label: 'Đội hình leo dốc cuối cùng', x: 82, y: 60, type: 'puzzle', puzzle: 'safe_ascent' },
        { id: 'finish-ch04', to: 'chapter05', label: 'Tiến vào Đỉnh Đồi An Toàn (Chương 05)', x: 88, y: 78, type: 'chapter_advance', sub: 'Chương 05 →' },
        exit('back-bamboo_bridge', 'Trở lại cầu tre', 'bamboo_bridge', 12, 85)
      ]
    }
  };

  const required = {
    village_outskirts: ['mud_debris', 'flooded_yard'],
    isolation_post: ['minh_crying', 'lost_drawing'],
    bamboo_bridge: ['bridge_handrail', 'water_under_bridge', 'minh_trembling'],
    safe_ascent: ['stone_paving', 'summit_beacon', 'minh_gratitude']
  };

  function initial() {
    return {
      version: 4,
      scene: 'village_outskirts',
      clues: [],
      visited: ['village_outskirts'],
      solved: [],
      minhSaved: false,
      complete: false,
      started: false,
      passedBadge: null,
      position: { x: 20, y: 85 }
    };
  }

  function canTravel(s, to) {
    if (!scenes[s.scene] || !scenes[s.scene].links.includes(to)) return false;
    if (s.scene === 'village_outskirts' && to === 'isolation_post') {
      return s.solved.includes('village_outskirts');
    }
    if (s.scene === 'isolation_post' && to === 'bamboo_bridge') {
      return s.solved.includes('isolation_post') && s.minhSaved === true;
    }
    if (s.scene === 'bamboo_bridge' && to === 'safe_ascent') {
      return s.solved.includes('bamboo_bridge');
    }
    return true;
  }

  function restore(raw) {
    if (!raw || !scenes[raw.scene]) return initial();
    const s = initial();
    s.scene = raw.scene;
    s.clues = Array.isArray(raw.clues) ? [...new Set(raw.clues)] : [];
    s.visited = Array.isArray(raw.visited) ? [...new Set(raw.visited)] : ['village_outskirts'];
    s.solved = Array.isArray(raw.solved) ? [...new Set(raw.solved)] : [];
    s.minhSaved = raw.minhSaved === true;
    if (s.minhSaved && !s.solved.includes('isolation_post')) s.solved.push('isolation_post');
    s.complete = raw.complete === true;
    s.started = raw.started === true;
    s.passedBadge = typeof raw.passedBadge === 'string' ? raw.passedBadge : null;
    if (raw.position && Number.isFinite(raw.position.x) && Number.isFinite(raw.position.y)) {
      s.position = { x: raw.position.x, y: raw.position.y };
    }
    return s;
  }

  const data = { scenes, required, initial, canTravel, restore };
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.Chapter04 = data;
})(typeof window === 'object' ? window : globalThis);
