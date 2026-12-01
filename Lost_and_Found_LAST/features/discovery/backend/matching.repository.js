
// [C] 유사 물품 매칭 데이터의 DB 조회·저장·수정

// 매칭 가능한 신고 조회
export function listMatchableReports(db, reportType) {
    return db.prepare(`
        SELECT
            report_id,
            author_id,
            report_type,
            item_name,
            category,
            place,
            occurred_at,
            status
        FROM reports
        WHERE report_type = ?
          AND deleted_at IS NULL
          AND status IN (
              'REPORTED',
              'RECEIVED',
              'STORED'
          )
        ORDER BY report_id
    `).all(reportType);
}

// 새로운 매칭 후보 저장
export function insertCandidate(db, {
    lostReportId,
    foundReportId,
    similarity
}) {
    const result = db.prepare(`
        INSERT INTO matches (
            lost_report_id,
            found_report_id,
            source,
            similarity,
            status
        )
        VALUES (?, ?, 'AUTO', ?, 'CANDIDATE')
        ON CONFLICT (
            lost_report_id,
            found_report_id
        ) DO NOTHING
    `).run(
        lostReportId,
        foundReportId,
        similarity
    );

    return result.changes > 0;
}

// 조회 결과를 분실물·습득물 객체로 변환
export function readMatchReports(row) {
    const lost = {
        report_id: row.lost_report_id,
        report_type: 'LOST',
        item_name: row.lost_name,
        category: row.lost_category,
        place: row.lost_place,
        occurred_at: row.lost_time,
        status: row.lost_status
    };

    const found = {
        report_id: row.found_report_id,
        report_type: 'FOUND',
        item_name: row.found_name,
        category: row.found_category,
        place: row.found_place,
        occurred_at: row.found_time,
        status: row.found_status
    };

    return { lost, found };
}
