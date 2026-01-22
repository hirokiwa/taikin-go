/**
 * 時刻計算に関するビジネスロジック（Pure Functions）
 */

/**
 * 4桁の数字文字列を時刻文字列（HH:MM）に変換する
 * @param input - 4桁の数字文字列（例: "0930"）
 * @returns 時刻文字列（例: "9:30"）または空文字列（無効な入力の場合）
 */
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

/**
 * 時刻文字列（HH:MM）を分単位に変換する
 * @param timeString - 時刻文字列（例: "9:30"）
 * @returns 0時0分からの経過分数
 */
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

/**
 * 分単位を時刻文字列（HH:MM）に変換する
 * @param totalMinutes - 0時0分からの経過分数
 * @returns 時刻文字列（例: "18:00"）
 */
export const minutesToTimeString = (totalMinutes: number): string => {
    const hours = Math.floor(totalMinutes / 60) % 24;
    const minutes = Math.floor(totalMinutes % 60);

    return `${hours}:${minutes.toString().padStart(2, "0")}`;
};

/**
 * 退勤時刻を計算する
 * @param startTimeInput - 出勤時刻（4桁の数字文字列）
 * @param workHours - 勤務時間（時間単位）
 * @param breakHours - 休憩時間（時間単位）
 * @returns 退勤時刻の文字列（HH:MM形式）または空文字列（無効な入力の場合）
 */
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

/**
 * 4桁の時刻入力が有効かどうかを検証する
 * @param input - 検証する文字列
 * @returns 有効な場合はtrue、無効な場合はfalse
 */
export const isValidTimeInput = (input: string): boolean => {
    if (input.length !== 4 || !/^\d{4}$/.test(input)) {
        return false;
    }

    const hours = parseInt(input.slice(0, 2), 10);
    const minutes = parseInt(input.slice(2, 4), 10);

    return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
};

/**
 * 現在時刻を4桁の数字文字列で取得する
 * @returns 現在時刻（例: "0930"）
 */
export const getCurrentTimeInput = (): string => {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, "0");
    const minutes = now.getMinutes().toString().padStart(2, "0");

    return `${hours}${minutes}`;
};

/**
 * 数値が有効な時間数かどうかを検証する
 * @param value - 検証する数値
 * @returns 有効な場合はtrue、無効な場合はfalse
 */
export const isValidHours = (value: number): boolean => {
    return !isNaN(value) && value >= 0 && value <= 24;
};

/**
 * 指定した時刻までの残りミリ秒を計算する
 * @param timeString - "HH:MM"形式の時刻
 * @param referenceDate - 基準となる日時（省略時は現在時刻）
 * @returns 残りミリ秒（すでに過ぎている場合は0）
 */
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
