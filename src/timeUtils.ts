export const formatTimeInput = (input: string): string => {
    if (input.length !== 4 || !/^\d{4}$/.test(input)) {
        return "";
    }

    const hours = parseInt(input.slice(0, 2), 10);
    const minutes = parseInt(input.slice(2, 4), 10);

    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
        return "";
    }

    return `${hours}:${minutes.toString().padStart(2, "0")}`;
};

export const timeStringToMinutes = (timeString: string): number => {
    const parts = timeString.split(":");
    if (parts.length !== 2) {
        return 0;
    }

    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);

    if (isNaN(hours) || isNaN(minutes)) {
        return 0;
    }

    return hours * 60 + minutes;
};

export const minutesToTimeString = (totalMinutes: number): string => {
    const hours = Math.floor(totalMinutes / 60) % 24;
    const minutes = Math.floor(totalMinutes % 60);

    return `${hours}:${minutes.toString().padStart(2, "0")}`;
};

export const millisecondsUntilTime = (timeString: string, referenceDate: Date = new Date()): number => {
    const parts = timeString.split(":");
    if (parts.length !== 2) {
        return 0;
    }

    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);

    if (isNaN(hours) || isNaN(minutes)) {
        return 0;
    }

    const target = new Date(referenceDate);
    target.setHours(hours, minutes, 0, 0);

    const diff = target.getTime() - referenceDate.getTime();

    return diff > 0 ? diff : 0;
};
