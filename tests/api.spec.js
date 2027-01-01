const { test, expect } = require('../fixtures');

const EMPTY_DB = { books: [], members: [], txns: [], users: [] };
const save = (request, data) => request.put('/api/db', { data });

test.describe('Sync API', () => {
  test('a new server has no data', { tag: '@smoke' }, async ({ request }) => {
    const res = await request.get('/api/db');

    expect(res.status()).toBe(404);
    expect(res.headers()['x-lms-sync']).toBe('1');
    expect(await res.json()).toEqual({ empty: true, rev: 0 });
  });

  test('saved data can be read back', { tag: '@smoke' }, async ({ request }) => {
    const db = { ...EMPTY_DB, books: [{ isbn: '978-0143425672', title: 'Atomic Habits' }] };
    const put = await save(request, { baseRev: 0, db });
    expect(put.status()).toBe(200);
    expect(await put.json()).toEqual({ rev: 1 });

    expect(await (await request.get('/api/db')).json()).toEqual({ rev: 1, db });
  });

  test('an out-of-date save is refused and changes nothing', async ({ request }) => {
    await save(request, { baseRev: 0, db: EMPTY_DB });
    const stale = { ...EMPTY_DB, books: [{ isbn: '1', title: 'Stale' }] };
    const res = await save(request, { baseRev: 0, db: stale });

    expect(res.status()).toBe(409);
    expect(await (await request.get('/api/db')).json()).toEqual({ rev: 1, db: EMPTY_DB });
  });

  for (const { name, data } of [
    { name: 'body is not JSON', data: 'not json' },
    { name: 'a list is missing', data: { baseRev: 0, db: { books: [] } } },
    { name: 'a list is the wrong type', data: { baseRev: 0, db: { ...EMPTY_DB, users: 'none' } } },
    { name: 'baseRev is missing', data: { db: EMPTY_DB } },
  ]) {
    test(`save is refused with 400: ${name}`, async ({ request }) => {
      expect((await save(request, data)).status()).toBe(400);
      expect(await (await request.get('/api/rev')).json()).toEqual({ rev: 0 });
    });
  }

  // The last path leaves public/ and comes back to a real image, so it is only
  // refused if the server blocks "..". The slashes are encoded because the client
  // would otherwise resolve the ".." before sending the request.
  for (const path of ['/server.js', '/package.json', '/data/lms-data.json', '/.git/config', '/..%2fpublic%2ficon-192.png']) {
    test(`private file is not served: ${path}`, async ({ request }) => {
      expect((await request.get(path)).status()).toBe(404);
    });
  }

  test('AI routes answer 503 when no key is set', async ({ request }) => {
    expect(await (await request.get('/api/ai/status')).json()).toEqual({ enabled: false });
    expect((await request.post('/api/ai/ask', { data: { question: 'Who is late?' } })).status()).toBe(503);
  });
});
