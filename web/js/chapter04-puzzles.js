(function (root) {
  'use strict';

  const puzzles = {
    village_outskirts: {
      title: 'Ngõ đã bị bùn lấp',
      kind: 'sequence',
      intro: 'Cả nhóm cần tới trạm sơ tán. Xếp những việc sẽ làm.',
      hint: 'Trước hết hãy để người lớn biết đường đã bị chắn.',
      options: [
        ['walk', 'Cùng cô đi theo lối đã được kiểm tra'],
        ['probe', 'Báo cô Thảo ngõ bị bùn lấp'],
        ['avoid', 'Chờ chỉ dẫn cùng cả nhóm']
      ],
      answer: ['probe', 'avoid', 'walk']
    },
    isolation_post: {
      title: 'Nguyên tắc Vàng: Ưu tiên Tính mạng Số 1',
      kind: 'matching',
      intro: 'Minh đang khóc đòi quay lại trường lấy tranh. Hãy đối chiếu lý lẽ thuyết phục bạn học.',
      hint: 'Tính mạng là vô giá; Tranh vẽ có thể vẽ lại; Tuyệt đối không quay lại vùng nguy hiểm.',
      rows: [
        ['life', 'Tính mạng và an toàn của Minh'],
        ['drawing', 'Bức tranh kỷ niệm để quên'],
        ['danger', 'Lời đề nghị quay lại trường tìm đồ']
      ],
      options: [
        ['refuse', 'Hành động cực kỳ nguy hiểm, tuyệt đối không được phép'],
        ['precious', 'Giá trị thiêng liêng nhất, mẹ chỉ cần Minh an toàn trở về'],
        ['recreate', 'Kỷ niệm trong tim, Minh có thể vẽ tặng mẹ bức tranh đẹp hơn']
      ],
      answer: { life: 'precious', drawing: 'recreate', danger: 'refuse' }
    },
    bamboo_bridge: {
      title: 'Cầu tre đang hư hỏng',
      kind: 'sequence',
      intro: 'Tay vịn đã lỏng, nước chảy xiết. Xếp những việc cả nhóm cần làm.',
      hint: 'Hãy để người lớn biết cầu có dấu hiệu hư hỏng.',
      options: [
        ['brace', 'Dừng lại, báo cô Thảo'],
        ['single', 'Đợi cùng nhóm để nghe chỉ dẫn'],
        ['focus', 'Đi cùng cô theo lối đã được kiểm tra']
      ],
      answer: ['brace', 'single', 'focus']
    },
    safe_ascent: {
      title: 'Đội hình vượt dốc đá lên Đỉnh đồi',
      kind: 'sequence',
      intro: 'Con dốc lát đá kiên cố dẫn thẳng tới nhà văn hóa. Sắp xếp đội hình gắn kết bảo vệ thành viên yếu nhất.',
      hint: 'Ai biết đường để dẫn cả nhóm?',
      options: [
        ['scout', 'Bác Mạnh dẫn đầu kiểm tra từng bậc đá'],
        ['support', 'Cô Thảo đi cạnh nắm chặt tay dìu bạn Minh'],
        ['rear', 'Bạn và Duyên bám sát bọc lót phía sau']
      ],
      answer: ['scout', 'support', 'rear']
    }
  };

  function correct(id, input) {
    const puzzle = puzzles[id];
    if (!puzzle) return false;
    if (puzzle.kind === 'sequence') {
      return (
        Array.isArray(input) &&
        input.length === puzzle.answer.length &&
        input.every((v, i) => v === puzzle.answer[i])
      );
    }
    return (
      input &&
      puzzle.rows.every(([row]) => input[row] === puzzle.answer[row])
    );
  }

  const data = { puzzles, correct };
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.Chapter04Puzzles = data;
})(typeof window === 'object' ? window : globalThis);
