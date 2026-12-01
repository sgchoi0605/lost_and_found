// [A] data-account-layout이 있는 계정 화면에서 공통 메뉴를 구성합니다.

import { api } from './api.js';
import { showToast } from './toast.js';
const account = '/features/account/frontend/';
const home = '/features/discovery/frontend/index.html';

// 링크 요소를 만들고 글자와 이동 주소를 지정합니다.
function link(label, href) {
  const node = document.createElement('a');
  node.textContent = label;
  node.href = href;
  return node;
}

// 로그인 여부를 확인해 방문자·일반 회원·관리자 메뉴를 각각 만듭니다.
export async function mountLayout() {
  const header = document.querySelector('[data-account-layout]');
  if (!header) return;

  let user = null;
  let failure = null;
  try {
    user = await api('/api/account/me');
  } catch (error) {
    // 401은 일반 방문자 상태입니다. 그 외 오류는 메뉴를 그린 뒤 안내합니다.
    if (error.status !== 401) {
      failure = error;
    }
  }

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', '계정 메뉴');
  nav.append(link('홈', home));
  if (user) {
    const name = document.createElement('span');
    name.textContent = `${user.name}님`;
    nav.append(name, link('알림', account + 'notifications.html'));
    if (user.role === 'ADMIN') {
      nav.append(link('사용자 관리', account + 'admin-users.html'));
    }
    const logout = document.createElement('button');
    logout.type = 'button';
    logout.textContent = '로그아웃';
    logout.className = 'btn btn-secondary';
    // 중복 클릭을 막고 서버 세션을 삭제한 뒤 로그인 화면으로 이동합니다.
    logout.addEventListener('click', async () => {
      logout.disabled = true;
      try {
        await api('/api/account/logout', { method: 'POST', body: {} });
        location.assign(account + 'login.html');
      } catch (error) {
        showToast(error.message);
        logout.disabled = false;
      }
    });
    nav.append(logout);
  } else {
    nav.append(link('로그인', account + 'login.html'), link('회원가입', account + 'signup.html'));
  }
  header.replaceChildren(link('⌖ LOST & FOUND', home), nav);
  if (failure) {
    showToast(failure.message);
  }
}

mountLayout();
