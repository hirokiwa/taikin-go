export type CalendarEventRange = {
    start: Date;
    end: Date;
};

type CalendarDetails = {
    title: string;
    description: string;
    location?: string;
};

const pad2 = (value: number): string => {
    return value.toString().padStart(2, "0");
};

const formatUtcDateTime = (date: Date): string => {
    const year = date.getUTCFullYear().toString().padStart(4, "0");
    const month = pad2(date.getUTCMonth() + 1);
    const day = pad2(date.getUTCDate());
    const hours = pad2(date.getUTCHours());
    const minutes = pad2(date.getUTCMinutes());
    const seconds = pad2(date.getUTCSeconds());
    return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
};

const escapeText = (text: string): string => {
    return text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n");
};

const buildUid = (range: CalendarEventRange): string => {
    return `flexy-${range.start.getTime()}-${range.end.getTime()}@flexy.local`;
};

const buildDailyTime = (timeString: string, referenceDate: Date): Date | null => {
    const parts = timeString.split(":");
    if (parts.length !== 2) {
        return null;
    }

    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);

    if (isNaN(hours) || isNaN(minutes)) {
        return null;
    }

    const result = new Date(referenceDate);
    result.setHours(hours, minutes, 0, 0);
    return result;
};

export const buildEndTimeEventRange = (
    endTime: string,
    durationMinutes: number,
    referenceDate: Date = new Date()
): CalendarEventRange | null => {
    if (durationMinutes <= 0) {
        return null;
    }

    const start = buildDailyTime(endTime, referenceDate);
    if (!start) {
        return null;
    }

    const end = new Date(start.getTime() + durationMinutes * 60_000);
    return { start, end };
};

export const createGoogleCalendarUrl = (
    range: CalendarEventRange,
    details: CalendarDetails
): string => {
    const params = new URLSearchParams();
    params.set("action", "TEMPLATE");
    params.set("text", details.title);
    params.set("details", details.description);
    params.set("dates", `${formatUtcDateTime(range.start)}/${formatUtcDateTime(range.end)}`);
    if (details.location) {
        params.set("location", details.location);
    }

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export const createIcsContent = (
    range: CalendarEventRange,
    details: CalendarDetails
): string => {
    const now = new Date();
    const dtStamp = formatUtcDateTime(now);
    const sanitizedSummary = escapeText(details.title);
    const sanitizedDescription = escapeText(details.description);
    const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//flexy//taikin-go//JP",
        "BEGIN:VEVENT",
        `UID:${buildUid(range)}`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${formatUtcDateTime(range.start)}`,
        `DTEND:${formatUtcDateTime(range.end)}`,
        `SUMMARY:${sanitizedSummary}`,
        `DESCRIPTION:${sanitizedDescription}`,
    ];
    if (details.location) {
        lines.push(`LOCATION:${escapeText(details.location)}`);
    }
    lines.push("END:VEVENT", "END:VCALENDAR");
    return lines.join("\r\n");
};
