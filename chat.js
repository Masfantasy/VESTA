function loadChatHistory() {
  const history = localStorage.getItem('chat_history');
  return history ? JSON.parse(history) : [];
}

function saveChatHistory(history) {
  localStorage.setItem('chat_history', JSON.stringify(history));
}

async function clearChatHistory() {
  localStorage.removeItem('chat_history');
  const chatContainer = document.getElementById("chat");
  chatContainer.innerHTML = "";
  document.getElementById("historyContent").innerHTML = "";
  document.getElementById("chatHistory").style.display = "none";

  try {
    const response = await fetch("LuuLichSuCuoc_Trochuyen.php", {
      method: "POST",
      body: JSON.stringify({ clear_history: true }),
      headers: { "Content-Type": "application/json" }
    });
    const data = await response.json();
    if (data.error) {
      console.error("Lỗi khi xóa lịch sử server:", data.error);
    }
  } catch (err) {
    console.error("Lỗi khi gửi yêu cầu xóa lịch sử:", err);
  }
}

window.addEventListener('load', () => {
  const history = loadChatHistory();
  history.forEach(msg => {
    addMessage(msg.role, msg.content);
  });
});

// Danh sách từ khóa tiêu cực
const negativeKeywords = [
  'tự tử', 'chết', 'tự sát', 'tự hại', 'muốn chết', 'kết liễu', 'tự vẫn',
  'hết sống', 'không muốn sống', 'tuyệt vọng', 'bỏ cuộc'
];

// Hàm đánh giá mức độ nguy hiểm
function evaluateDangerLevel(text) {
  const lowerText = text.toLowerCase();
  let score = 0;

  const matchedKeywords = negativeKeywords.filter(keyword => lowerText.includes(keyword));
  if (matchedKeywords.length === 0) return { score: 0, keywords: [] };

  score += matchedKeywords.length * 2;

  const intensifiers = ['rất', 'quá', 'thật sự', 'hoàn toàn', 'luôn', 'ngay bây giờ'];
  if (intensifiers.some(word => lowerText.includes(word))) {
    score += 2;
  }

  if (lowerText.includes('tôi') || lowerText.includes('mình')) {
    score += 3;
  }

  score = Math.min(score, 10);

  return { score, keywords: matchedKeywords };
}

async function sendMessage() {
  const input = document.getElementById("inputMessage");
  const text = input.value.trim();
  if (!text) return;

  addMessage("user", text);
  const history = loadChatHistory();
  history.push({ role: 'user', content: text });
  saveChatHistory(history);
  input.value = "";

  // Kiểm tra từ khóa tiêu cực
  const danger = evaluateDangerLevel(text);
  if (danger.score > 0) {
    let warningMessage = `Cảnh báo: Tin nhắn của bạn chứa các từ ngữ tiêu cực (${danger.keywords.join(', ')}). Mức độ nguy hiểm: ${danger.score}/10. `;
    if (danger.score >= 7) {
      warningMessage += 'Bạn có đang ổn không? Hãy chia sẻ với ai đó bạn tin tưởng hoặc liên hệ hỗ trợ tâm lý qua số 0918918126.';
    } else if (danger.score >= 4) {
      warningMessage += 'Có vẻ bạn đang cảm thấy khó khăn. Bạn có muốn chia sẻ thêm không?';
    } else {
      warningMessage += 'Nếu bạn cần hỗ trợ, đừng ngần ngại nói với mình nhé!';
    }
    addMessage("bot", warningMessage);
    history.push({ role: 'assistant', content: warningMessage });
    saveChatHistory(history);
    speakText(warningMessage);

    // Gửi email cảnh báo nếu mức độ nguy hiểm >= 5
    if (danger.score >= 5) {
      try {
        await fetch("SendWarningEmail.php", {
          method: "POST",
          body: JSON.stringify({
            message: text,
            dangerLevel: danger.score,
            keywords: danger.keywords
          }),
          headers: { "Content-Type": "application/json" }
        });
      } catch (err) {
        console.error("Lỗi khi gửi email cảnh báo:", err);
      }
    }

    return;
  }

  // Gửi email
  const isSendEmailCommand = /gửi email (cho|tới|đến)?/i.test(text);
  if (isSendEmailCommand) {
    try {
      const response = await fetch("GuiEmail.php", {
        method: "POST",
        body: JSON.stringify({ message: text }),
        headers: { "Content-Type": "application/json" }
      });
      const data = await response.json();

      if (data.error) {
        addMessage("bot", `Lỗi: ${data.error}`);
      } else {
        addMessage("bot", data.reply || "Đã chuẩn bị gửi email.");

        if (data.email && data.subject && data.body) {
          const mailto = `mailto:${data.email}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(data.body)}`;
          window.location.href = mailto;
        }
      }

      history.push({ role: 'assistant', content: data.reply || "Đã chuẩn bị gửi email." });
      saveChatHistory(history);
      return;
    } catch (err) {
      console.error("Lỗi gửi email:", err);
      addMessage("bot", "Đã xảy ra lỗi khi gửi email.");
      return;
    }
  }

  // Gửi tin nhắn
  const isSendMessageCommand = /gửi tin nhắn (cho|tới|đến)?/i.test(text);
  if (isSendMessageCommand) {
    try {
      const response = await fetch("GuiTinNhan.php", {
        method: "POST",
        body: JSON.stringify({ message: text }),
        headers: { "Content-Type": "application/json" }
      });
      const data = await response.json();

      if (data.error) {
        addMessage("bot", `Lỗi: ${data.error}`);
      } else {
        addMessage("bot", data.reply || "Đã gửi tin nhắn.");
      }

      if (data.recipient && data.message) {
        if (typeof handleSendSMS === "function") {
          await handleSendSMS(data);
        }
      }

      history.push({ role: 'assistant', content: data.reply || "Đã gửi tin nhắn." });
      saveChatHistory(history);
      return;
    } catch (err) {
      console.error("Lỗi:", err);
      addMessage("bot", "Đã xảy ra lỗi khi gửi tin nhắn.");
      history.push({ role: 'assistant', content: "Đã xảy ra lỗi khi gửi tin nhắn." });
      saveChatHistory(history);
      return;
    }
  }

  try {
    // 1. Thêm dòng "đang soạn..." và lưu lại phần tử
    const typingDiv = addMessage("bot", "🤖 Tôi đang nghĩ một xíu...");
    let dotCount = 0;
    const maxDots = 3;
    const typingInterval = setInterval(() => {
      dotCount = (dotCount + 1) % (maxDots + 1); // 0 → 1 → 2 → 3 → 0 ...
      const dots = ".".repeat(dotCount);
      const contentDiv = typingDiv.querySelector('.message-content');
      if (contentDiv) {
        contentDiv.innerHTML = markdownToHTML(`🤖 Tôi đang nghĩ một xíu${dots}`);
      }

    }, 500);
    speakText("Để tôi nghĩ một xíu. bạn đợi tôi một chút nhé", typingDiv);
    // 2. Gửi tin nhắn đến server
    const response = await fetch("LuuLichSuCuoc_Trochuyen.php", {
      method: "POST",
      body: JSON.stringify({ message: text }),
      headers: { "Content-Type": "application/json" }
    });

    const data = await response.json();

    if (data.error) {
      typingDiv.innerHTML = markdownToHTML(`Lỗi: ${data.error}`);
      history.push({ role: 'assistant', content: `Lỗi: ${data.error}` });
      saveChatHistory(history);
    } else {
      const res = data.response[0];

      if (res.ics_data) {
        clearInterval(typingInterval);
        typingDiv.innerHTML = markdownToHTML("Đã tạo lịch uống thuốc. Đang tải file...");
        history.push({ role: 'assistant', content: "Đã tạo lịch uống thuốc. Đang tải file..." });
        saveChatHistory(history);

        const blob = new Blob([res.ics_data], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "lich-uong-thuoc.ics";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } else {
        let botReply = res.generated_text || "Không nhận được phản hồi.";
        clearInterval(typingInterval);
        const contentDiv = typingDiv.querySelector('.message-content');
        if (contentDiv) {
          contentDiv.innerHTML = markdownToHTML(botReply);
        } //  Cập nhật nội dung thay vì thêm mới
        speakText(res.generated_text, typingDiv);
        history.push({ role: 'assistant', content: res.generated_text });
        saveChatHistory(history);
      }
    }
  } catch (err) {
    console.error("Lỗi:", err);
    const errorMessage = "Đã xảy ra lỗi khi gửi tin nhắn.";
    clearInterval(typingInterval);
    typingDiv.innerHTML = markdownToHTML(errorMessage); //  cập nhật lại
    history.push({ role: 'assistant', content: errorMessage });
    saveChatHistory(history);
  }
}

function addMessage(role, content) {
  const chatContainer = document.getElementById("chat");
  const messageDiv = document.createElement("div");
  messageDiv.classList.add("message", role === "user" ? "user" : "bot");

  const messageContent = document.createElement("div");
  messageContent.classList.add("message-content");
  messageContent.innerHTML = markdownToHTML(content);
  messageDiv.appendChild(messageContent);

  // Nếu là bot → thêm sẵn nút tắt đọc (ẩn đi, để sau này hiển thị thủ công)
  if (role === "bot") {
    const stopBtn = document.createElement("button");
    stopBtn.textContent = "🔇 Tắt đọc";
    stopBtn.classList.add("stop-speaking-btn");
    stopBtn.style.display = "none";

    stopBtn.addEventListener("click", () => {
      speechSynthesis.cancel();
      stopBtn.style.display = "none";
    });

    messageDiv.appendChild(stopBtn);
  }

  chatContainer.appendChild(messageDiv);
  chatContainer.scrollTop = chatContainer.scrollHeight;

  return messageDiv;
}




function markdownToHTML(text) {
  if (!text) return "";

  // 1. Làm sạch dấu ngoặc kép nếu có
  text = text.trim();
  if (text.startsWith('"') && text.endsWith('"')) {
    text = text.slice(1, -1);
  }

  // 2. Thay thế ký tự đặc biệt
  text = text.replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Gạch ngang: --- hoặc ***
  text = text.replace(/^-{3,}$|^\*{3,}$/gm, "<hr>");

  // Tiêu đề: #### → h4, ### → h3, ## → h2, # → h1
  text = text.replace(/^#### (.+)$/gm, "<h4>$1</h4>");
  text = text.replace(/^### (.+)$/gm, "<h3>$1</h3>");
  text = text.replace(/^## (.+)$/gm, "<h2>$1</h2>");
  text = text.replace(/^# (.+)$/gm, "<h1>$1</h1>");




  // Xuống dòng: \n => <br>
  text = text.replace(/\n/g, "<br>");




  // Gạch đầu dòng
  text = text.replace(/^\s*[-*+] (.+)$/gm, "<li>$1</li>");
  text = text.replace(/(<li>.+<\/li>)/gms, "<ul>$1</ul>"); // wrap trong <ul>



  // Code block: ```code```
  text = text.replace(/```([\s\S]*?)```/g, "<pre><code>$1</code></pre>");

  // Inline code: `code`
  text = text.replace(/`([^`]+?)`/g, "<code>$1</code>");

  // Link: [text](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

  // Bold + italic: ***text***
  text = text.replace(/\*\*\*(.+?)\*\*\*/g, "<b><i>$1</i></b>");

  // Bold: **text**
  text = text.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");

  // Italic: *text*
  text = text.replace(/\*(.+?)\*/g, "<i>$1</i>");

  // Strikethrough: ~~text~~
  text = text.replace(/~~(.+?)~~/g, "<s>$1</s>");

  text = text.replace(/\n/g, "<br>");
  text = text.replace(/(<br>\s*){2,}/g, "<br>");

  text = text.replace(/^###\s*$/gm, ''); // loại bỏ tiêu đề trống


  // Xoá <br> ngay sau các thẻ tiêu đề h1-h6
  text = text.replace(/(<\/h[1-6]>)\s*<br>/g, '$1');


  return text;
}


async function showChatHistory() {
  const historyContent = document.getElementById("historyContent");
  historyContent.innerHTML = "";
  const history = loadChatHistory();
  history.forEach(msg => {
    const div = document.createElement("div");
    div.classList.add("message", msg.role === "user" ? "user" : "bot");

    var content = markdownToHTML(msg.content);
    div.innerHTML = content;
    historyContent.appendChild(div);
  });
  document.getElementById("chatHistory").style.display = "block";
}

function hideChatHistory() {
  document.getElementById("chatHistory").style.display = "none";
}

function removeEmojisAll(text) {
  return text
    // Các khối emoji Unicode
    .replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDF00-\uDFFF]|\uD83D[\uDC00-\uDEFF]|\uD83E[\uDD00-\uDDFF]|\uFE0F|\u200D)/g, '')
    .replace(/[\u{1F300}-\u{1F6FF}]/gu, '')
    .replace(/[\u{1F900}-\u{1F9FF}]/gu, '')
    .replace(/[\u{1FA70}-\u{1FAFF}]/gu, '')
    .replace(/[\u{1F680}-\u{1F6FF}]/gu, '')
    .replace(/[\u{2600}-\u{26FF}]/gu, '')
    .replace(/[\u{2700}-\u{27BF}]/gu, '')
    .replace(/[\u{24C2}-\u{1F251}]/gu, '');
}
function stripSpecial(text) {
  return text.replace(/[^a-zA-Z0-9 .,!?@%()\-_:;\"'áàảãạâấầẩẫậăắằẳẵặéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵđĐ\n\r]/g, "");
}
function cleanTextForTTS(text) {
  text = removeEmojisAll(text);
  text = stripSpecial(text);
  return text;
}
// function speakText(text, containerDiv = null) {
//   if ('speechSynthesis' in window) {
//     // 1. Huỷ giọng đang đọc hiện tại (nếu có)
//     speechSynthesis.cancel();

//     // 2. Làm sạch nội dung (nếu có hàm)
//     if (typeof cleanTextForTTS === 'function') {
//       text = cleanTextForTTS(text);
//     }

//     // 3. Xác định ngôn ngữ và giọng
//     const lang = typeof detectLang === 'function' ? detectLang(text) : 'vi-VN';
//     const voice = typeof getVoiceByLang === 'function' ? getVoiceByLang(lang) : null;

//     // 4. Tạo câu đọc
//     const utterance = new SpeechSynthesisUtterance(text);
//     utterance.lang = lang;
//     utterance.voice = voice;
//     utterance.rate = 1.2;

//     // 5. Hiện / ẩn nút "Tắt đọc"
//     utterance.onstart = () => {
//       if (containerDiv) {
//         const stopBtn = containerDiv.querySelector('.stop-speaking-btn');
//         if (stopBtn) stopBtn.style.display = 'inline-block';
//       }
//     };

//     utterance.onend = () => {
//       if (containerDiv) {
//         const stopBtn = containerDiv.querySelector('.stop-speaking-btn');
//         if (stopBtn) stopBtn.style.display = 'none';
//       }
//     };

//     // 6. Bắt đầu đọc
//     console.log('Text before speak:', text, '| lang:', lang, '| voice:', voice ? voice.name : 'Default');
//     speechSynthesis.speak(utterance);
//   } else {
//     console.warn("Trình duyệt không hỗ trợ Text-to-Speech.");
//   }
// }
function speakText(text, containerDiv = null) {
  if ('speechSynthesis' in window) {
    // 1. Huỷ giọng đang đọc hiện tại (nếu có)
    speechSynthesis.cancel();

    // 2. Làm sạch nội dung (nếu có hàm)
    if (typeof cleanTextForTTS === 'function') {
      text = cleanTextForTTS(text);
    }

    // 3. Xác định ngôn ngữ và giọng
    const lang = typeof detectLang === 'function' ? detectLang(text) : 'vi-VN';
    const voice = getVoiceByLang(lang);

    // 4. Tạo câu đọc
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.voice = voice;
    utterance.rate = 1.2;

    // 5. Hiện / ẩn nút "Tắt đọc"
    utterance.onstart = () => {
      if (containerDiv) {
        const stopBtn = containerDiv.querySelector('.stop-speaking-btn');
        if (stopBtn) stopBtn.style.display = 'inline-block';
      }
    };

    utterance.onend = () => {
      if (containerDiv) {
        const stopBtn = containerDiv.querySelector('.stop-speaking-btn');
        if (stopBtn) stopBtn.style.display = 'none';
      }
    };

    // 6. Bắt đầu đọc
    console.log('Text before speak:', text, '| lang:', lang, '| voice:', voice ? voice.name : 'Default');
    speechSynthesis.speak(utterance);
  } else {
    console.warn("Trình duyệt không hỗ trợ Text-to-Speech.");
  }
}

// function detectLang(text) {
//   // Nếu có dấu tiếng Việt thì là tiếng Việt
//   if (/[ăâêôơưđáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i.test(text)) {
//     return "vi-VN";
//   }
//   // Có thể bổ sung nhận diện tiếng Nhật, Trung... nếu muốn
//   return "en-US"; // Mặc định là tiếng Anh
// }
function detectLang(text) {
  // Kiểm tra tiếng Việt theo dấu tiếng Việt
  if (/[ăâêôơưđáàảãạấầẩẫậắằẳẵặéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵ]/i.test(text)) {
    return "vi-VN"; // Trả về tiếng Việt nếu có dấu
  }

  // Kiểm tra các từ khóa để xác định ngôn ngữ tiếng Anh
  if (/^[a-zA-Z\s]+$/.test(text)) {
    return "en-US"; // Nếu tất cả là ký tự Latin
  }

  // Có thể mở rộng nhận diện cho các ngôn ngữ khác nếu cần

  return "en-US"; // Mặc định là tiếng Anh
}

// function getVoiceByLang(lang) {
//   const voices = speechSynthesis.getVoices();

//   // Kiểm tra nếu là tiếng Việt và chọn giọng Google Tiếng Việt nếu có
//   if (lang === "vi-VN") {
//     const viVoice = voices.find(v => v.name.includes("Google Tiếng Việt") || v.name.includes("HoaiMy"));
//     if (viVoice) return viVoice;
//   }

//   // Tìm giọng đúng ngôn ngữ
//   return voices.find(v => v.lang === lang) || voices[0]; // Dùng voice đầu tiên nếu không tìm được
// }
function getVoiceByLang(lang) {
  const voices = speechSynthesis.getVoices();

  // Kiểm tra nếu là tiếng Việt và chọn giọng Google Tiếng Việt hoặc HoaiMy nếu có
  if (lang === "vi-VN") {
    // Ưu tiên giọng Google Tiếng Việt
    const viVoice = voices.find(v => v.name.includes("Google Tiếng Việt"));
    if (viVoice) return viVoice;

    // Nếu không có giọng Google Tiếng Việt thì thử với HoaiMy
    const hoaiMy = voices.find(v => v.name.includes("HoaiMy"));
    if (hoaiMy) return hoaiMy;
  }

  // Tìm giọng đúng ngôn ngữ, nếu không có giọng thích hợp, trả về voice đầu tiên
  return voices.find(v => v.lang === lang) || voices[0];
}
