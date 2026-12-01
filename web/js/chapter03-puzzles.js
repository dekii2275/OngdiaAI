(function (root) {
  'use strict';

  const puzzles = {
    ridge_entry: {
      title: 'Gọi bộ đàm cho bác Minh Anh',
      kind: 'sequence',
      intro: 'Chạm vào các thẻ theo thứ tự để báo tin cho trưởng làng.',
      hint: 'Bộ đàm cần có điện trước. Chỉ báo tin khi đã vào đúng kênh.',
      feedback: 'Cả nhóm đã liên lạc được với bác Minh Anh.',
      options: [
        ['report', 'Báo tin về cả nhóm'],
        ['power', 'Bật bộ đàm'],
        ['freq', 'Chọn kênh của trưởng làng']
      ],
      answer: ['power', 'freq', 'report']
    },
    crack_zone: {
      title: 'Nhìn kỹ sườn đồi',
      kind: 'observation',
      intro: 'Mở từng ảnh để xem những gì nhóm vừa phát hiện.',
      hint: 'Đất, cây và nước quanh sườn đồi đều có thay đổi. Dù đường chưa bị chắn, em vẫn có thể báo điều mình thấy.',
      cues: [
        { id: 'crack_depth', image: 'cue_crack', label: 'Đất nứt', detail: 'Một vết nứt cắt ngang mặt đất.' },
        { id: 'tilted_bamboo', image: 'cue_tree', label: 'Cây nghiêng', detail: 'Một cây nghiêng hẳn về phía thấp, rễ lộ ra.' },
        { id: 'mud_seep', image: 'cue_stream', label: 'Nước đục', detail: 'Nước kéo theo bùn đất chảy xuống dốc.' }
      ],
      question: 'Em sẽ nói gì với cô Thảo?',
      options: [
        ['wait', 'Đường vẫn còn trống. Mình đi tiếp thôi cô.'],
        ['report', 'Cô ơi, đất nứt, cây nghiêng và nước đục. Cô báo bác Minh Anh nhé.'],
        ['closer', 'Mình lại gần vết nứt để nhìn rõ hơn nhé cô.']
      ],
      answer: 'report',
      feedback: 'Em đã báo rõ dấu hiệu. Cô Thảo giữ cả nhóm cách xa sườn dốc và gọi bác Minh Anh.',
      retry: {
        wait: 'Đường còn trống nhưng sườn đồi đã có dấu hiệu bất thường. Điều gì cần báo cho cô?',
        closer: 'Em đã nhìn thấy vết nứt từ xa. Hãy thử chọn cách báo cho cô mà cả nhóm vẫn giữ khoảng cách.'
      }
    },
    mudflow_bend: {
      title: 'Nước đã tràn qua đường',
      kind: 'choice',
      intro: 'Cả nhóm dừng trước dòng nước đục. Em đề nghị cả nhóm làm gì?',
      hint: 'Nhìn mặt nước thôi chưa biết được phía dưới có gì. Cô Thảo có thể hỏi người phụ trách về một tuyến khác.',
      options: [
        ['cross', 'Thử bước vào chỗ nước có vẻ nông.'],
        ['detour', 'Ở cùng cô, tránh nước tràn và chờ chỉ đường khác.'],
        ['split', 'Tách khỏi nhóm để tự đi tìm lối.']
      ],
      answer: 'detour',
      feedback: 'Cô Thảo gọi bác Minh Anh. Bác chỉ cho cả nhóm một lối vòng đã được kiểm tra.',
      retry: {
        cross: 'Nước đục che mặt đường. Cả nhóm cần tránh đoạn này và chờ người lớn hướng dẫn.',
        split: 'Tách nhóm làm cô khó biết em đang ở đâu. Tìm một cách để cả nhóm ở cùng nhau.'
      }
    },
    boulder_pass: {
      title: 'Tìm đường vòng qua hẻm đá',
      kind: 'sequence',
      intro: 'Đá chắn lối chính. Xếp các việc cả nhóm cần làm.',
      hint: 'Trước khi đi theo lối khác, cả nhóm cần dừng lại và tránh chỗ đá vừa lở.',
      feedback: 'Cả nhóm đi theo lối vòng do bác Minh Anh chỉ.',
      options: [
        ['ridge_path', 'Theo cô vào lối vòng đã được kiểm tra'],
        ['observe', 'Dừng nhóm ở xa chỗ đá vừa rơi'],
        ['refuse', 'Không trèo mạo hiểm lên khối đá trơn trượt'],
      ],
      answer: ['observe', 'refuse', 'ridge_path']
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
    return input === puzzle.answer;
  }

  const data = { puzzles, correct };
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.Chapter03Puzzles = data;
})(typeof window === 'object' ? window : globalThis);
