<?php
header("Content-Type: application/json");

// Đọc dữ liệu JSON gửi đến
$input = json_decode(file_get_contents("php://input"), true);
$text = $input['message'] ?? '';

if (!$text) {
    echo json_encode(["error" => "Không có nội dung tin nhắn."]);
    exit;
}

// Danh sách các biểu thức linh hoạt để bắt nhiều kiểu nói khác nhau
$patterns = [
    '/gửi tin nhắn (?:cho|tới|đến)?\s*(.*?)\s*(?:với\s*nội dung|:)\s*(.+)/i',
    '/tôi muốn gửi tin nhắn (?:cho|tới|đến)?\s*(.*?)\s*:\s*(.+)/i',
    '/nhắn tin (?:cho|tới|đến)?\s*(.*?)\s*:\s*(.+)/i'
];

foreach ($patterns as $pattern) {
    if (preg_match($pattern, $text, $matches)) {
        $recipientName = trim($matches[1]);
        $message = trim($matches[2]);

        echo json_encode([
            "recipient" => $recipientName,
            "message" => $message,
            "reply" => "Bạn muốn gửi tin nhắn cho {$recipientName} với nội dung: \"{$message}\". Hãy chọn người này từ danh bạ để hoàn tất."
        ]);
        
        exit;
    }
}

// Nếu không khớp mẫu nào
echo json_encode(["error" => "Không hiểu cú pháp. Vui lòng thử dạng: gửi tin nhắn cho [Tên] với nội dung: [Nội dung]"]);
exit;
?>
