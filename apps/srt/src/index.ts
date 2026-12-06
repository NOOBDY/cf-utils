import { Hono } from 'hono';

const app = new Hono<{ Bindings: CloudflareBindings }>();

const randomString = (length: number) => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);

  return Array.from(array, (n) => chars[n % chars.length]).join('');
};

app.get('/', (c) => {
  return c.text('see usage on: https://github.com/NOOBDY/srt\n');
});

app.post('/', async (c) => {
  const url = await c.req.text();
  let code;

  while (true) {
    code = randomString(4);
    const res = await c.env.SRT.get(code);
    if (res == null) {
      break;
    }
  }

  await c.env.SRT.put(code, url, { expirationTtl: 24 * 60 * 60 });
  return c.text(c.req.url + code + '\n');
});

app.get('/:code', async (c) => {
  const code = c.req.param('code');

  const res = await c.env.SRT.get(code);
  if (res == null) {
    return c.notFound();
  }

  return c.redirect(res);
});

export default app;
