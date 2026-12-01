// 분실·습득 신고 날짜 및 시간 입력 UI입니다.
export function bindDateTimeSelection(form) {
  const date = form.querySelector('#occurrenceDate');
  const time = form.querySelector('#occurrenceTime');
  const confirm = form.querySelector('#confirmDateTime');
  const status = form.querySelector('#dateTimeStatus');
  function read() {
    return date.value && time.value ? `${date.value}T${time.value}` : '';
  }
  function update() {
    status.classList.remove('is-confirmed');
    status.textContent = read() ? '날짜와 시간이 입력되었습니다. 선택 완료를 눌러 확인할 수 있습니다.' : '날짜와 시간을 선택해 주세요.';
  }
  for (const input of [date, time]) {
    input.addEventListener('input', update);
    input.addEventListener('change', update);
  }
  confirm.addEventListener('click', () => {
    if (!date.reportValidity() || !time.reportValidity()) return;
    status.textContent = `선택 완료: ${date.value} ${time.value}`;
    status.classList.add('is-confirmed');
  });
  update();
  return read;
}
