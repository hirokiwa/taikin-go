/**
 * バリデーション済みの出勤時刻（4桁のHHMM形式）。
 * 通常のstringと区別するためのブランド型で、生成は型ガード経由のみ。
 */
export type StartTimeDigits = string & { readonly startTimeDigitsBrand: unique symbol };

/**
 * バリデーション済みの時間数（0〜24の有限な数値）。
 * 通常のnumberと区別するためのブランド型で、生成はparseHours経由のみ。
 */
export type Hours = number & { readonly hoursBrand: unique symbol };

export const isValidTimeInput = (input: string): boolean => {
    if (input.length !== 4 || !/^\d{4}$/.test(input)) {
        return false;
    }

    const hours = parseInt(input.slice(0, 2), 10);
    const minutes = parseInt(input.slice(2, 4), 10);

    return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
};

export const isStartTimeDigits = (value: string): value is StartTimeDigits => {
    return isValidTimeInput(value);
};

export const isValidHours = (value: number): boolean => {
    return Number.isFinite(value) && value >= 0 && value <= 24;
};

/**
 * "7.5"や"1"のような素の10進数表記だけを受け付けてHoursに変換する。
 * "7.5h"、"1e1"、"Infinity"、負数、空文字などはundefinedになる。
 */
export const parseHours = (value: string | null): Hours | undefined => {
    if (value === null || !/^\d+(\.\d+)?$/.test(value)) {
        return undefined;
    }

    const parsed = Number(value);
    return isValidHours(parsed) ? (parsed as Hours) : undefined;
};
