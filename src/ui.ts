/**
 * UI処理とイベントハンドリング
 */

import {
    formatTimeInput,
    calculateEndTime,
    getCurrentTimeInput,
    isValidTimeInput,
    isValidHours,
} from "./logic.js";

/**
 * DOM要素を取得する
 */
const getElements = () => {
    const startTimeInput = document.getElementById("startTime") as HTMLInputElement;
    const workHoursInput = document.getElementById("workHours") as HTMLInputElement;
    const breakHoursInput = document.getElementById("breakHours") as HTMLInputElement;
    const startTimeDisplay = document.getElementById("startTimeDisplay") as HTMLDivElement;
    const endTimeDisplay = document.getElementById("endTimeDisplay") as HTMLDivElement;
    const setCurrentTimeBtn = document.getElementById("setCurrentTimeBtn") as HTMLButtonElement;

    if (
        !startTimeInput ||
        !workHoursInput ||
        !breakHoursInput ||
        !startTimeDisplay ||
        !endTimeDisplay ||
        !setCurrentTimeBtn
    ) {
        throw new Error("必要なDOM要素が見つかりません");
    }

    return {
        startTimeInput,
        workHoursInput,
        breakHoursInput,
        startTimeDisplay,
        endTimeDisplay,
        setCurrentTimeBtn,
    };
};

/**
 * 退勤時刻を更新する
 */
const updateEndTime = (
    startTimeInput: HTMLInputElement,
    workHoursInput: HTMLInputElement,
    breakHoursInput: HTMLInputElement,
    endTimeDisplay: HTMLDivElement
): string => {
    const startTime = startTimeInput.value;
    const workHours = parseFloat(workHoursInput.value);
    const breakHours = parseFloat(breakHoursInput.value);

    if (!isValidTimeInput(startTime) || !isValidHours(workHours) || !isValidHours(breakHours)) {
        endTimeDisplay.textContent = "--:--";
        return "";
    }

    const endTime = calculateEndTime(startTime, workHours, breakHours);

    if (endTime === "") {
        endTimeDisplay.textContent = "--:--";
        return "";
    }

    endTimeDisplay.textContent = endTime;
    return endTime;
};

/**
 * 出勤時刻の表示を更新する
 */
const updateStartTimeDisplay = (
    startTimeInput: HTMLInputElement,
    startTimeDisplay: HTMLDivElement
): void => {
    const input = startTimeInput.value;

    if (input.length === 0) {
        startTimeDisplay.textContent = "";
        return;
    }

    const formatted = formatTimeInput(input);

    if (formatted === "") {
        startTimeDisplay.textContent = "";
    } else {
        startTimeDisplay.textContent = `→ ${formatted}`;
    }
};

/**
 * ページタイトルを退勤時刻に合わせて更新する
 */
const updateDocumentTitle = (endTime: string, defaultTitle: string): void => {
    document.title = endTime === "" ? defaultTitle : `${endTime} | ${defaultTitle}`;
};

/**
 * 現在時刻を入力する
 */
const setCurrentTime = (
    startTimeInput: HTMLInputElement,
    startTimeDisplay: HTMLDivElement,
    workHoursInput: HTMLInputElement,
    breakHoursInput: HTMLInputElement,
    endTimeDisplay: HTMLDivElement,
    defaultTitle: string
): void => {
    const currentTime = getCurrentTimeInput();
    startTimeInput.value = currentTime;

    updateStartTimeDisplay(startTimeInput, startTimeDisplay);
    const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
    updateDocumentTitle(endTime, defaultTitle);
};

/**
 * イベントリスナーを設定する
 */
const setupEventListeners = (
    elements: ReturnType<typeof getElements>,
    defaultTitle: string
): void => {
    const {
        startTimeInput,
        workHoursInput,
        breakHoursInput,
        startTimeDisplay,
        endTimeDisplay,
        setCurrentTimeBtn,
    } = elements;

    // 出勤時刻入力時のイベント
    startTimeInput.addEventListener("input", () => {
        updateStartTimeDisplay(startTimeInput, startTimeDisplay);
        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        updateDocumentTitle(endTime, defaultTitle);
    });

    // 勤務時間入力時のイベント
    workHoursInput.addEventListener("input", () => {
        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        updateDocumentTitle(endTime, defaultTitle);
    });

    // 休憩時間入力時のイベント
    breakHoursInput.addEventListener("input", () => {
        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        updateDocumentTitle(endTime, defaultTitle);
    });

    // 現在時刻ボタンクリック時のイベント
    setCurrentTimeBtn.addEventListener("click", () => {
        setCurrentTime(
            startTimeInput,
            startTimeDisplay,
            workHoursInput,
            breakHoursInput,
            endTimeDisplay,
            defaultTitle
        );
    });
};

/**
 * アプリケーションを初期化する
 */
const init = (): void => {
    try {
        const elements = getElements();
        const defaultTitle = document.title;
        setupEventListeners(elements, defaultTitle);
    } catch (error) {
        console.error("アプリケーションの初期化に失敗しました:", error);
    }
};

// DOMContentLoaded後に初期化
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
} else {
    init();
}
