<?php
$tokens = array(
  "a37614d9-f661-459e-81aa-1b146e0f9050", // 511@ryan953.com
  "d99db930-1158-440f-92a1-87cecf34dcc9", // 511-test@ryan953.com
  "6e870003-50ae-45b6-add6-f7bfab55281a", // 511-test3@ryan953.com
  "fc140e07-cc91-4662-b5db-61308c848eee", // 511-test4@ryan953.com
  "c03a0c51-83f5-4332-9015-41b7d32b216f", // 511-test5@ryan953.com
  "3e5d3619-f320-4b73-a241-c4d520ced8d5", // 511-test6@ryan953.com
  "7e5ad0b8-c91b-4ad4-a78b-d48d57993e1b", // 511-test7@ryan953.com
  "5d58901f-4500-44bf-8885-d4489625e1bd", // 511-test8@ryan953.com
);
$token = $tokens[rand(0, count($tokens) -1)];

function callAPI($method, $url, $data = false) {
  $curl = curl_init();
  
  switch ($method) {
    case "POST":
      curl_setopt($curl, CURLOPT_POST, 1);
      
      if ($data) {
        curl_setopt($curl, CURLOPT_POSTFIELDS, $data);
      }
    break;
    case "PUT":
      curl_setopt($curl, CURLOPT_PUT, 1);
    break;
    default:
    if ($data) {
      $url = sprintf("%s?%s", $url, http_build_query($data));
    }
  }
  
  curl_setopt($curl, CURLOPT_URL, $url);
  curl_setopt($curl, CURLOPT_RETURNTRANSFER, 1);
  curl_setopt($curl, CURLOPT_ENCODING, '');
  
  $result = curl_exec($curl);
  
  curl_close($curl);
  
  return $result;
}

$commands = array(
  'StopMonitoring' => array(
    'api_key' => $token,
    'format' => 'json',
    'agency' => 'SF',
    'stopcode' => isset($_GET['stopcode']) ? $_GET['stopcode'] : null,
  ),
  'lines' => array(
    'api_key' => $token,
    'format' => 'json',
    'operator_id' => 'SF',
  ),
  'patterns' => array(
    'api_key' => $token,
    'format' => 'json',
    'operator_id' => 'SF',
    'line_id' => isset($_GET['line_id']) ? $_GET['line_id'] : null,
  )
);

$command = $_GET['command'];

if (!array_key_exists($command, $commands)) {
  http_response_code(400);
  header("Content-Type: application/json; charset=utf-8");
  return;
}

$data = $commands[$command];

$resp = callAPI('GET', "http://api.511.org/transit/{$command}", $data);

header("Content-Type: application/json; charset=utf-8");
echo $resp;
