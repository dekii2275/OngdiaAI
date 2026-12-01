# Playtest mobile và phương án sửa Cơn Mưa Lớn

**Ngày rà soát** 01/12/2026 · **Bản game** `feat/gd0-mobile-perf` tại `d59732a`

## 1. Kết luận

- **Câu chuyện dài ở đoạn vào game, rõ nhất ở Chương 1.** Từ nút bắt đầu đến lựa chọn đầu tiên với Duyên cần 38 lần chạm “Tiếp tục” và một lần chạm để bắt chuyện. Chương 2–5 mở đầu bằng 3–4 lượt khi vào trực tiếp. Ở các chương sau, nhịp chậm chủ yếu đến từ việc đọc chỉ dẫn, mở nhiều bảng và giải các câu đố lặp dạng. Đây là dấu hiệu có thể làm người chơi mất hứng, cần kiểm chứng với học sinh.
- **Bố cục cảm ứng còn lỗi dù đã cải thiện dung lượng tải.** Ở Chương 3 và 5, tâm một số nút nằm dưới nút khác. Ở tư thế ngang, các tương tác chính có thể nằm dưới mép màn hình. Cảnh vẫn hiển thị, nhưng nhãn dài và bảng nhiệm vụ chiếm chỗ người chơi cần để quan sát.
- **Dung lượng mở màn đã qua ngân sách hiện tại.** Sáu trang tải khoảng 287–687 KiB mỗi trang trong phép đo cục bộ chưa cache, dưới ngưỡng 2 MiB. Chưa có số đo độ mượt, nhiệt máy hay trải nghiệm trên mạng yếu và điện thoại thật.
- **Nên sửa Chương 1 và Chương 3 trước.** Chương 1 là nơi người chơi quyết định có muốn chơi tiếp. Chương 3 có một cảnh đủ điển hình để thử bố cục dùng chung và một câu đố nhận diện dấu hiệu có thể chuyển từ đọc sang thao tác ngay trên ảnh.

## 2. Phạm vi kiểm tra

Chạy bản web thật qua Node trên localhost, dùng Chrome headless mô phỏng chạm ở 390 × 780 dọc, 360 × 640 dọc và 800 × 370 ngang. Kiểm tra màn mở đầu của cả 5 chương, một số cảnh giữa/cuối và phân đoạn **Sau Cơn Mưa**. Dùng ảnh chụp, tọa độ nút và phần tử thực sự nhận chạm để đối chiếu. Với các cảnh Vết nứt sườn dốc, Cầu tre và Hội trường, nạp trạng thái lưu thử nghiệm để vào thẳng cảnh. Một số phép đo có cuộn để đưa nút vào khung nhìn.

Chạy lại hai bộ QA Chrome có sẵn của Chương 1 và 2, chỉ đổi nơi xuất ảnh thử nghiệm. Cả hai đạt, gồm các nhánh của Chương 1, câu đố và điều kiện mở đường Chương 2, lưu/quay lại và chuyển từ Chương 1 sang Chương 2. Vòng rà này chưa chơi liên tục từ Chương 3 đến chứng nhận cuối Chương 5, chưa đo với học sinh và chưa xác minh Gemini live, bàn phím ảo, giọng tiếng Việt hay FPS trên điện thoại thật. [QA Chương 1 và bản đồ](../../tests/browser-smoke.cjs) · [QA Chương 2](../../tests/chapter02-browser.cjs)

Ảnh ghi chú được dùng để nắm mục tiêu ưu tiên điện thoại, nhóm học sinh và bối cảnh giáo dục phòng tránh thiên tai. Ý tưởng về nhân vật, giọng nói, dữ liệu và phân cấp tình huống là bối cảnh sản phẩm cho vòng rà này.

## 3. Đi qua từng chương

| Khu vực | Phát hiện | Phương án sửa |
| --- | --- | --- |
| **Chương 1 · Lớp 4B** | Mở đầu có 17 lượt thoại, rồi 21 lượt khi nói chuyện với Duyên mới đến lựa chọn. Nhiều lượt là câu đệm như “Ừ?”, “...” hoặc lời báo lặp. Trên 390 px, tâm điểm chạm **Sơ đồ sơ tán** và **Tủ của Duyên** nằm ngoài khung nhìn khi vừa vào lớp. Camera đi theo nhân vật, nên người chơi cần biết cách đưa camera sang phải. Nút **Để gấu lại, mình đi chờ cô** vẫn mở nhánh có thể thử mật mã một lần. | Mở bằng một cảnh ngắn rồi cho chạm Duyên. Thêm danh sách việc có thể làm đồng bộ với camera, trước mắt có **Nói chuyện với Duyên** và **Xem sơ đồ** ở đúng giai đoạn. Cho nút **Đi cùng cô ngay** thực hiện đúng lựa chọn. Nếu giữ câu đố, cho quan sát sơ đồ và thử khóa trong tình huống có ngữ cảnh rõ, trước khi bắt đầu sơ tán. [Thoại](../../web/js/story.js#L7) · [Camera và lựa chọn](../../web/js/game.js#L170) |
| **Chương 2 · Ba con đường** | So sánh ba tuyến có mục tiêu học tập rõ. Luồng QA đi qua **8 câu đố**. Riêng để mở lượt qua Cầu Bắc, game yêu cầu đủ **13 dấu hiệu**, gặp bác Mạnh, đánh giá hai tuyến còn lại và giải câu đố cầu. Bảng hiện tại báo khu vực còn thiếu, nên vẫn có lúc phải quay lại dò xem thiếu điểm nào. Mũi tên trên cảm ứng dùng hai lần chạm để hiện tên rồi đi. Đố ghép khoảng cách ở ngã ba đưa đủ cặp ngay trong đề và gợi ý. | Dùng một bảng so sánh 3 tuyến, hiển thị dấu hiệu đã thấy và việc tiếp theo. Cho xem rõ tên đích và trạng thái mở/khóa ngay cạnh nút. Gộp ghép khoảng cách vào lúc xem bản đồ. Giữ các dấu hiệu cần để giải thích quyết định và chuyển chứng cứ bổ sung sang Sổ tay. [Điều kiện qua cầu](../../web/js/chapter02-data.js#L32) · [Bản đồ và Sổ tay](../../web/js/chapter02.js#L816) · [Câu đố](../../web/js/chapter02-puzzles.js#L10) |
| **Chương 3 · Vết nứt sườn đồi** | Trên 390 × 780, tâm **Nước đục sủi tăm** rơi vào **Đánh giá nguy cơ taluy**. Lối **Tới khúc cua suối bùn** xuống gần từng từ, cao khoảng 202 px. Câu “Nhận diện tam giác cảnh báo sạt lở” yêu cầu ghép ba ô chọn với thuật ngữ như “áp lực nước lỗ rỗng”, trong khi gợi ý đã liệt kê các cặp. Bấm xác nhận khi chưa chọn gì cũng nhận thông báo sai chung. | Dùng điểm đánh dấu ngắn trên ảnh và danh sách cùng tên bên dưới. Cho chạm vào dấu hiệu để mở ảnh cận cảnh, rồi chọn một cách báo cho cô hoặc trưởng làng. Dùng ngôn ngữ dễ quan sát, chẳng hạn **đất nứt**, **cây nghiêng**, **nước đục rỉ ra**. Chỉ mở gợi ý theo yêu cầu và báo rõ mục nào còn bỏ trống. [Điểm tương tác](../../web/js/chapter03-data.js#L20) · [Câu đố và chấm](../../web/js/chapter03.js#L625) |
| **Chương 4 · Cứu bạn Minh** | Tình huống thuyết phục Minh có lựa chọn mang ý nghĩa. Bảng cầu tre lại mở bằng tiêu đề tiếng Anh, mô tả kỹ thuật và kết quả dài. Ở 390 × 780 phải cuộn bảng mới tới nút bắt đầu. Chạm giữ nút bước có tác dụng, đạt 17% trong lần thử ngắn. Khi xoay ngang, các nút bước và chỉnh hướng ở dưới vùng nhìn đầu tiên của bảng. | Thử đặt quyết định với Minh ngay sau 1–2 lượt thoại. Cho chọn câu ngắn hoặc tự nói. Rút bảng cầu tre thành vài nhận định dễ hiểu, đưa chi tiết cho giáo viên vào phần mở rộng. Đặt điều khiển cạnh thanh tiến độ ở cả hai hướng màn hình. Nếu giữ cơ chế phối hợp, cho lựa chọn chơi một tay. Rà nội dung tình huống cầu trước khi chốt cơ chế. [Bảng và điều khiển cầu tre](../../web/js/chapter04.js#L335) |
| **Chương 5 · Đỉnh đồi an toàn** | Ở 360 × 640, tâm **Báo danh qua cổng** bị **Dẫn đoàn qua Cổng** che. Ở Hội trường trên 390 × 780, tâm **Bản tin truyền thanh thôn** bị **Cấp cứu 3 ca sau bão** che. Màn sơ cứu có ba tab dài, mô tả, ô nhập và gợi ý dài trong cùng bảng. Câu báo danh gọi nhóm là “trường THCS” trong khi mở đầu là lớp 4B. | Gộp báo danh và dẫn đoàn thành một bước xác nhận cả nhóm. Đưa mô-đun tổng kết và điện báo chi tiết vào mục mở rộng nếu giáo án cho phép. Tách từng tình huống trong phần sơ cứu cho dễ đọc, kèm lựa chọn rõ ràng phù hợp lứa tuổi sau khi được duyệt nội dung. Thống nhất lớp, trường và cách gọi nhân vật. [Điểm tương tác](../../web/js/chapter05-data.js#L7) · [Câu báo danh](../../web/js/chapter05-puzzles.js#L5) · [Bảng sơ cứu](../../web/js/chapter05.js#L645) |
| **Sau Cơn Mưa · Lớp 3–5** | Mẫu nhịp kể tốt nhất trong vòng rà. Có thể bắt đầu thẳng, hoặc xem đoạn giới thiệu 12 giây và bỏ qua. Một lượt của cô Hương đưa ngay tới ba lựa chọn, có lựa chọn “Em chưa biết nói thế nào” ở bước kế tiếp. Tuy nhiên, ở 390 px ba nhãn quan sát tụ bên phải và che một phần nhãn nhau, thanh trên xuống nhiều dòng. | Giữ nhịp vào quyết định và nút xin trợ giúp. Dùng dấu có số trên ảnh kèm danh sách đọc được bên dưới, rút thanh trên thành biểu tượng có nhãn truy cập. Dùng phân đoạn này làm mẫu về lượng thoại và hỗ trợ cho tuyến tiểu học. [Mở đầu và lựa chọn](../../web/js/sau-con-mua-ui.js#L826) · [Vị trí điểm quan sát](../../web/sau-con-mua.html#L63) |

### Điểm cần duyệt trước khi sửa nội dung

Câu đố Chương 3 dùng “dưới đầu gối” để quyết định bước vào đoạn nước tràn. Chương 4 thưởng hoàn thành thử thách vượt cầu tre rung trên dòng lũ. Chương 5 trình bày phản hồi AI dưới tên Hội Chữ thập đỏ. Các màn này có thể khiến trẻ ghi nhớ một ngưỡng hoặc một thao tác trong game như quy tắc áp dụng ngoài đời. Nhờ người phụ trách giáo dục phòng chống thiên tai và người có chuyên môn sơ cứu duyệt mục tiêu, phương án và phản hồi trước khi dùng với học sinh. Phương án sản phẩm là cho các em nhận diện, báo người lớn và làm theo chỉ dẫn đã được duyệt. Phản hồi AI có thể diễn đạt lại nội dung đã duyệt theo ngôn ngữ phù hợp. [Câu đố khúc cua](../../web/js/chapter03-puzzles.js#L34) · [Cầu tre](../../web/js/chapter04.js#L497) · [Sơ cứu](../../web/js/chapter05.js#L645)

## 4. Hiệu năng và khả năng đọc

| Tải qua mạng khi mở trang thử nghiệm | Ch. 1 | Ch. 2 | Ch. 3 | Ch. 4 | Ch. 5 | Sau Cơn Mưa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lưu lượng CDP, KiB làm tròn | 687 | 508 | 406 | 464 | 436 | 287 |

Script chạy ở 390 × 780, DPR 2, tắt cache trình duyệt và bỏ qua service worker. Cửa sổ đo gồm tải trang và khoảng quan sát sau thao tác mở đầu do script thực hiện. Kết quả phản ánh dung lượng tải qua localhost, chưa tính precache của service worker và dữ liệu suốt hành trình. Giữ ngân sách 2 MiB/trang. Ở vòng nghiệm thu, đo thêm thời gian đến thao tác đầu tiên, precache và giật khi chuyển cảnh trên máy thật. [Script đo dung lượng](../../tests/budget-browser.cjs) · [Service worker](../../web/service-worker.js)

**Ưu tiên đồ họa là giúp đọc cảnh.** Ở 800 × 370, bấm bắt đầu Chương 1 làm thoại hiện từ khoảng y = 455 px, dưới mép màn hình. Màn chơi đầu của Chương 3 và 4 có chiều cao tài liệu khoảng 763 px và tâm toàn bộ các điểm tương tác bắt đầu dưới đáy viewport khi trang chưa cuộn. Ở 360 px, bảng mục tiêu có thể che một phần tiêu đề cảnh dài. Người chơi vẫn cuộn xuống được, nhưng mất liên hệ giữa toàn cảnh, nhiệm vụ và các nút. Ảnh nền tạo không khí mưa tốt. Khi dùng ảnh để dạy nhận diện dấu hiệu, cần chỉnh khung cắt theo điểm quan sát, có thể mở cận cảnh và làm rõ chi tiết bằng tương phản cục bộ. [Bố cục chung](../../web/mobile-layout.css) · [Bố cục cảnh Chương 3](../../web/chapter03.css#L70)

## 5. Kế hoạch triển khai đề xuất

### P0 · Rút mở đầu và sửa lỗi chạm

1. **Chương 1:** từ `17 + 21` lượt trước quyết định xuống tối đa **6 lượt**. Ví dụ mở bằng một thẻ “Mưa lớn. Lớp 4B chuẩn bị sơ tán”, loa trường nói một lượt, sau đó cho chạm Duyên. Duyên nói “Gấu còn trong tủ”, người chơi chọn ngay việc cần làm. Gộp đoạn bộ đàm 17 lượt về thông tin làm thay đổi quyết định, chẳng hạn đường phía đông đã đóng và nhóm cần theo cô. Cho đọc lại bối cảnh trong Sổ tay.
2. **Chương 3:** thử bố cục cảnh và bảng thao tác riêng. Trên màn dọc đặt nhiệm vụ một dòng, vùng cảnh, rồi các nút theo thứ tự cần làm. Trên màn ngang ngắn đặt cảnh bên cạnh bảng thao tác cuộn độc lập. Nhãn trên ảnh chỉ dùng biểu tượng hoặc 1–3 từ. Vùng chạm dự kiến từ 44 × 44 CSS px, có khoảng cách và tên truy cập. Khi bảng hoặc bàn phím mở, nút chính vẫn có thể thấy hoặc cuộn tới rõ ràng.
3. **Sửa các điểm chạm cụ thể của Chương 5** ở cổng và hội trường ngay khi có cách bố trí thử ổn định. Cảnh nào còn dùng nhãn tuyệt đối cần kiểm tra chạm ở tâm và mép từng mục. Tiếp tục giữ lưu/khôi phục tiến trình và đường chơi với bàn phím khi đổi bố cục.

### P1 · Để người chơi ra quyết định sớm hơn

1. Thay một câu đố Chương 3 theo nhịp **nhìn dấu hiệu → chọn việc làm → thấy phản hồi**. Ví dụ “Em thấy gì bên đường?” cho chạm một chi tiết trên ảnh cận cảnh, rồi “Em sẽ báo gì với cô?” chọn một câu ngắn. Nếu chọn sai, phản hồi dựa trên dấu hiệu vừa thấy, chỉ đúng vùng cần quan sát ở lần gợi ý sau. Đo thử trước khi đổi các câu còn lại.
2. Gộp lời nói lặp vào phản hồi thao tác. Mỗi cảnh giữ 1–2 câu về điều mới xảy ra và một hành động rõ ràng. Những nội dung cần học hoặc xem lại có thể hiện trong thẻ nhắc cuối cảnh. Chương 2 vẫn giữ việc so sánh các tuyến. Chương 4 dành trọng tâm cho lựa chọn với Minh. Chương 5 dành phần kết cho xác nhận cả nhóm và nhắc lại một bài học.
3. Ưu tiên tuyến tiểu học với câu ngắn, chi tiết nhìn được và nút trợ giúp giống Sau Cơn Mưa. Chỉ đưa từ chuyên môn hoặc bài tự luận vào phần học nâng cao. Câu trả lời ngắn và thao tác chạm hoàn thành được luồng chính ngay cả khi thiết bị thiếu giọng đọc hoặc mất kết nối AI.

### P2 · Nhân rộng bố cục và kiểm tra máy thật

Áp dụng phần bố cục đã thử sang các chương còn lại, thu gọn lớp hiệu ứng khi đọc hoặc làm câu đố, và kiểm tra tải lạnh/tải lại với PWA. Tận dụng kế hoạch đã có trong repo cho phần bố cục và cơ chế câu đố. Thứ tự triển khai theo những lỗi vừa tái hiện và kết quả thử với học sinh. [Kế hoạch bố cục mobile-first](../superpowers/plans/2026-11-30-gd1-bo-cuc-mobile-first.md) · [Kế hoạch gameplay](../superpowers/plans/2026-11-30-gd3-nang-cap-gameplay.md)

## 6. Tiêu chí nghiệm thu vòng đầu

| Kiểm tra | Tiêu chí đề xuất |
| --- | --- |
| **Vào được việc nhanh** | Chương 1 tới lựa chọn đầu trong tối đa 6 lượt thoại và trong 45 giây khi chơi thử lần đầu. Đo riêng thời gian tới lần tương tác có ý nghĩa và thời gian tới lựa chọn đầu, gồm cả thời gian đọc. |
| **Chạm đúng** | 360 × 640, 390 × 780 và 800 × 370 đều có đường thao tác tới mọi mục bắt buộc. Nút chính và nhiệm vụ đọc được ở trạng thái mở đầu. Tâm vùng chạm của một mục không mở mục khác. Kiểm tra cả khi xoay giữa hội thoại, câu đố và thử thách giữ nút. |
| **Hiểu nhiệm vụ** | Với 5–8 học sinh chơi lần đầu và có giáo viên quan sát, mục tiêu ít nhất 80% kể được việc cần làm sau lần đọc đầu và giải thích được một dấu hiệu làm họ đổi quyết định. Ghi các lần hỏi lại, chạm hụt, dùng gợi ý và bỏ dở. Mẫu nhỏ dùng để tìm lỗi, rồi mới đo rộng hơn. |
| **Chơi được trên điện thoại thật** | Chạy một vòng trên Android cấu hình thấp và iPhone, ở cả hai hướng. Đo tải lạnh, mở lại và chuyển cảnh, đối chiếu ngân sách 2 MiB/trang bằng cùng script. Kiểm tra thêm bàn phím, lưu tiếp, giảm chuyển động và đường hoàn thành khi giọng nói hoặc AI lỗi. |
| **Giữ đúng bài học** | Giáo viên và người phụ trách chuyên môn duyệt tình huống trọng yếu, câu trả lời được thưởng và thông điệp trẻ nhớ sau màn. QA Chương 1–2 tiếp tục đạt và có thêm lượt chạm thật đi từ Chương 3 đến phần kết Chương 5. |
