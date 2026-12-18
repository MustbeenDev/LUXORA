// API test client. Point it at a running API with API_BASE (default http://localhost:5055/api).
// Tiny HTTP client with a cookie jar per session, for API tests.
export const BASE = process.env.API_BASE || 'http://localhost:5055/api';
export function session(label = '') {
  let cookie = '';
  async function call(method, path, body) {
    const res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.getSetCookie?.() || [];
    for (const c of set) {
      const pair = c.split(';')[0];
      if (pair.startsWith('luxora_session=')) cookie = pair.endsWith('=') ? '' : pair;
    }
    let data = null;
    const textBody = await res.text();
    try { data = textBody ? JSON.parse(textBody) : null; } catch { data = textBody; }
    return { status: res.status, data };
  }
  return {
    label,
    get: (p) => call('GET', p),
    post: (p, b) => call('POST', p, b ?? {}),
    patch: (p, b) => call('PATCH', p, b ?? {}),
    put: (p, b) => call('PUT', p, b ?? {}),
    del: (p, b) => call('DELETE', p, b),
  };
}
const results = [];
export function check(name, condition, detail = '') {
  results.push({ name, pass: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${!condition && detail ? `  -> ${typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 400)}` : ''}`);
  return Boolean(condition);
}
export function summary() {
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  return { results, failed };
}