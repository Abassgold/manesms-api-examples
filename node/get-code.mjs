// Rent a number from Mane SMS, wait for the SMS code, then finish (or cancel for a refund).
// Usage: MANESMS_API_KEY=... node get-code.mjs --service tg --country US [--wait 600]   (Node.js 18+)
import { parseArgs } from 'node:util';

const API = 'https://manesms.com/stubs/handler_api.php';
const KEY = process.env.MANESMS_API_KEY;
if (!KEY) throw new Error('Set MANESMS_API_KEY first.');

const { values: args } = parseArgs({ options: { service: { type: 'string' }, country: { type: 'string' }, wait: { type: 'string', default: '600' } } });
if (!args.service || !args.country) throw new Error('Usage: --service tg --country US');

const call = async (params) => (await (await fetch(`${API}?${new URLSearchParams({ ...params, api_key: KEY })}`)).text()).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

console.log('Balance:', await call({ action: 'getBalance' }));
const answer = await call({ action: 'getNumber', service: args.service, country: args.country });
if (!answer.startsWith('ACCESS_NUMBER')) throw new Error(`Could not rent a number: ${answer}`); // NO_NUMBERS, NO_BALANCE, BAD_KEY, ...
const [, id, phone] = answer.split(':');
console.log(`Use this number: +${phone} (activation ${id})`);

const deadline = Date.now() + Number(args.wait) * 1000;
while (Date.now() < deadline) {
  const status = await call({ action: 'getStatus', id });
  if (status.startsWith('STATUS_OK')) {
    console.log('Code:', status.split(':')[1]);
    console.log('Finish:', await call({ action: 'setStatus', id, status: 6 }));
    process.exit(0);
  }
  if (status === 'STATUS_CANCEL') {
    console.log('Expired: refunded to your balance.');
    process.exit(1);
  }
  await sleep(5000);
}
console.log('No code in time, cancelling for a refund:', await call({ action: 'setStatus', id, status: 8 }));
