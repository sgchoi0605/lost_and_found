// 분실·습득 신고 공통 인증 및 등록 처리. 인증 쿠키와 서버 권한 검사는 그대로 사용합니다.
import { api } from '../../../../shared/frontend/js/api.js';
import { requireUser } from '../../../../shared/frontend/js/auth-guard.js';
import { showToast } from '../../../../shared/frontend/js/toast.js';
import { assertSafePayloadSize, toUtcDateTime, preparePhotoPayloads } from './reports-common.js';
import { bindDateTimeSelection } from './report-form-ui.js';

export async function mountReportForm(formId, reportType) {
  const user = await requireUser();
  if (!user) return;

  const main = document.querySelector('main');
  const form = document.getElementById(formId);
  const photoInput = document.getElementById('itemPhoto');
  const notice = document.getElementById('formNotice');
  const submit = document.getElementById('submitBtn');
  const label = reportType === 'FOUND' ? '습득물' : '분실물';
  const originalText = submit.textContent;
  const readDateTime = bindDateTimeSelection(form);
  let busy = false;

  function message(text) {
    notice.textContent = text;
    notice.hidden = !text;
  }
  function login() {
    location.replace(`/features/account/frontend/login.html?next=${encodeURIComponent(location.pathname + location.search)}`);
  }
  function updateButton() {
    submit.disabled = busy || user.report_blocked;
    submit.textContent = busy ? '등록 중…' : originalText;
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || user.report_blocked) return;
    message('');
    if (!form.reportValidity()) {
      message('필수 항목을 모두 입력해 주세요.');
      return;
    }
    busy = true;
    updateButton();
    try {
      const value = name => form.elements.namedItem(name).value;
      const payload = {
        reportType,
        itemName: value('itemName').trim(),
        category: value('category'),
        place: value('place'),
        occurredAt: toUtcDateTime(readDateTime()),
        description: value('details').trim(),
        ...(reportType === 'FOUND' ? { storagePlace: value('storagePlace').trim() } : {}),
        photos: await preparePhotoPayloads(photoInput.files),
      };
      assertSafePayloadSize(payload);
      // api()가 same-origin 쿠키를 포함하여 실제 로그인 사용자로 신고합니다.
      await api('/api/reports', { method: 'POST', body: payload });
      showToast(`${label} 신고가 등록되었습니다.`);
      location.assign('/features/reports/frontend/my-reports.html');
    } catch (error) {
      message(error.message);
      showToast(error.message);
      if (error.status === 401) {
        login();
      }
      busy = false;
      updateButton();
    }
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      main.hidden = true;
      location.reload();
    }
  });
  updateButton();
  if (user.report_blocked) {
    message('현재 신고 등록이 제한된 계정입니다. 기존 신고 조회는 계속 이용할 수 있습니다.');
  }
  main.hidden = false;
}
