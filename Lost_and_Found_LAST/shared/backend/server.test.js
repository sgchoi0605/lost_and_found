// [A] 실제 HTTP 요청으로 화면 경로와 비공개 파일 접근 차단을 검사합니다.

// Node 기본 테스트 도구로 실제 HTTP 요청을 보내 서버 동작을 확인합니다.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { createApp } from './server.js';
import { openDatabase } from './database.js';
import { initializeDatabase } from './init-db.js';
const db = openDatabase(':memory:');
initializeDatabase(db);
const app = createApp({ db });

// 빈 포트를 자동 배정받아 테스트용 서버를 열고, 검증이 끝나면 닫습니다.
let server;
let base;
let cookie;
before(async () => {
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.on('error', reject);
  });
  base = `http://127.0.0.1:${server.address().port}`;
  const account = { loginId: 'page_test', password: 'integration-password' };
  const post = (path, body) => fetch(base + path, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
  assert.equal((await post('/api/account/signup', {...account, confirmPassword: account.password, email: 'page_test@example.invalid', name: 'Page test'})).status, 201);
  const login = await post('/api/account/login', account);
  assert.equal(login.status, 200);
  cookie = login.headers.get('set-cookie').split(';')[0];
});
after(async () => { await new Promise((resolve) => server.close(resolve)); db.close(); });

// 첫 접속 시 메인 화면으로 이동하는지 확인합니다.
test('root redirects to the discovery page', async () => {
  const response = await fetch(base, { redirect: 'manual' });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/discovery/index.html');
});

// 모든 화면을 두 URL 형식으로 열고 CSS·이미지·화면 링크·JS 연결을 점검합니다.
test('all pages, local assets, navigation and module imports resolve on short and legacy URLs', async () => {
  for (const feature of ['account', 'reports', 'discovery', 'operations']) {
    const files = await readdir(new URL(`../../features/${feature}/frontend/`, import.meta.url));
    for (const file of files.filter((name) => name.endsWith('.html'))) {
      for (const prefix of [`/${feature}`, `/features/${feature}/frontend`]) {
        const url = new URL(`${prefix}/${file}`, base);
        const response = await fetch(url, { headers: { Cookie: cookie } });
        assert.equal(response.status, 200, url.href);
        assert.match(response.headers.get('content-type'), /text\/html/);
        const html = await response.text();
        for (const [, reference] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
          const asset = new URL(reference, url);
          if (asset.origin !== base) {
            continue;
          }
          const result = await fetch(asset, { headers: { Cookie: cookie } });
          assert.equal(result.status, 200, asset.href);
          // HTML이 불러오는 JS뿐 아니라 그 JS가 import하는 공통 모듈도 확인합니다.
          if (asset.pathname.endsWith('.js')) {
            assert.match(result.headers.get('content-type'), /javascript/);
            for (const [, dependency] of (await result.text()).matchAll(
              /import\s+["']([^"']+)["']/g,
            )) {
              const imported = new URL(dependency, asset);
              assert.equal((await fetch(imported)).status, 200, imported.href);
            }
          }
        }
      }
    }
  }
  assert.equal((await fetch(`${base}/shared/css/base.css`)).status, 200);
});

// A의 구현 상태와 B/C/D의 라우터 연결을 확인합니다. JSON 없는 로그인 요청은 거부합니다.
test('account readiness and other feature routing checks are available', async () => {
  for (const feature of ['account', 'reports', 'discovery', 'operations']) {
    const response = await fetch(`${base}/api/${feature}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      feature,
      status: 'ok',
      stage: `${feature}-ready`,
    });
  }
  assert.equal((await fetch(`${base}/api/account/login`, { method: 'POST' })).status, 415);
});

// 비공개 파일이나 상위 폴더로 벗어나려는 요청에 파일 내용이 노출되지 않는지 확인합니다.
test('private files and traversal requests are not served', async () => {
  for (const path of [
    '/.env',
    '/.env.example',
    '/.git/config',
    '/package.json',
    '/pnpm-lock.yaml',
    '/shared/backend/server.js',
    '/shared/contracts/database-schema.md',
    '/database/lostfound.db',
    '/features/account/backend/index.js',
    '/features/reports/reports.schema.sql',
    '/account/backend/index.js',
    '/account/%2e%2e%2fbackend%2findex.js',
    '/shared/%2e%2e%2fbackend%2fserver.js',
    '/missing.html',
    '/api/missing',
  ]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 404, path);
    assert.equal((await response.json()).error.code, 'NOT_FOUND');
  }
});

// 잘못된 JSON을 보내면 내부 실행 정보 대신 정해진 오류 응답을 받는지 검사합니다.
test('malformed JSON returns a safe error without a stack trace', async () => {
  const response = await fetch(`${base}/api/account/health`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{',
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: { code: 'BAD_REQUEST', message: '요청 형식을 확인해주세요.' },
  });
});

// 비로그인 상태에서는 신고 폼 HTML 자체를 응답하지 않는다.
test('report registration pages require a valid session on both URL forms', async () => {
  for (const prefix of ['/reports', '/features/reports/frontend']) {
    for (const file of ['lost-report.html', 'found-report.html', '%6cost-report.html']) {
      const path = `${prefix}/${file}`;
      const guest = await fetch(base + path, {redirect: 'manual'});
      assert.equal(guest.status, 302, path);
      assert.equal(guest.headers.get('cache-control'), 'no-store');
      const redirect = new URL(guest.headers.get('location'), base);
      assert.equal(redirect.pathname, '/features/account/frontend/login.html');
      assert.equal(redirect.searchParams.get('next'), path);
      assert.doesNotMatch(await guest.text(), /<form/);
      const signedIn = await fetch(base + path, {headers: {Cookie: cookie}, redirect: 'manual'});
      assert.equal(signedIn.status, 200, path);
      assert.equal(signedIn.headers.get('cache-control'), 'no-store');
      const html = await signedIn.text();
      assert.match(html, /<main[^>]*\bhidden\b/);
      assert.match(html, /<form[^>]*novalidate>/);
      assert.doesNotMatch(html, /로그인 확인 중|<form[^>]*\b(?:hidden|inert)\b/);
    }
  }
  assert.equal((await fetch(base + '/api/reports', {method: 'POST', headers: {'content-type': 'application/json'}, body: '{}'})).status, 401);
});
