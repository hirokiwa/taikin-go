import { formatTimeInput, minutesToTimeString, timeStringToMinutes } from "./timeUtils.js";

export const calculateEndTime = (
    startTimeInput: string,
    workHours: number,
    breakHours: number
): string => {
    const formattedStartTime = formatTimeInput(startTimeInput);

    if (formattedStartTime === "") {
        return "";
    }

    if (workHours < 0 || breakHours < 0) {
        return "";
    }

    const startMinutes = timeStringToMinutes(formattedStartTime);
    const workMinutes = workHours * 60;
    const breakMinutes = breakHours * 60;

    const endMinutes = startMinutes + workMinutes + breakMinutes;

    return minutesToTimeString(endMinutes);
};
