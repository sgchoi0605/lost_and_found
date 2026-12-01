// [A] 공통 서버 시작점입니다. API 요청은 각 기능으로, 화면 요청은 frontend 폴더로 보냅니다.

import express from 'express';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve, posix } from 'node:path';
import { requireAuth } from './auth.middleware.js';
import { createAccountRouter } from '../../features/account/backend/index.js';
import reportsRouter from '../../features/reports/backend/index.js';
import discoveryRouter from '../../features/discovery/backend/index.js';
import operationsRouter from '../../features/operations/backend/index.js';
import { openDatabase } from './database.js';
import { errorMiddleware } from './error.middleware.js';
import { protectMutation } from './request.middleware.js';
const root = fileURLToPath(new URL('../../', import.meta.url));

// 테스트는 db를 주입합니다. 일반 실행은 첫 DB 사용 시 연결하며 db:init은 별도 실행합니다.
export function createApp({ db } = {}) {
  const app = express();
  let ownedDb;
  app.locals.closeDatabase = () => {
    ownedDb?.close();
    ownedDb = undefined;
  };
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  // API와 신고 등록 화면은 캐시하지 않습니다. DB는 처음 필요할 때 열고 재사용합니다.
  function prepareSessionRequest(req, res) {
    res.set('Cache-Control', 'no-store');
    Object.defineProperty(req, 'db', { get: () => db || (ownedDb ??= openDatabase()) });
  }
  app.use('/api', (req, res, next) => {
    prepareSessionRequest(req, res);
    next();
  }, protectMutation);
  // 신고 등록 화면도 API와 동일한 세션을 검사한 후에만 제공한다.
  // 짧은 주소와 기존 주소를 모두 보호하고, 로그인 후 원래 페이지로 복귀한다.
  app.use(['/reports', '/features/reports/frontend'], (req, res, next) => {
    let path;
    try {
      // 정적 파일과 같은 경로를 가리키는 인코딩·대소문자 변형도 세션을 확인합니다.
      path = posix.normalize(decodeURIComponent(req.path).replace(/\\/g, '/')).toLowerCase();
    } catch {
      return next();
    }
    if (!['/lost-report.html', '/found-report.html'].includes(path)) return next();
    prepareSessionRequest(req, res);
    try {
      return requireAuth(req, res, next);
    } catch (error) {
      if (error.status !== 401) return next(error);
      return res.redirect(`/features/account/frontend/login.html?next=${encodeURIComponent(req.originalUrl)}`);
    }
  });
  // 주소 접두사에 맞춰 각 담당자의 라우터로 요청을 보냅니다.
  app.use('/api/account', createAccountRouter());
  app.use('/api/reports', reportsRouter);
  app.use('/api/discovery', discoveryRouter);
  app.use('/api/operations', operationsRouter);
  // 정적 공개 범위는 frontend와 public뿐입니다. DB·서버 파일은 공개하지 않습니다.
  app.get('/', (_req, res) => res.redirect('/discovery/index.html'));
  const options = { dotfiles: 'deny' };
  for (const feature of ['account', 'reports', 'discovery', 'operations']) {
    const directory = resolve(root, 'features', feature, 'frontend');
    app.use(`/${feature}`, express.static(directory, options));
    app.use(`/features/${feature}/frontend`, express.static(directory, options));
  }
  app.use('/shared/frontend', express.static(resolve(root, 'shared/frontend'), options));
  app.use('/shared', express.static(resolve(root, 'shared/frontend'), options));
  app.use('/public', express.static(resolve(root, 'public'), options));
  // 일치하는 경로가 없으면 404, 처리 중 오류가 나면 공통 오류 응답을 보냅니다.
  app.use((_req, res) =>
    res.status(404).json({ error: { code: 'NOT_FOUND', message: '요청한 경로가 없습니다.' } }),
  );
  app.use(errorMiddleware);
  return app;
}
export const app = createApp();

// 이 파일을 직접 실행한 경우에만 포트를 열고 서버를 시작합니다.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
  const server = app
    .listen(port, host, () =>
      console.log(`Lost & Found: http://${host}:${port} (먼저 pnpm db:init 실행)`),
    )
    .on('error', (error) => {
      console.error(`Server startup failed: ${error.message}`);
      process.exitCode = 1;
    });
  // 종료 신호를 받으면 HTTP 서버와 DB 연결을 차례로 닫습니다.
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () =>
      server.close(() => {
        app.locals.closeDatabase();
        process.exit(0);
      }),
    );
  }
}
