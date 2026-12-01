// 선택한 사진을 최대 3장까지 누적 관리합니다. 신고 전송용 input에도 동일한 파일을 유지합니다.
(() => {
  const MAX_PHOTOS = 3;
  const input = document.getElementById('itemPhoto');
  const picker = document.getElementById('photoPicker');
  const zone = document.getElementById('photoUploadZone');
  const prompt = document.getElementById('photoUploadPrompt');
  const preview = document.getElementById('photoPreview');
  const list = document.getElementById('photoPreviewList');
  const status = document.getElementById('fileName');
  const selected = [];
  const signature = file => `${file.name}:${file.size}:${file.lastModified}:${file.type}`;

  function syncFiles() {
    const transfer = new DataTransfer();
    for (const item of selected) transfer.items.add(item.file);
    input.files = transfer.files;
  }

  function choose() {
    if (selected.length < MAX_PHOTOS) picker.click();
  }

  function render(message = '') {
    const count = selected.length;
    zone.classList.toggle('has-photos', count > 0);
    prompt.hidden = count > 0;
    preview.hidden = count === 0;
    list.replaceChildren();
    for (const entry of selected) {
      const item = document.createElement('div');
      item.className = 'report-photo-item';
      const img = document.createElement('img');
      img.alt = `선택한 사진: ${entry.file.name}`;
      img.src = entry.url;
      const caption = document.createElement('span');
      caption.className = 'report-photo-caption';
      caption.textContent = entry.file.name;
      img.addEventListener('error', () => {
        img.hidden = true;
        caption.textContent = `${entry.file.name} — 읽을 수 없는 사진`;
      }, { once: true });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'report-photo-remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `${entry.file.name} 삭제`);
      remove.addEventListener('click', () => {
        const index = selected.indexOf(entry);
        if (index < 0) return;
        selected.splice(index, 1);
        URL.revokeObjectURL(entry.url);
        syncFiles();
        render();
      });
      item.append(img, caption, remove);
      list.append(item);
    }
    for (let i = count; i < MAX_PHOTOS && count > 0; i++) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'report-photo-add';
      add.setAttribute('aria-label', '사진 추가');
      const plus = document.createElement('span');
      plus.textContent = '+';
      const label = document.createElement('span');
      label.textContent = '사진 추가';
      add.append(plus, label);
      add.addEventListener('click', choose);
      list.append(add);
    }
    status.textContent = `${count}/${MAX_PHOTOS}장 · ${message || (count === MAX_PHOTOS ? '최대 3장 선택 완료 · 사진을 삭제하면 추가할 수 있습니다.' : 'JPG, PNG (전송 시 자동 압축)')}`;
  }

  prompt.addEventListener('click', choose);
  picker.addEventListener('change', () => {
    const messages = new Set();
    for (const file of Array.from(picker.files || [])) {
      if (!['image/jpeg', 'image/png'].includes(file.type)) {
        messages.add('JPG 또는 PNG만 선택할 수 있습니다.');
        continue;
      }
      if (selected.some(item => signature(item.file) === signature(file))) continue;
      if (selected.length >= MAX_PHOTOS) {
        messages.add('최대 3장까지 추가할 수 있습니다.');
        continue;
      }
      selected.push({ file, url: URL.createObjectURL(file) });
    }
    picker.value = '';
    syncFiles();
    render([...messages].join(' '));
  });
  render();
})();
