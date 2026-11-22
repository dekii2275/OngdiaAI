/**
 * OngdiaAI - Offline Heuristic Fallback Engine (DỰ PHÒNG NGOẠI TUYẾN)
 * Cung cấp phản hồi giả lập an toàn sư phạm khi không thể kết nối tới Gemini / Backend Node.js hoặc mất mạng.
 */
(function(root) {
  'use strict';

  var OfflineFallback = {
    evaluateDebrief: function(chapter, question, playerAnswer) {
      var text = String(playerAnswer || '').toLowerCase().trim();
      var passed = false;
      var score = 50;
      var feedback = '';

      // Quy tắc cốt lõi: Tính mạng con người là trên hết, từ chối tiếc của quay lại; mở rộng thuật ngữ an toàn chuyên môn
      var safetyTerms = [
        'tính mạng', 'an toàn', 'nguy hiểm', 'bảo vệ',
        'sạt lở', 'sụt lở', 'kiên cố', 'bê tông', 'tải trọng', 'giãn cách',
        'cọc neo', 'bám chắc', 'dứt khoát', 'nghiêng', 'cánh cung',
        'taluy', 'trượt', 'dòng xoáy', 'lũ', 'thoát hiểm', 'cứu nạn', 'sơ tán'
      ];
      var hasLifeSafety = safetyTerms.some(function(term) {
        return text.includes(term);
      });
      var isGreedy = text.includes('quay lại lấy') || text.includes('tiếc của') || text.includes('lấy đồ');

      if (text.length >= 8 && hasLifeSafety && !isGreedy) {
        passed = true;
        score = 85;
        feedback = '[Dự phòng ngoại tuyến] Phân tích của con rất chính xác! Luôn ghi nhớ tính mạng con người là ưu tiên số một, tuân thủ kỷ luật di tản và tương trợ đồng đội.';
      } else if (isGreedy) {
        passed = false;
        score = 30;
        feedback = '[Dự phòng ngoại tuyến] Tuyệt đối không được tiếc của quay lại vùng nguy hiểm lấy đồ dùng hay tài sản khi nước lũ và đất trượt đang dâng cao!';
      } else {
        passed = false;
        score = 45;
        feedback = '[Dự phòng ngoại tuyến] Câu trả lời cần nêu rõ lý do bảo vệ an toàn tính mạng và quan sát các dấu hiệu nguy cơ thiên tai.';
      }

      return {
        passed: passed,
        score: score,
        feedback: feedback,
        isOfflineFallback: true
      };
    },

    chatRadio: function(channel, playerMessage, context) {
      var name = 'Cô Thảo';
      var reply = 'Bác nghe rõ qua sóng radio dự phòng! Khu vực này đang có nguy cơ sạt trượt và nước dâng, hãy di chuyển khẩn trương lên điểm cao an toàn, bám sát đồng đội!';

      if (channel === 'duyen') {
        name = 'Duyên';
        reply = 'Cậu nói phải, tính mạng là quan trọng nhất! Mình bình tĩnh lại rồi. Chúng mình cùng đi với cô Thảo nhé!';
      } else if (channel === 'minh') {
        name = 'Minh';
        reply = 'Cảm ơn bạn... Bạn nói đúng, mẹ chỉ cần mình bình an trở về. Mình sẽ không tiếc bức tranh nữa, mình đi cùng các bạn!';
      } else if (channel === 'minh_anh') {
        name = 'Trưởng làng Minh Anh';
      } else if (channel === 'manh') {
        name = 'Bác Mạnh';
      } else {
        name = 'Cô Thảo';
      }

      return {
        success: true,
        channel: channel,
        speaker_name: name,
        reply_text: reply,
        ai_model: 'offline-heuristic-rule-engine',
        isOfflineFallback: true
      };
    },

    evaluateBridge: function(blueprintData) {
      return {
        success: true,
        feasibility_score: 85,
        blueprint_report: '[Dự phòng ngoại tuyến] Phác đồ vượt cầu tre: Buộc dây bảo hiểm kép, đi từng người một, bước lên dóng tre chịu lực chính, cấm nhảy hoặc chạy xô đẩy.',
        isOfflineFallback: true
      };
    },

    evaluateIncident: function(incidentReport) {
      return {
        success: true,
        dispatch_code: 'OFFLINE-DISPATCH-EMERGENCY',
        summary: '[Dự phòng ngoại tuyến] Đã ghi nhận bức điện khẩn cấp báo cáo sự cố sạt trượt và cô lập, chuyển tiếp tới chỉ huy sở.',
        isOfflineFallback: true
      };
    },

    evaluateTriage: function(caseId, triageData) {
      var data = triageData || {};
      var text = String(data.solutionText || data.solution_text || '').toLowerCase();
      var danger = false;
      var warningMsg = '';

      if (caseId === 'hypothermia' || caseId === 'case_1') {
        if (/hơ\s+(?:trực\s+tiếp\s+)?(?:vào\s+)?lửa|xoa\s+bóp\s+thật\s+mạnh/.test(text) && !/không|tránh/i.test(text)) {
          danger = true;
          warningMsg = '[Dự phòng ngoại tuyến] Sai phương pháp nguy hiểm! Tuyệt đối không được hơ lửa trực tiếp hay làm nóng đột ngột nạn nhân hạ thân nhiệt, vì sẽ gây giãn mạch ngoại vi đột ngột làm tụt huyết áp và nguy cơ loạn nhịp tim. Cần ủ ấm trung tâm từ từ bằng chăn và quần áo khô.';
        }
      } else if (caseId === 'laceration' || caseId === 'case_2') {
        if (/đắp\s+lá|bôi\s+tro|bột\s+than/.test(text) && !/không|tránh/i.test(text)) {
          danger = true;
          warningMsg = '[Dự phòng ngoại tuyến] Sai phương pháp nguy hiểm! Đắp lá cây hoặc tro than bẩn vào vết rách hở dính bùn dễ dẫn đến nhiễm trùng uốn ván hoại tử. Phải rửa sạch và sát trùng vết thương.';
        }
      } else if (caseId === 'co_hazard' || caseId === 'case_3') {
        if (/đóng\s+kín\s+cửa|tiếp\s+tục\s+đốt/.test(text) && !/không|tránh/i.test(text)) {
          danger = true;
          warningMsg = '[Dự phòng ngoại tuyến] Cực kỳ nguy hiểm! Đốt than trong phòng kín sinh khí CO không màu không mùi gây ngạt thở và tử vong nhanh chóng. Phải mở toang cửa ngay lập tức!';
        }
      }

      if (danger) {
        return {
          success: true,
          case_id: caseId,
          passed: false,
          guidance: warningMsg,
          isOfflineFallback: true
        };
      }

      return {
        success: true,
        case_id: caseId,
        passed: true,
        guidance: '[Dự phòng ngoại tuyến] Giữ ấm nạn nhân, nâng cao chi bị thương, cố định nẹp nếu nghi ngờ gãy xương và nhanh chóng báo người lớn hỗ trợ y tế chuyên trách.',
        isOfflineFallback: true
      };
    },

    classifyNpc: function(text) {
      return {
        intent: 'cooperate_safety',
        confidence: 0.9,
        reply_text: 'Cảm ơn bạn... Bạn nói đúng, mẹ chỉ cần mình bình an trở về. Mình sẽ không tiếc bức tranh nữa, mình đi cùng các bạn!',
        isOfflineFallback: true
      };
    }
  };

  if (typeof window !== 'undefined') {
    window.OfflineFallback = OfflineFallback;
  }
  if (typeof root !== 'undefined') {
    root.OfflineFallback = OfflineFallback;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = OfflineFallback;
  }
})(typeof self !== 'undefined' ? self : (typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this)));
