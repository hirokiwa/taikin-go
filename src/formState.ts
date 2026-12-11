import { calculateEndTime } from "./calculations.js";
import { extractTimeDigits } from "./timeInput.js";
import type { UrlParameters } from "./urlParameters.js";
import { isValidTimeInput, parseHours } from "./validation.js";
import type { Hours } from "./validation.js";

/**
 * フォームの状態。DOMとは切り離された純粋な値で、
 * 入力欄の表示はこの状態から一方向に描画する。
 * 勤務時間・休憩時間は入力途中の文字列（空文字など）も保持するため文字列で持つ。
 */
export type FormState = {
    startTimeDigits: string;
    workHoursInput: string;
    breakHoursInput: string;
};

export type FormResult = {
    endTime: string;
    workHours: Hours | undefined;
    breakHours: Hours | undefined;
};

export type InitialFormStateInput = {
    storedWorkHours: string | null;
    storedBreakHours: string | null;
    defaultWorkHours: string;
    defaultBreakHours: string;
    urlParameters: UrlParameters;
    currentTimeDigits: string;
};

const resolveHoursInput = (
    urlValue: Hours | undefined,
    storedValue: string | null,
    defaultValue: string
): string => {
    if (urlValue !== undefined) {
        return urlValue.toString();
    }

    const stored = parseHours(storedValue);
    return stored !== undefined ? stored.toString() : defaultValue;
};

/**
 * 初期状態を決める。優先順位は URLパラメータ > 保存値 > 初期値。
 */
export const resolveInitialFormState = (input: InitialFormStateInput): FormState => {
    const { urlParameters } = input;
    const startTimeDigits =
        urlParameters.startTime === undefined
            ? ""
            : urlParameters.startTime.kind === "now"
              ? input.currentTimeDigits
              : urlParameters.startTime.digits;

    return {
        startTimeDigits,
        workHoursInput: resolveHoursInput(
            urlParameters.workHours,
            input.storedWorkHours,
            input.defaultWorkHours
        ),
        breakHoursInput: resolveHoursInput(
            urlParameters.breakHours,
            input.storedBreakHours,
            input.defaultBreakHours
        ),
    };
};

export const withStartTimeInput = (state: FormState, inputValue: string): FormState => {
    return { ...state, startTimeDigits: extractTimeDigits(inputValue) };
};

export const withStartTimeDigits = (state: FormState, digits: string): FormState => {
    return { ...state, startTimeDigits: extractTimeDigits(digits) };
};

export const withWorkHoursInput = (state: FormState, inputValue: string): FormState => {
    return { ...state, workHoursInput: inputValue };
};

export const withBreakHoursInput = (state: FormState, inputValue: string): FormState => {
    return { ...state, breakHoursInput: inputValue };
};

/**
 * 状態から退勤時刻を導出する。入力が揃っていない・不正な場合はendTimeが空文字になる。
 */
export const deriveFormResult = (state: FormState): FormResult => {
    const workHours = parseHours(state.workHoursInput);
    const breakHours = parseHours(state.breakHoursInput);
    const endTime =
        isValidTimeInput(state.startTimeDigits) &&
        workHours !== undefined &&
        breakHours !== undefined
            ? calculateEndTime(state.startTimeDigits, workHours, breakHours)
            : "";

    return { endTime, workHours, breakHours };
};
