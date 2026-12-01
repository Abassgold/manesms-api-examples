# Mane SMS API examples

Ready-to-run examples for the [Mane SMS](https://manesms.com/sms-api) SMS verification API: rent a virtual number, receive the OTP code by polling or webhook, and get refunded automatically if no SMS arrives.

The API speaks the **SMS-Activate `handler_api` protocol**. Code written for it works with Mane SMS by changing the host and the API key.

- Endpoint: `https://manesms.com/stubs/handler_api.php`
- Docs: https://manesms.com/api-docs · OpenAPI: https://manesms.com/api-docs/openapi.json · Postman: https://manesms.com/api-docs/postman.json
- Get an API key: sign up at https://manesms.com, then open **API** in the dashboard.

## Quick start

```bash
export MANESMS_API_KEY=your_key

# Python 3.8+ (pip install requests)
python python/get_code.py --service tg --country US

# Node.js 18+
node node/get-code.mjs --service tg --country US

# PHP 7.4+
php php/get_code.php tg US
```

Each script rents a number, prints it, waits for the code, finishes the activation, and cancels (refund) if no code arrives in time.

## The flow in three calls

| Step | Request | Answer |
|---|---|---|
| Rent a number | `action=getNumber&service=tg&country=US` | `ACCESS_NUMBER:<id>:<phone>` |
| Read the code | `action=getStatus&id=<id>` | `STATUS_WAIT_CODE`, then `STATUS_OK:<code>` |
| Finish / retry / cancel | `action=setStatus&id=<id>&status=6` (finish), `3` (another SMS), `8` (cancel and refund) | `ACCESS_ACTIVATION`, `ACCESS_RETRY_GET`, `ACCESS_CANCEL` |

`country` takes an ISO code (`US`, `GB`, `NG`) or the SMS-Activate numeric id (`187` = USA). `getServicesList` and `getCountries` return the live catalogue, `getPrices` / `getPricesV2` the live prices and stock. Add `maxPrice=<usd>` to `getNumber` to cap the cost.

`getNumberV2` returns JSON instead: `{"activationId": "...", "phoneNumber": "...", "activationCost": 0.12, ...}`.

### Errors you should handle

`BAD_KEY` (wrong API key), `NO_BALANCE` (top up first), `NO_NUMBERS` (none in stock for that service and country: try another country), `BAD_SERVICE`, `BAD_COUNTRY`, `PRICE_CHANGED` (the price tier moved: read `getPricesV2` again).

## Moving from SMS-Activate

Change two values and keep the rest of your code:

```diff
- BASE = "https://<old-provider-host>/stubs/handler_api.php"
- KEY  = "old_key"
+ BASE = "https://manesms.com/stubs/handler_api.php"
+ KEY  = "your_mane_sms_key"
```

Supported: `getBalance`, `getNumber`, `getNumberV2`, `getStatus`, `getStatusV2`, `setStatus`, `getActiveActivations`, `getPrices`, `getPricesV2`, `getServicesList`, `getCountries`. More: https://manesms.com/sms-activate-alternative

## Webhooks instead of polling

Set an HTTPS URL in the dashboard (**API → Webhooks**) and Mane SMS POSTs each code the moment it arrives:

```json
{ "event": "sms_received", "activationId": "4829371650", "service": "tg", "code": "123456", "text": "123456", "country": "US", "receivedAt": "2026-12-01T10:00:00.000Z" }
```

The `x-signature` header is `HMAC-SHA256(raw body, your webhook secret)` in hex. Check it before trusting the body. Answer with any 2xx status; anything else is retried (6 attempts over about 2.6 hours, with `x-delivery-id` and `x-attempt` headers).

- Python receiver (no dependencies): [`python/webhook_server.py`](python/webhook_server.py)
- Node.js receiver (no dependencies): [`node/webhook-server.mjs`](node/webhook-server.mjs)

## Refunds

If no SMS arrives before the number expires, the order is cancelled and the money goes back to your balance automatically. Cancel earlier with `setStatus` `status=8` for the same refund.

## License

MIT. Examples only: no warranty. Use the API in line with the Mane SMS terms (https://manesms.com/terms) and the terms of the services you use it with.
