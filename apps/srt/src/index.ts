import { Context, Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';

type Env = { Bindings: CloudflareBindings };

const app = new Hono<Env>();

const randomString = (length: number) => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);

  return Array.from(array, (n) => chars[n % chars.length]).join('');
};

const randomKey = async (c: Context<Env>) => {
  let key;
  while (true) {
    key = randomString(4);
    const res = await c.env.KV.get(key);
    if (res == null) {
      break;
    }
  }

  return key;
};

app.get('/', (c) => {
  return c.text('see usage on: https://github.com/NOOBDY/srt\n');
});

app.post('/', async (c) => {
  const contentType = c.req.header('Content-Type') ?? '';

  console.log(contentType);

  const body = await c.req.parseBody();
  console.log(body);
  console.log(body instanceof File);

  const key = await randomKey(c);

  if (contentType.includes('multipart/form-data')) {
    const body = await c.req.parseBody();
    const file = body['file'];

    if (file instanceof File) {
      if (file.size > 20 * 1024 * 1024) {
        throw new HTTPException(400, { message: 'File Size too Large (<20MB)' });
      }

      await c.env.R2.put(key, file.stream());
      await c.env.KV.put(key, 'r2', { expirationTtl: 24 * 60 * 60 });
    } else {
      throw new HTTPException(400, { message: 'Invalid File' });
    }
  } else if (contentType.includes('application/x-www-form-urlencoded')) {
    const url = await c.req.text();

    try {
      new URL(url);
    } catch {
      throw new HTTPException(400, { message: 'Invalid URL' });
    }

    await c.env.KV.put(key, url, { expirationTtl: 24 * 60 * 60 });
  } else {
    throw new HTTPException(400, { message: 'Unsupported Content-Type' });
  }

  return c.text(c.req.url + key + '\n');
});

app.get('/:key', async (c) => {
  const key = c.req.param('key');

  const res = await c.env.KV.get(key);
  if (res == null) {
    return c.notFound();
  }

  if (res === 'r2') {
    const obj = await c.env.R2.get(key);

    if (obj == null) {
      return c.notFound();
    }

    return c.body(obj.body);
  }

  return c.redirect(res);
});

export default app;
