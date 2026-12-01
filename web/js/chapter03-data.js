(function (root) {
  'use strict';

  const clue = (id, label, x, y, speaker, text) => ({ id, label, x, y, speaker, text, type: 'clue' });
  const exit = (id, label, to, x, y, sub = '') => ({ id, label, to, x, y, sub, type: 'exit' });

  const scenes = {
    ridge_entry: {
      name: 'Dốc đá mở đầu sườn đồi',
      art: 'ridge_entry',
      position: 'left center',
      links: ['crack_zone'],
      spots: [
        clue('rain_surge', 'Mưa xối xả trên sườn', 25, 60, 'Bạn', 'Mưa mỗi lúc một nặng hạt, rãnh thoát nước tự nhiên bên đường đã bắt đầu quá tải.'),
        clue('pebble_slide', 'Đá nhỏ lăn', 52, 68, 'Mạnh', 'Có tiếng đá nhỏ lăn từ trên dốc. Dừng lại cùng cô Thảo.'),
        { id: 'puzzle-ridge_entry', label: 'Gọi bộ đàm', x: 74, y: 55, type: 'puzzle', puzzle: 'ridge_entry' },
        exit('to-crack_zone', 'Tới sườn đồi', 'crack_zone', 86, 70)
      ]
    },
    crack_zone: {
      name: 'Vết nứt sườn dốc',
      art: 'crack_zone',
      position: 'center center',
      links: ['ridge_entry', 'mudflow_bend'],
      spots: [
        clue('crack_depth', 'Đất nứt', 28, 65, 'Bạn', 'Một vết nứt cắt ngang mặt đất.'),
        clue('tilted_bamboo', 'Cây nghiêng', 50, 45, 'Duyên', 'Cây nghiêng hẳn về phía thấp, rễ lộ ra.'),
        clue('mud_seep', 'Nước đục', 70, 62, 'Thảo', 'Nước kéo theo bùn đất chảy xuống dốc.'),
        { id: 'radio-crack', label: 'Gọi trưởng làng', x: 42, y: 78, type: 'radio_call' },
        { id: 'puzzle-crack_zone', label: 'Xem ảnh và báo cô', x: 80, y: 51, type: 'puzzle', puzzle: 'crack_zone' },
        exit('to-mudflow_bend', 'Tới khúc cua', 'mudflow_bend', 88, 75),
        exit('back-ridge_entry', 'Quay lại dốc đá', 'ridge_entry', 12, 85)
      ]
    },
    mudflow_bend: {
      name: 'Khúc cua suối bùn đỏ',
      art: 'mudflow_bend',
      position: 'center center',
      links: ['crack_zone', 'boulder_pass'],
      spots: [
        clue('turbid_water', 'Dòng bùn cuộn xoáy', 30, 66, 'Duyên', 'Nước suối đỏ quạch như gạch nung, có cả cành cây to bị cuốn trôi.'),
        clue('slope_culvert', 'Miệng cống bị nghẽn', 55, 52, 'Mạnh', 'Miệng cống bị rác và đá chèn kín, nước bắt đầu tràn ngược qua mặt đường!'),
        clue('sound_rumble', 'Rung chuyển trong đất', 72, 70, 'Bạn', 'Có tiếng ục ục rung nhẹ dưới chân. Lòng đất đang dịch chuyển.'),
        { id: 'puzzle-mudflow_bend', label: 'Chọn cách xử lý', x: 82, y: 52, type: 'puzzle', puzzle: 'mudflow_bend' },
        exit('to-boulder_pass', 'Tới hẻm đá', 'boulder_pass', 88, 76),
        exit('back-crack_zone', 'Quay lại vùng nứt', 'crack_zone', 12, 85)
      ]
    },
    boulder_pass: {
      name: 'Đá lở chắn đường',
      art: 'boulder_pass',
      position: 'right center',
      links: ['mudflow_bend'],
      spots: [
        clue('blocked_path', 'Đá tảng chắn lối chính', 35, 62, 'Mạnh', 'Khối đá này nặng hàng tấn vừa rơi xuống chắn ngang đường chính. Không trèo qua đá trơn!'),
        clue('detour_ridge', 'Lối vòng', 65, 50, 'Thảo', 'Bác Minh Anh đã kiểm tra lối vòng. Cả nhóm chờ cô dẫn đi.'),
        { id: 'puzzle-boulder_pass', label: 'Tìm đường vòng', x: 80, y: 65, type: 'puzzle', puzzle: 'boulder_pass' },
        { id: 'finish-ch03', to: 'chapter04', label: 'Ôn nhanh và đi tiếp', x: 87, y: 84, type: 'chapter_advance' },
        exit('back-mudflow_bend', 'Quay lại khúc cua bùn', 'mudflow_bend', 12, 85)
      ]
    }
  };

  const required = {
    ridge_entry: ['rain_surge', 'pebble_slide'],
    crack_zone: ['crack_depth', 'tilted_bamboo', 'mud_seep'],
    mudflow_bend: ['turbid_water', 'slope_culvert', 'sound_rumble'],
    boulder_pass: ['blocked_path', 'detour_ridge']
  };

  function initial() {
    return {
      version: 3,
      scene: 'ridge_entry',
      clues: [],
      visited: ['ridge_entry'],
      solved: [],
      complete: false,
      started: false,
      sound: false,
      minhAnhReported: false,
      manhDissuaded: false,
      position: { x: 20, y: 85 }
    };
  }

  function canTravel(s, to) {
    if (!scenes[s.scene] || !scenes[s.scene].links.includes(to)) return false;
    // Traveling forward requires the current scene puzzle to be solved
    if (s.scene === 'ridge_entry' && to === 'crack_zone') {
      return s.solved.includes('ridge_entry');
    }
    if (s.scene === 'crack_zone' && to === 'mudflow_bend') {
      return s.solved.includes('crack_zone');
    }
    if (s.scene === 'mudflow_bend' && to === 'boulder_pass') {
      return s.solved.includes('mudflow_bend');
    }
    // Backward travel is always permitted
    return true;
  }

  function restore(raw) {
    if (!raw || !scenes[raw.scene]) return initial();
    const s = initial();
    s.scene = raw.scene;
    s.clues = Array.isArray(raw.clues) ? [...new Set(raw.clues)] : [];
    s.visited = Array.isArray(raw.visited) ? [...new Set(raw.visited)] : ['ridge_entry'];
    s.solved = Array.isArray(raw.solved) ? [...new Set(raw.solved)] : [];
    s.complete = raw.complete === true;
    s.started = raw.started === true;
    s.sound = raw.sound === true;
    s.minhAnhReported = raw.minhAnhReported === true;
    s.manhDissuaded = raw.manhDissuaded === true;
    if (typeof raw.passedBadge === 'string') s.passedBadge = raw.passedBadge;
    if (raw.position && Number.isFinite(raw.position.x) && Number.isFinite(raw.position.y)) {
      s.position = { x: raw.position.x, y: raw.position.y };
    }
    return s;
  }

  const data = { scenes, required, initial, canTravel, restore };
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.Chapter03 = data;
})(typeof window === 'object' ? window : globalThis);
