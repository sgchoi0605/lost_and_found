// [C] 검색·매칭·통계 화면에서 사용하는 공통 기능

// 안전한 HTML 요소 생성
export function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

// 신고 상태 한글 표시
export const statusLabels = {
    REPORTED: '신고됨',
    RECEIVED: '접수됨',
    STORED: '보관 중',
    MATCHED: '매칭됨',
    HANDOVER_IN_PROGRESS: '인계 진행 중',
    HANDED_OVER: '인계 완료',
    DISPOSED: '폐기',
    TRANSFERRED: '이관'
};

// 관리자 화면의 신고 상태 표시
export const adminStatusLabels = {
    ...statusLabels,
    DISPOSED: '폐기됨',
    TRANSFERRED: '이관됨'
};

// 날짜 및 시간 표시
export function formatDateTime(value) {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? '정보 없음'
        : date.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
}

// 날짜만 표시
export function formatDateOnly(value) {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? '날짜 정보 없음'
        : date.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' });
}

// 관리자 검토 일시 표시
export function formatReviewDate(value) {
    return value ? formatDateTime(value) : '미처리';
}


// 동일한 사이트의 사진 주소만 허용
export function getSafePhotoUrl(value) {
    try {
        const url = new URL(value, window.location.origin);
        return url.origin === window.location.origin
            ? url
            : null;
    } catch {
        return null;
    }
}

// 인계 신청 가능한 신고 상태
export const availableStatuses = [
    'REPORTED',
    'RECEIVED',
    'STORED',
    'MATCHED'
];


// 분실물·습득물 비교 패널 생성
export function createReportPanel(report, label, isAdmin = false) {
    const panel = createElement('div', 'match-report-panel');

    panel.append(
        createElement('h3', '', label),
        createElement('strong', '', report.item_name)
    );

    if (isAdmin) {
        panel.appendChild(
            createElement('p', '', `신고 번호: ${report.report_id}`)
        );
    }

    const date = isAdmin
        ? formatReviewDate(report.occurred_at)
        : formatDateTime(report.occurred_at);

    panel.append(
        createElement('p', '', `카테고리: ${report.category}`),
        createElement('p', '', `장소: ${report.place}`),
        createElement('p', '', `발생 일시: ${date}`)
    );

    if (isAdmin) {
        const status = adminStatusLabels[report.status] || report.status;

        panel.appendChild(
            createElement('p', '', `신고 상태: ${status}`)
        );
    }

    const link = createElement(
        'a', '', isAdmin ? '신고 상세보기' : '상세보기'
    );

    link.href = `./report-detail.html?id=${encodeURIComponent(report.report_id)}`;
    panel.appendChild(link);

    return panel;
}
