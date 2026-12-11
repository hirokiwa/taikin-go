import { isStartTimeDigits, parseHours } from "./validation.js";
import type { Hours, StartTimeDigits } from "./validation.js";

export type StartTimeParameter =
    | { kind: "now" }
    | { kind: "time"; digits: StartTimeDigits };

export type UrlParameters = {
    startTime?: StartTimeParameter;
    workHours?: Hours;
    breakHours?: Hours;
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
    const workHours = parseHours(searchParams.get("w")) ?? parseHours(searchParams.get("t"));
    const breakHours = parseHours(searchParams.get("r"));

    return {
        ...(startTime !== undefined ? { startTime } : {}),
        ...(workHours !== undefined ? { workHours } : {}),
        ...(breakHours !== undefined ? { breakHours } : {}),
    };
};
