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

const STORAGE_KEYS = {
    workHours: "flexy_work_hours",
    breakHours: "flexy_break_hours",
} as const;

/**
 * localStorage取得の安全なラッパー
 */
const getStorage = (): Storage | null => {
    try {
        return window.localStorage;
    } catch (error) {
        console.error("localStorageを利用できません:", error);
        return null;
    }
};

/**
 * 保存値を取得する
 */
const loadStoredValue = (storage: Storage | null, key: string): string | null => {
    if (!storage) {
        return null;
    }

    try {
        return storage.getItem(key);
    } catch (error) {
        console.error("localStorageからの読み取りに失敗しました:", error);
        return null;
    }
};

/**
 * 保存値を書き込む
 */
const persistValue = (storage: Storage | null, key: string, value: string): void => {
    if (!storage) {
        return;
    }

    try {
        storage.setItem(key, value);
    } catch (error) {
        console.error("localStorageへの書き込みに失敗しました:", error);
    }
};

/**
 * 入力欄を永続化した値で初期化する
 */
const initializeStoredInput = (
    storage: Storage | null,
    input: HTMLInputElement,
    key: string,
    fallbackValue: string
): void => {
    const storedValue = loadStoredValue(storage, key);

    if (storedValue === null) {
        input.value = fallbackValue;
        return;
    }

    const parsed = parseFloat(storedValue);
    input.value = isValidHours(parsed) ? storedValue : fallbackValue;
};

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
    const workHourPresetButtons = Array.from(
        document.querySelectorAll<HTMLButtonElement>("[data-work-hours]")
    );
    const breakHourPresetButtons = Array.from(
        document.querySelectorAll<HTMLButtonElement>("[data-break-hours]")
    );

    if (
        !startTimeInput ||
        !workHoursInput ||
        !breakHoursInput ||
        !startTimeDisplay ||
        !endTimeDisplay ||
        !setCurrentTimeBtn ||
        workHourPresetButtons.length === 0 ||
        breakHourPresetButtons.length === 0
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
        workHourPresetButtons,
        breakHourPresetButtons,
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
    defaultTitle: string,
    storage: Storage | null
): void => {
    const {
        startTimeInput,
        workHoursInput,
        breakHoursInput,
        startTimeDisplay,
        endTimeDisplay,
        setCurrentTimeBtn,
        workHourPresetButtons,
        breakHourPresetButtons,
    } = elements;

    // 出勤時刻入力時のイベント
    startTimeInput.addEventListener("input", () => {
        updateStartTimeDisplay(startTimeInput, startTimeDisplay);
        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        updateDocumentTitle(endTime, defaultTitle);
    });

    // 勤務時間入力時のイベント
    workHoursInput.addEventListener("input", () => {
        const workValue = workHoursInput.value;
        const parsedWork = parseFloat(workValue);

        if (isValidHours(parsedWork)) {
            persistValue(storage, STORAGE_KEYS.workHours, workValue);
        }

        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        updateDocumentTitle(endTime, defaultTitle);
    });

    // 休憩時間入力時のイベント
    breakHoursInput.addEventListener("input", () => {
        const breakValue = breakHoursInput.value;
        const parsedBreak = parseFloat(breakValue);

        if (isValidHours(parsedBreak)) {
            persistValue(storage, STORAGE_KEYS.breakHours, breakValue);
        }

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

    const applyPresetSelection = (inputValue: string, key: string): void => {
        if (key === STORAGE_KEYS.workHours) {
            workHoursInput.value = inputValue;
        } else {
            breakHoursInput.value = inputValue;
        }

        persistValue(storage, key, inputValue);
        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        updateDocumentTitle(endTime, defaultTitle);
    };

    workHourPresetButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const value = button.dataset.workHours;
            if (!value) {
                return;
            }

            const parsed = parseFloat(value);
            if (!isValidHours(parsed)) {
                return;
            }

            applyPresetSelection(value, STORAGE_KEYS.workHours);
        });
    });

    breakHourPresetButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const value = button.dataset.breakHours;
            if (!value) {
                return;
            }

            const parsed = parseFloat(value);
            if (!isValidHours(parsed)) {
                return;
            }

            applyPresetSelection(value, STORAGE_KEYS.breakHours);
        });
    });
};

/**
 * アプリケーションを初期化する
 */
const init = (): void => {
    try {
        const elements = getElements();
        const defaultTitle = document.title;
        const storage = getStorage();
        const defaultWorkHours = elements.workHoursInput.value || "8";
        const defaultBreakHours = elements.breakHoursInput.value || "1";

        initializeStoredInput(storage, elements.workHoursInput, STORAGE_KEYS.workHours, defaultWorkHours);
        initializeStoredInput(storage, elements.breakHoursInput, STORAGE_KEYS.breakHours, defaultBreakHours);

        const initialEndTime = updateEndTime(
            elements.startTimeInput,
            elements.workHoursInput,
            elements.breakHoursInput,
            elements.endTimeDisplay
        );
        updateDocumentTitle(initialEndTime, defaultTitle);

        setupEventListeners(elements, defaultTitle, storage);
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
