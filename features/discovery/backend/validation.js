import { HttpError } from '../../../shared/backend/error.middleware.js';

// 양의 정수 검증
export function positiveId(value) {
    const number = Number(value);

    if (
        typeof value !== 'string' ||
        !/^[1-9]\d*$/.test(value) ||
        !Number.isSafeInteger(number)
    ) {
        throw new HttpError(
            400,
            'VALIDATION_ERROR',
            '잘못된 ID 또는 페이지 번호입니다.'
        );
    }

    return number;
}
