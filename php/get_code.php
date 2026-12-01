<?php
// Rent a number from Mane SMS, wait for the SMS code, then finish (or cancel for a refund).
// Usage: MANESMS_API_KEY=... php get_code.php tg US [600]   (PHP 7.4+)

$api = 'https://manesms.com/stubs/handler_api.php';
$key = getenv('MANESMS_API_KEY') ?: exit("Set MANESMS_API_KEY first.\n");
[$_, $service, $country, $wait] = $argv + [null, null, null, 600];
if (!$service || !$country) exit("Usage: php get_code.php <service> <country> [wait_seconds]\n");

function call(array $params): string {
    global $api, $key;
    return trim(file_get_contents($api . '?' . http_build_query($params + ['api_key' => $key])));
}

echo 'Balance: ' . call(['action' => 'getBalance']) . "\n";
$answer = call(['action' => 'getNumber', 'service' => $service, 'country' => $country]);
if (strpos($answer, 'ACCESS_NUMBER') !== 0) exit("Could not rent a number: $answer\n");
[, $id, $phone] = explode(':', $answer);
echo "Use this number: +$phone (activation $id)\n";

$deadline = time() + (int) $wait;
while (time() < $deadline) {
    $status = call(['action' => 'getStatus', 'id' => $id]);
    if (strpos($status, 'STATUS_OK') === 0) {
        echo 'Code: ' . explode(':', $status, 2)[1] . "\n";
        echo 'Finish: ' . call(['action' => 'setStatus', 'id' => $id, 'status' => 6]) . "\n";
        exit(0);
    }
    if ($status === 'STATUS_CANCEL') exit("Expired: refunded to your balance.\n");
    sleep(5);
}
echo 'No code in time, cancelling for a refund: ' . call(['action' => 'setStatus', 'id' => $id, 'status' => 8]) . "\n";
