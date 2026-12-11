import { isValidHours, isValidTimeInput } from "./validation.js";

/**
 * バリデーション済みの出勤時刻（4桁のHHMM形式）。
 * 通常のstringと区別するためのブランド型で、生成は型ガード経由のみ。
 */
export type StartTimeDigits = string & { readonly startTimeDigitsBrand: unique symbol };

/**
 * バリデーション済みの時間数（0〜24の有限な数値）。
 * 通常のnumberと区別するためのブランド型で、生成はパース関数経由のみ。
 */
export type Hours = number & { readonly hoursBrand: unique symbol };

export type StartTimeParameter =
    | { kind: "now" }
    | { kind: "time"; digits: StartTimeDigits };

export type UrlParameters = {
    startTime?: StartTimeParameter;
    workHours?: Hours;
    breakHours?: Hours;
};

const isStartTimeDigits = (value: string): value is StartTimeDigits => {
    return isValidTimeInput(value);
};

const parseStartTimeParameter = (value: string | null): StartTimeParameter | undefined => {
    if (value === null) {
        return undefined;
    }

    if (value === "now") {
        return { kind: "now" };
    }

    if (isStartTimeDigits(value)) {
        return { kind: "time", digits: value };
    }

    return undefined;
};

const parseHoursParameter = (value: string | null): Hours | undefined => {
    if (value === null || !/^\d+(\.\d+)?$/.test(value)) {
        return undefined;
    }

    const parsed = Number(value);
    if (!Number.isFinite(parsed) || !isValidHours(parsed)) {
        return undefined;
    }

    return parsed as Hours;
};

/**
 * URLパラメータをパースする。各パラメータは個別に任意で、
 * 未指定・不正な値はそのパラメータだけを無視する（undefinedになる）。
 *
 * - s: 出勤時刻。"0835"のような4桁のHHMM形式、または"now"（現在時刻）
 * - w: 勤務時間（時間）。"7.5"のような数値。"t"もエイリアスとして受け付ける
 * - r: 休憩時間（時間）。"1"のような数値
 */
export const parseUrlParameters = (searchParams: URLSearchParams): UrlParameters => {
    const startTime = parseStartTimeParameter(searchParams.get("s"));
    const workHours =
        parseHoursParameter(searchParams.get("w")) ??
        parseHoursParameter(searchParams.get("t"));
    const breakHours = parseHoursParameter(searchParams.get("r"));

    return {
        ...(startTime !== undefined ? { startTime } : {}),
        ...(workHours !== undefined ? { workHours } : {}),
        ...(breakHours !== undefined ? { breakHours } : {}),
    };
};
