(() => {
  'use strict';

  const chapters = {
    1: ['Gợi ý về sơ đồ', 'Có nên quay lại lấy đồ?'],
    2: ['Vì sao đường gần chưa chắc an toàn?', 'Em cần quan sát gì?'],
    3: ['Vết nứt cho em biết điều gì?', 'Em nên báo cô thế nào?'],
    4: ['Làm sao để trấn an Minh?', 'Cầu hỏng thì làm gì?'],
    5: ['Vì sao phải điểm danh?', 'Khi nào em cần báo người lớn?'],
    'after-rain': ['Em nên báo cô thế nào?', 'Lối tắt có an toàn không?']
  };
  const hints = {
    1: 'Em nhìn sơ đồ trên tường lớp rồi đối chiếu với hướng dẫn của cô trong cảnh. Thử xem từng đoạn đường theo thứ tự nhé.',
    2: 'Em thử so sánh mặt đường, mực nước và những dấu hiệu quanh cầu. Đường ngắn nhất chưa chắc là đường cả nhóm có thể đi.',
    3: 'Em quan sát từ chỗ đang đứng và để ý vết nứt, đất đá mới rơi hoặc cây nghiêng. Em thấy dấu hiệu nào trong cảnh này?',
    4: 'Em có thể nói với Minh: “Mình biết bức tranh rất quý với bạn. Giờ mình đi cùng cô, khi an toàn mình nhờ người lớn giúp nhé.”',
    5: 'Điểm danh giúp cô biết cả nhóm đã tới đủ chưa. Nếu thấy bạn vắng mặt hoặc cần giúp, em báo ngay cho cô trong cảnh.',
    'after-rain': 'Em đứng cùng nhóm và kể cho cô nghe em thấy gì, ở đâu. Em muốn nói về vết nứt, cây nghiêng hay nước suối?'
  };

  function normalize(text) {
    return text.toLocaleLowerCase('vi').normalize('NFD')
      .replace(/\p{M}/gu, '').replace(/đ/g, 'd');
  }

  function guide(message, context = {}, history = []) {
    const question = normalize(message);
    if (/ngoai doi|that roi|dang gap nguy hiem|cuu em/.test(question)) {
      return 'Nếu chuyện này đang xảy ra ngoài đời, em hãy báo ngay cho người lớn ở gần hoặc liên hệ dịch vụ khẩn cấp tại nơi em ở.';
    }
    const previousQuestion = history.slice().reverse().find(item => item.role === 'user')?.text || '';
    const subject = /^(vi sao|tai sao|con gi nua|roi sao)[\s?!.]*$/.test(question)
      ? normalize(previousQuestion) : question;
    if (/so do|ma tu|khoa tu/.test(subject) && context.chapter === 1) return hints[1];
    if (/tran an|giu binh tinh|lo lang|so qua/.test(subject)) {
      return context.chapter === 4 ? hints[4] : 'Cô hiểu là em đang lo. Mình dừng lại cùng nhóm, nhìn quanh từ chỗ đang đứng rồi nói cho cô nghe em đã thấy gì nhé.';
    }
    if (/lay do|lay gau|gau bong|buc tranh|quen do/.test(subject)) {
      return 'Trong cảnh này, em ưu tiên đi cùng cô và cả nhóm. Món đồ để lại có thể nhờ người lớn giúp khi khu vực đã an toàn.';
    }
    if (/bao co|bao nguoi lon|bao cao/.test(subject)) {
      return 'Em nói cho cô nghe em thấy gì, ở vị trí nào và dấu hiệu đó đang thay đổi ra sao. Em có thể bắt đầu bằng “Cô ơi, em thấy… ở…”';
    }
    if (/duong gan/.test(subject) && context.chapter === 2) return hints[2];
    if (/\bcau (hong|tre|treo|bac|be tong)\b|loi tat/.test(subject) || /\bcầu\b/iu.test(message)) {
      return 'Em dừng ở nơi an toàn cùng nhóm và quan sát theo hướng dẫn trong game. Khi thấy cầu hỏng hoặc có biển chặn lối, em báo cô để cả nhóm chọn đường khác.';
    }
    if (/vet nut|sat lo|dat da/.test(subject)) return hints[3];
    if (/diem danh|thieu ban/.test(subject)) return hints[5];
    return hints[context.chapter] || 'Em kể cho cô nghe em đang ở cảnh nào hoặc thấy dấu hiệu gì nhé. Cô có thể gợi ý bước tiếp theo trong game.';
  }

  const api = { chapters, guide, maxMessageLength: 400, maxReplyLength: 600, maxHistory: 6 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.TeacherChatGuide = api;
})();
