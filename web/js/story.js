window.SceneStory = (() => {
  const line = (speaker, text, extra = {}) => ({ speaker, text, ...extra });
  const B = text => line('Bạn', text), D = text => line('Duyên', text), T = text => line('Thảo', text);
  const N = (text, extra = {}) => line('Câu chuyện', text, extra);
  const R = (speaker, text) => line(speaker, text, { sfx: 'radio' });
  return {
    opening: [
      N('Mưa lớn phủ kín sân trường. Lớp 4B đang trong giờ ra chơi.', { location: 'exterior' }),
      line('Loa trường', 'Mưa lớn kéo dài, có nguy cơ lũ quét. Các em ở lại với nhóm và chuẩn bị đi theo giáo viên.', { location: 'classroom', sfx: 'radio' })
    ],
    duyen: [D('Gấu bông bố tặng tớ còn trong tủ. Tớ quên mất mật mã bốn hướng rồi.')],
    'choice-leave': [B('Nếu không mở được ngay thì mình để gấu lại và đi cùng cô.')],
    'choice-search': [D('Tớ nhớ mật mã có liên quan đến thứ treo trên tường.'), B('Mình xem sơ đồ trong lúc chờ cô. Khi cô gọi, mình đi ngay.')],
    clock: [N('Đồng hồ trên tường chỉ 09:00.'), B('Chín giờ. Nhưng khóa đâu có số.')],
    duty: [N('HÔM NAY — TỔ 3'), B('Hôm nay tổ 3 trực nhật. Không liên quan đến mấy nút hướng.')],
    vietnam: [B('Bản đồ Việt Nam... Không có gì giống mật mã cả.')],
    timetable: [B('Toán... Tiếng Việt... Khoa học...'), D('Tớ chắc không lấy thời khóa biểu làm mật mã đâu.'), B('Ừ.')],
    window: [B('Mưa vẫn rất lớn. Nước chảy qua rãnh ngoài sân.'), D('Mình nhớ lời cô: không tự ý ra ngoài.')],
    'duyen-puzzle': [D('Tớ nhớ mật mã liên quan tới một thứ trong lớp... Mình quan sát trước nhé.')],
    'door-early': [B('Mình cần chờ cô Thảo. Không tự ý rời khỏi trường.')],
    'locker-before-clue': [B('Mình chưa biết quy luật.'), D('Tớ chỉ nhớ lúc đổi mật mã... hình như tớ đang nhìn thứ gì đó treo trên tường.')],
    'clue-first': [D('Sơ đồ từ lớp đến điểm tập kết có bốn đoạn. Khóa cũng có bốn ô!')],
    'route-found': [B('Nhớ bốn hướng theo thứ tự rồi thử trên khóa tủ nhé.')],
    'wrong-first': [line('Duyên', 'Sai rồi...', { sfx: 'thunder', flash: true }), B('Đừng thử đại. Xem lại quy luật.'), D('Tớ nhớ rồi một chút. Lúc đổi mật mã... tớ đang nhìn thứ gì đó treo trên tường.')],
    'wrong-second': [D('Nước nhiều hơn lúc nãy rồi.'), B('Mình không còn nhiều thời gian.'), D('Hình như mật mã không phải một hình... mà là một đường đi. Đi theo đường tới điểm tập kết...')],
    'last-try': [D('Đây là lần cuối thôi nhé.'), B('Ừ.')],
    leave: [B('Gấu ở lại trong tủ. Mình đến chỗ cô Thảo thôi, Duyên.')],
    success: [line('Duyên', 'Mở được rồi! Cô Thảo tới rồi kìa, mình đi thôi.', { sfx: 'unlock' })],
    intervention: [line('Loa trường', 'Các lớp bắt đầu sơ tán!', { sfx: 'alarm' }), T('Bỏ lại đồ. Hai em đi cùng cô.')],
    'teacher-success': [T('Cả nhóm đi cùng cô. Từ bây giờ đừng quay lại lấy đồ nhé.')],
    'teacher-leave': [T('Để gấu lại là lựa chọn an toàn. Cả nhóm đi cùng cô nhé.')],
    'teacher-rules': [T('Ở cùng cô và các bạn. Khi đã sơ tán, mình không quay lại lấy đồ.')],
    radio: [R('Minh Anh', 'Cả lớp lên điểm tập kết trên đồi. Nghe bác Mạnh báo đường đi.'), R('Mạnh', 'Nước đã tràn qua lối phía đông. Cả nhóm tránh lối đó. Tôi đang kiểm tra đường phía bắc.'), T('Mình theo chỉ dẫn mới. Hai em đi cùng cô đến ngã rẽ nhé.')],
    'hallway-start': [T('Chạm vào cô để đi cùng cô đến ngã rẽ.')],
    'walking-bear': [D('Lần sau cô bảo đi, tớ sẽ đi ngay.')],
    'walking-no-bear': [D('Tớ vẫn lo cho Gấu. Đến chỗ an toàn rồi mình hỏi cô nhé.')],
    fork: [N('Lối phía đông có nước chảy qua và dây cảnh báo.'), R('Mạnh', 'Cô trò ra cổng phụ. Tôi đang kiểm tra cầu phía bắc.')],
    'ai-duyen-comfort': [
      D('Tớ... tớ cuống quá, quên mật mã rồi! Đó là con gấu bông kỷ niệm sinh nhật bố tặng tớ...'),
      B('Duyên, bình tĩnh nào. Tính mạng và sự an toàn của cậu mới là quan trọng nhất.'),
      B('Gấu ở trong tủ an toàn, người lớn sẽ quay lại lấy sau. Nếu tìm manh mối nhanh trên tường được thì thử một lần, còn không mình đi cùng cô ngay nhé.'),
      D('Cậu nói phải... Tớ bớt hoảng sợ rồi. Mình bình tĩnh quan sát xung quanh nào!')
    ],
    'ai-thao-safety': [
      B('Thưa cô, nếu em quên món đồ rất quý thì sao ạ?'),
      T('Em cứ đi cùng nhóm. Khi cả nhóm đã an toàn, em có thể báo lại cho cô.')
    ]
  };
})();
