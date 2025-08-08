<?php
header("Content-Type: application/json");

$input = json_decode(file_get_contents("php://input"), true);
$text = $input['message'] ?? '';

if (!$text) {
  echo json_encode(["error" => "Không có nội dung."]);
  exit;
}

// Ví dụ lệnh: gửi email cho someone@example.com với tiêu đề: Chào bạn và nội dung: Đây là nội dung email
$pattern = '/gửi email (?:cho|tới|đến)?\s*([^\s]+) với tiêu đề (.*?) và nội dung (.+)/i';
if (preg_match($pattern, $text, $matches)) {
  $email = trim($matches[1]);
  $subject = trim($matches[2]);
  $body = trim($matches[3]);

  echo json_encode([
    "email" => $email,
    "subject" => $subject,
    "body" => $body,
    "reply" => "Bạn muốn gửi email đến {$email} với tiêu đề \"{$subject}\" và nội dung: \"{$body}\""
  ]);
  exit;
}

echo json_encode(["error" => "Không hiểu cú pháp. Vui lòng thử dạng: gửi email cho [email] với tiêu đề: [...] và nội dung: [...]"]);
exit;
?>
