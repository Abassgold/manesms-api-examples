// Minimal Mane SMS webhook receiver (no dependencies, Node.js 18+).
// Usage: MANESMS_WEBHOOK_SECRET=... node webhook-server.mjs   (listens on :8080; put it behind HTTPS)
import { createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';

const SECRET = process.env.MANESMS_WEBHOOK_SECRET;
if (!SECRET) throw new Error('Set MANESMS_WEBHOOK_SECRET first.');

const valid = (body, signature = '') => {
  const expected = Buffer.from(createHmac('sha256', SECRET).update(body).digest('hex'));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
};

createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks);
    if (req.method !== 'POST' || !valid(body, req.headers['x-signature'])) return res.writeHead(401).end();
    const event = JSON.parse(body);
    if (event.event === 'sms_received') console.log(`Activation ${event.activationId}: code ${event.code}`);
    res.writeHead(200).end(); // any 2xx = delivered; anything else is retried
  });
}).listen(8080, () => console.log('Listening on :8080'));
