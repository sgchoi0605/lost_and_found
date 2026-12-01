# Lost & Found

동작구 분실물 관리 프로젝트입니다. A 계정·알림, B 분실·습득 신고, C 검색·매칭·통계, D 인계·보관·폐기 기능을 제공합니다.

## 실행

Node.js 22.13 이상과 pnpm 10.34.9를 준비한 뒤 이 폴더에서 실행합니다.

```sh
pnpm install --frozen-lockfile
pnpm db:init
pnpm start
```

`http://127.0.0.1:3000`에서 접속합니다. `pnpm db:init`은 로컬 SQLite 테이블을 생성합니다. 관리자 계정은 먼저 회원가입한 후 별도 터미널에서 `pnpm admin:promote <아이디>`로 지정합니다.

검사는 `pnpm test`와 `pnpm build`를 실행합니다. pnpm이 없으면 의존성 설치 후 `npm run db:init`, `npm start`, `npm test`, `npm run build`를 사용할 수 있습니다.

## 프로젝트 문서

- [통합 오류 수정 내역](docs/통합_오류_수정내역.md)
- [API 계약](shared/contracts/api-contract.md)
- [DB 스키마](shared/contracts/database-schema.md)
- [상태 규칙](shared/contracts/status-definitions.md)
