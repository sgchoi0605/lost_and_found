import { getSafePhotoUrl } from './discovery-common.js';
import { availableStatuses } from './discovery-common.js';
import { statusLabels, formatDateTime as formatDate } from './discovery-common.js';

import { api } from '../../../../shared/frontend/js/api.js';

const message = document.getElementById('message');
const reportDetail = document.getElementById('reportDetail');

const params = new URLSearchParams(window.location.search);
const reportId = params.get('id');


// 화면에 텍스트 출력
function setText(id, value) {
    document.getElementById(id).textContent = value;
}


// 등록된 사진 출력
function renderPhotos(photos, itemName) {
    const container = document.getElementById('reportPhotos');

    container.replaceChildren();

    let displayed = 0;

    for (const photo of photos) {
        try {
            const url = getSafePhotoUrl(photo.photo_url);

            if (!url) {
                continue;
            }

            const image = document.createElement('img');

            image.src = url.href;
            image.alt = itemName;
            image.width = 240;
            image.loading = 'lazy';

            container.appendChild(image);
            displayed++;

        } catch {
            // 잘못된 사진 주소는 표시하지 않음
        }
    }

    if (displayed === 0) {
        container.textContent = '등록된 사진이 없습니다.';
    }
}

// 신고 상세 정보 조회
async function loadReport() {

    if (
        !reportId ||
        !/^[1-9]\d*$/.test(reportId) ||
        !Number.isSafeInteger(Number(reportId))
    ) {
        message.textContent = '잘못된 신고 정보입니다.';
        return;
    }

    message.textContent = '물품 정보를 불러오는 중입니다...';

    try {
        const report = await api(
            `/api/discovery/reports/${reportId}`
        );

        setText(
            'reportType',
            report.report_type === 'LOST'
                ? '분실물'
                : '습득물'
        );

        setText('itemName', report.item_name);
        setText('category', report.category);
        setText('place', report.place);

        setText(
            'occurredAt',
            formatDate(report.occurred_at)
        );

        setText(
            'description',
            [report.storage_place ? `보관 장소: ${report.storage_place}` : '', report.description || '등록된 특징이 없습니다.'].filter(Boolean).join('\n')
        );

        setText(
            'status',
            statusLabels[report.status] || report.status
        );

        setText(
            'createdAt',
            formatDate(report.created_at)
        );

        renderPhotos(report.photos, report.item_name);

        // 유사 물품 매칭 페이지 연결
        document.getElementById('matchesLink').href =
            `./matches.html?reportId=${reportId}`;

        // 습득물인 경우 인계 신청 페이지 연결
        const handoverLink =
            document.getElementById('handoverLink');


        if (
            report.report_type === 'FOUND' &&
            availableStatuses.includes(report.status)
        ) {
            handoverLink.href =
                `/features/operations/frontend/handover-apply.html?foundReportId=${reportId}`;

            handoverLink.hidden = true;
            const note = document.createElement('p');
            note.textContent = '인계 신청 기능은 준비 중입니다.';
            handoverLink.after(note);
        }

        message.textContent = '';
        reportDetail.hidden = false;

    } catch (error) {
        message.textContent = error.message;
        reportDetail.hidden = true;
    }
}

loadReport();
