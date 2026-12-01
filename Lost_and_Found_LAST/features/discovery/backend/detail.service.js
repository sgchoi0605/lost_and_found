


// 신고 ID를 이용하여 상세 정보 조회
export function getReportDetail(db, reportId) {
    const report = db.prepare(`
        SELECT
            r.report_id,
            r.report_type,
            r.item_name,
            r.category,
            r.place,
            r.occurred_at,
            r.description,
            COALESCE(s.storage_place, r.storage_place) AS storage_place,
            r.status,
            r.created_at,
            r.updated_at
        FROM reports r
        LEFT JOIN storage_records s ON s.found_report_id = r.report_id AND s.status = 'STORED'
        WHERE r.report_id = ?
          AND r.deleted_at IS NULL
    `).get(reportId);

    // 신고가 존재하지 않는 경우
    if (!report) {
        return null;
    }

    // 신고에 등록된 사진 목록 조회
    const photos = db.prepare(`
        SELECT
            photo_id,
            photo_url,
            sort_order
        FROM report_photos
        WHERE report_id = ?
        ORDER BY sort_order, photo_id
    `).all(reportId);

    return {
        ...report,
        photos
    };

}
