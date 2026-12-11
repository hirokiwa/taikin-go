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
