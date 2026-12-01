(function (root) {
  'use strict';

  const puzzles = {
    summit_gate: {
      title: 'Thủ tục báo danh tại Cổng Đỉnh Đồi',
      kind: 'sequence',
      intro: 'Tiếp cận cổng an toàn số 1, nhóm cần thực hiện đúng quy trình bàn giao với dân phòng trực cổng.',
      hint: 'Xác nhận thông tin nhóm → Báo cáo quân số 5 người an toàn → Nhận thẻ điểm danh vào trạm.',
      options: [
        ['report', 'Báo cáo quân số 5 người (cô giáo + 3 học sinh + bác Mạnh) an toàn'],
        ['id_card', 'Báo nhóm có học sinh lớp 4B'],
        ['badge', 'Nhận thẻ điểm danh và hướng dẫn vào trạm chỉ huy']
      ],
      answer: ['id_card', 'report', 'badge']
    },
    command_post: {
      title: 'Báo bác Minh Anh về đoạn đường vừa đi',
      kind: 'sequence',
      intro: 'Em báo chỗ đã thấy nguy hiểm, điều xảy ra ở đó rồi đề nghị người lớn báo cho các nhóm đi sau.',
      hint: 'Lời báo cần giúp người nghe biết nơi nào cần chú ý.',
      options: [
        ['flag_warning', 'Nhờ bác cảnh báo cho các nhóm đi sau'],
        ['crack_report', 'Chỉ vị trí đoạn đường bên sườn đồi'],
        ['block_report', 'Nói đất nứt và có đá chắn lối']
      ],
      answer: ['crack_report', 'block_report', 'flag_warning']
    },
    safe_hall: {
      title: 'Ôn lại các tình huống',
      kind: 'matching',
      intro: 'Đối chiếu 4 tình huống sống còn trong suốt hành trình 5 chương với quyết định chính xác nhất.',
      hint: 'Nhớ lại lúc nhóm em phải dừng và hỏi cô trước khi đi tiếp.',
      rows: [
        ['ch1', 'Khi có chuông báo bão lũ tại trường học (Ch1)'],
        ['ch2', 'Khi đứng trước 3 con đường sơ tán (Ch2)'],
        ['ch3', 'Khi gặp sườn đồi nứt nẻ sủi bọt (Ch3)'],
        ['ch4', 'Khi bạn đòi quay lại tìm đồ để quên (Ch4)']
      ],
      options: [
        ['priority', 'Kiên quyết ngăn cản, khẳng định tính mạng con người là vô giá'],
        ['distance', 'Không đi đường gần nhất mù quáng, quan sát địa hình và kiểm tra cầu'],
        ['evacuate', 'Đi cùng cô và cả lớp khi có lệnh sơ tán'],
        ['retreat', 'Dừng, báo cô về vết nứt và chờ chỉ dẫn']
      ],
      answer: { ch1: 'evacuate', ch2: 'distance', ch3: 'retreat', ch4: 'priority' }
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
  else root.Chapter05Puzzles = data;
})(typeof window === 'object' ? window : globalThis);
