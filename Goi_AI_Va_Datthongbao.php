<?php
// session_start();

// header('Content-Type: application/json');

// // Hàm chuyển đổi chuỗi giờ tiếng Việt sang định dạng HH:MM 24h chuẩn
// function parseVietnameseTime($text) {
//     $text = mb_strtolower(trim($text));

//     // Nếu đúng định dạng HH:MM
//     if (preg_match('/^(\d{1,2}):(\d{2})$/', $text, $matches)) {
//         $h = (int)$matches[1];
//         $m = (int)$matches[2];
//         if ($h >= 0 && $h < 24 && $m >= 0 && $m < 60) {
//             return sprintf('%02d:%02d', $h, $m);
//         }
//     }

//     // Nếu dạng tiếng Việt như “8 giờ tối” hoặc “7 giờ sáng”
//     if (preg_match('/(\d{1,2})\s*giờ(?:\s*(sáng|trưa|chiều|tối))?/', $text, $matches)) {
//         $hour = (int)$matches[1];
//         $period = $matches[2] ?? '';

//         switch ($period) {
//             case 'sáng':
//                 break;
//             case 'trưa':
//                 if ($hour != 12) $hour += 12;
//                 break;
//             case 'chiều':
//             case 'tối':
//                 if ($hour < 12) $hour += 12;
//                 break;
//         }

//         if ($hour >= 0 && $hour < 24) {
//             return sprintf('%02d:00', $hour);
//         }
//     }

//     return false;
// }

// $apiKey = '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';

// $inputData = json_decode(file_get_contents('php://input'), true);
// $question = trim($inputData['message'] ?? '');

// if (!$question) {
//     echo json_encode(['response' => [['generated_text' => 'Vui lòng nhập câu hỏi hoặc yêu cầu.']]]);
//     exit;
// }

// // Khởi tạo session đặt lịch nếu chưa có
// if (!isset($_SESSION['med_schedule'])) {
//     $_SESSION['med_schedule'] = [
//         'step' => 0,
//         'hour' => null,
//         'days' => []
//     ];
// }

// $schedule = &$_SESSION['med_schedule'];

// // Kiểm tra yêu cầu hủy
// $cancel_keywords = ['hủy', 'không tạo', 'thoát', 'dừng', 'bỏ qua'];
// foreach ($cancel_keywords as $kw) {
//     if (mb_stripos($question, $kw) !== false) {
//         $_SESSION['med_schedule'] = ['step' => 0, 'hour' => null, 'days' => []];
//         $schedule = &$_SESSION['med_schedule'];
//         break;
//     }
// }

// // Nếu không chứa từ "đặt lịch" thì reset lại luồng
// if ($schedule['step'] === 0) {
//     if (stripos($question, 'đặt lịch') === false) {
//         $_SESSION['med_schedule'] = ['step' => 0, 'hour' => null, 'days' => []];
//         $schedule = &$_SESSION['med_schedule'];
//     }
// }

// // Nếu đang trong luồng đặt lịch, tiếp tục xử lý
// if ($schedule['step'] > 0) {
//     if (preg_match('/\b(hủy|dừng|thoát|stop)\b/i', $question)) {
//         $_SESSION['med_schedule'] = ['step' => 0, 'hour' => null, 'days' => []];
//         $schedule = &$_SESSION['med_schedule'];
//     }
// }

// switch ($schedule['step']) {
//     case 0:
//         if (preg_match('/\b(đặt lịch)\b/iu', $question)) {
//             $schedule['step'] = 1;
//             echo json_encode(['response' => [['generated_text' => 'Bạn muốn đặt lịch mấy giờ? Vui lòng nhập giờ theo định dạng 24h, ví dụ: 08:00']]]);
//             exit;
//         }
//         break;

//     case 1:
//         $parsed_time = parseVietnameseTime($question);
//         if ($parsed_time !== false) {
//             $schedule['hour'] = $parsed_time;
//             $schedule['step'] = 2;
//             echo json_encode(['response' => [['generated_text' => 'Bạn muốn đặt lịch vào những ngày nào? (ví dụ: thứ 2, thứ 4, thứ 6 hoặc tất cả các ngày)']]]);
//             exit;
//         } else {
//             echo json_encode(['response' => [['generated_text' => 'Giờ không hợp lệ, vui lòng nhập lại theo định dạng 24h hoặc dạng tiếng Việt (ví dụ: 08:00, 8 giờ tối, 20h30).']]]);
//             exit;
//         }
//         break;

//     case 2:
//         $days_raw = mb_strtolower($question);
//         $valid_days_map = [
//             'thứ 2' => 'Monday',
//             'thứ 3' => 'Tuesday',
//             'thứ 4' => 'Wednesday',
//             'thứ 5' => 'Thursday',
//             'thứ 6' => 'Friday',
//             'thứ 7' => 'Saturday',
//             'chủ nhật' => 'Sunday',
//             'tất cả các ngày' => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
//         ];

//         $days = [];

//         if (isset($valid_days_map[$days_raw])) {
//             $days = is_array($valid_days_map[$days_raw]) ? $valid_days_map[$days_raw] : [$valid_days_map[$days_raw]];
//         } else {
//             $parts = preg_split('/\s*(,|và|;)\s*/u', $days_raw, -1, PREG_SPLIT_NO_EMPTY);
//             foreach ($parts as $part) {
//                 $part = trim($part);
//                 if (isset($valid_days_map[$part])) {
//                     $mapped = $valid_days_map[$part];
//                     $days = array_merge($days, is_array($mapped) ? $mapped : [$mapped]);
//                 }
//             }
//         }

//         $days = array_unique($days);

//         if (empty($days)) {
//             echo json_encode(['response' => [['generated_text' => 'Ngày không hợp lệ hoặc không rõ. Vui lòng nhập lại (ví dụ: thứ 2, thứ 4, thứ 6 hoặc tất cả các ngày)']]]);
//             exit;
//         }

//         $schedule['days'] = $days;

//         $ics_content = "BEGIN:VCALENDAR
// VERSION:2.0
// PRODID:-//My Scheduler//EN
// CALSCALE:GREGORIAN
// METHOD:PUBLISH
// ";

//         $byday_map = [
//             'Monday' => 'MO',
//             'Tuesday' => 'TU',
//             'Wednesday' => 'WE',
//             'Thursday' => 'TH',
//             'Friday' => 'FR',
//             'Saturday' => 'SA',
//             'Sunday' => 'SU'
//         ];

//         foreach ($days as $day) {
//             $today = new DateTime('today');
//             $day_num = date('N', strtotime($day)); // 1 = Monday
//             $today_num = (int)$today->format('N');
//             $days_ahead = ($day_num - $today_num + 7) % 7;
//             $next_day = clone $today;
//             if ($days_ahead === 0) $days_ahead = 7;
//             $next_day->modify("+$days_ahead day");

//             list($h, $m) = explode(':', $schedule['hour']);
//             $next_day->setTime((int)$h, (int)$m, 0);

//             $dtstart = $next_day->format('Ymd\THis');
//             $dtstamp = (new DateTime())->format('Ymd\THis\Z');
//             $uid = uniqid();

//             $ics_content .= "BEGIN:VEVENT
// UID:$uid
// DTSTAMP:$dtstamp
// DTSTART:$dtstart
// SUMMARY:Lịch hẹn cá nhân
// DESCRIPTION:Nhắc bạn thực hiện theo lịch đã đặt
// RRULE:FREQ=WEEKLY;BYDAY=" . $byday_map[$day] . "
// END:VEVENT
// ";
//         }

//         $ics_content .= "END:VCALENDAR";

//         $_SESSION['med_schedule'] = ['step' => 0, 'hour' => null, 'days' => []];

//         echo json_encode([
//             'response' => [[
//                 'generated_text' => 'Đã tạo lịch hẹn thành công.',
//                 'ics_data' => $ics_content
//             ]]
//         ]);
//         exit;
//         break;
// }

// // Nếu không trong luồng đặt lịch, gọi AI trả lời bình thường
// if ($schedule['step'] === 0) {
//     $ch = curl_init();

//     curl_setopt_array($ch, [
//         CURLOPT_URL => 'https://openrouter.ai/api/v1/chat/completions',
//         CURLOPT_RETURNTRANSFER => true,
//         CURLOPT_POST => true,
//         CURLOPT_HTTPHEADER => [
//             'Content-Type: application/json',
//             'Authorization: Bearer ' . $apiKey,
//             'HTTP-Referer: http://localhost/',
//             'X-Title: My AI Chatbot'
//         ],
//         CURLOPT_POSTFIELDS => json_encode([
//             'model' => 'deepseek/deepseek-chat:free',
//             'messages' => [['role' => 'user', 'content' => $question]]
//         ])
//     ]);

//     $response = curl_exec($ch);
//     $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);

//     if (curl_errno($ch)) {
//         echo json_encode(['error' => curl_error($ch)]);
//     } elseif ($http_code !== 200) {
//         echo json_encode(['error' => "HTTP $http_code", 'response' => json_decode($response, true)]);
//     } else {
//         $data = json_decode($response, true);
//         $reply = $data['choices'][0]['message']['content'] ?? 'Không có phản hồi';
//         echo json_encode(['response' => [['generated_text' => $reply]]]);
//     }

//     curl_close($ch);
// }
?>
