import { MAX_TIME_DIGITS } from "./constants.js";

export const extractTimeDigits = (value: string): string => {
    return value.replace(/\D/g, "").slice(0, MAX_TIME_DIGITS);
};

export const formatTimeWithColon = (digits: string): string => {
    if (digits.length <= 2) {
        return digits;
    }

    return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

export const syncStartTimeValue = (input: HTMLInputElement): string => {
    const digits = extractTimeDigits(input.value);
    input.value = formatTimeWithColon(digits);
    return digits;
};

export const setStartTimeDigits = (input: HTMLInputElement, digits: string): void => {
    const normalized = extractTimeDigits(digits);
    input.value = formatTimeWithColon(normalized);
};
