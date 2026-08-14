import express from 'express';
import { timingSafeEqual } from 'crypto';

const router = express.Router();

const COOKIE_NAME = 'convoy_access';

function getCookie(req: express.Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;

  const match = header
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));

  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}

router.post('/access/verify', (req, res) => {
  const expected = process.env.CONVOY_ACCESS_PASSWORD;
  if (!expected) {
    res.status(500).json({
      ok: false,
      error: 'Access password is not configured on the server.',
    });
    return;
  }

  const provided = typeof req.body?.password === 'string' ? req.body.password : '';

  const expectedBuf = Buffer.from(expected);
  const providedBuf = Buffer.from(provided);

  const matches =
    expectedBuf.length === providedBuf.length &&
    timingSafeEqual(expectedBuf, providedBuf);

  if (!matches) {
    res.status(401).json({ ok: false, error: 'Incorrect password.' });
    return;
  }

  res.cookie(COOKIE_NAME, '1', {
    httpOnly: true,
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 7,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  res.json({ ok: true });
});

router.get('/access/status', (req, res) => {
  res.json({ unlocked: getCookie(req, COOKIE_NAME) === '1' });
});

export default router;
