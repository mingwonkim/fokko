// App Store Connect API 호출(키 위치는 ~/.config/fokko/asc.env). 여우비 scripts/asc-api.mjs 와 같은 방식.
import { createSign, createPrivateKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync(`${process.env.HOME}/.config/fokko/asc.env`, 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => l.split('=').map((x) => x.trim().replace(/^"|"$/g, ''))));
const key = createPrivateKey(readFileSync(env.ASC_KEY_PATH.replace(/^~/, process.env.HOME)));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const data = `${b64({ alg: 'ES256', kid: env.ASC_KEY_ID, typ: 'JWT' })}.${b64({ iss: env.ASC_ISSUER_ID, iat: now, exp: now + 1200, aud: 'appstoreconnect-v1' })}`;
  return `${data}.${createSign('SHA256').update(data).sign({ key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
export async function api(method, path, body) {
  const r = await fetch(path.startsWith('http') ? path : `https://api.appstoreconnect.apple.com${path}`, { method, headers: { authorization: `Bearer ${token()}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} ${r.status} ${t.slice(0, 800)}`);
  return t ? JSON.parse(t) : null;
}
/** next 링크를 따라 전부 */
export async function all(path) {
  const out = [];
  for (let next = path; next; ) { const r = await api('GET', next); out.push(...r.data); next = r.links?.next; }
  return out;
}
