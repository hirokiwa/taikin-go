/**
 * UI処理とイベントハンドリング
 */

import {
    calculateEndTime,
    getCurrentTimeInput,
    isValidTimeInput,
    isValidHours,
    millisecondsUntilTime,
} from "./logic.js";

const STORAGE_KEYS = {
    workHours: "flexy_work_hours",
    breakHours: "flexy_break_hours",
} as const;

const MAX_TIME_DIGITS = 4;
let notificationTimerId: number | null = null;

const extractTimeDigits = (value: string): string => {
    return value.replace(/\D/g, "").slice(0, MAX_TIME_DIGITS);
};

const formatTimeWithColon = (digits: string): string => {
    if (digits.length <= 2) {
        return digits;
    }

    return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

const syncStartTimeValue = (input: HTMLInputElement): string => {
    const digits = extractTimeDigits(input.value);
    input.value = formatTimeWithColon(digits);
    return digits;
};

const setStartTimeDigits = (input: HTMLInputElement, digits: string): void => {
    const normalized = extractTimeDigits(digits);
    input.value = formatTimeWithColon(normalized);
};

const clearNotificationSchedule = (): void => {
    if (notificationTimerId !== null) {
        window.clearTimeout(notificationTimerId);
        notificationTimerId = null;
    }
};

const isNotificationSupported = (): boolean => {
    return "Notification" in window;
};

const scheduleEndTimeNotification = (endTime: string, defaultTitle: string): void => {
    clearNotificationSchedule();

    if (endTime === "" || !isNotificationSupported()) {
        return;
    }

    const schedule = (): void => {
        const remaining = millisecondsUntilTime(endTime);
        if (remaining <= 0) {
            return;
        }

        notificationTimerId = window.setTimeout(() => {
            console.log("Sending end time notification");
            new Notification("🎉退勤時刻になりました", {
                body: `${endTime}になりました。お疲れさまでした！`,
                tag: "flexy-end-time",
                renotify: false,
            });
            notificationTimerId = null;
        }, remaining);
    };

    if (Notification.permission === "granted") {
        schedule();
        return;
    }

    if (Notification.permission === "default") {
        Notification.requestPermission().then((status) => {
            if (status === "granted") {
                schedule();
            }
        });
    }
};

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
    const endTimeDisplay = document.getElementById("endTimeDisplay") as HTMLDivElement;
    const setCurrentTimeBtn = document.getElementById("setCurrentTimeBtn") as HTMLButtonElement;
    const workHourPresetButtons = Array.from(
        document.querySelectorAll<HTMLButtonElement>("[data-work-hours]")
    );
    const breakHourPresetButtons = Array.from(
        document.querySelectorAll<HTMLButtonElement>("[data-break-hours]")
    );
    const workHoursPresetGroup = workHoursInput
        .closest(".form-group")
        ?.querySelector(".preset-group") as HTMLDivElement | null;
    const breakHoursPresetGroup = breakHoursInput
        .closest(".form-group")
        ?.querySelector(".preset-group") as HTMLDivElement | null;

    if (
        !startTimeInput ||
        !workHoursInput ||
        !breakHoursInput ||
        !endTimeDisplay ||
        !setCurrentTimeBtn ||
        workHourPresetButtons.length === 0 ||
        breakHourPresetButtons.length === 0 ||
        !workHoursPresetGroup ||
        !breakHoursPresetGroup
    ) {
        throw new Error("必要なDOM要素が見つかりません");
    }

    return {
        startTimeInput,
        workHoursInput,
        breakHoursInput,
        endTimeDisplay,
        setCurrentTimeBtn,
        workHourPresetButtons,
        breakHourPresetButtons,
        workHoursPresetGroup,
        breakHoursPresetGroup,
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
    const startTimeDigits = extractTimeDigits(startTimeInput.value);
    const workHours = parseFloat(workHoursInput.value);
    const breakHours = parseFloat(breakHoursInput.value);

    if (
        !isValidTimeInput(startTimeDigits) ||
        !isValidHours(workHours) ||
        !isValidHours(breakHours)
    ) {
        endTimeDisplay.textContent = "--:--";
        return "";
    }

    const endTime = calculateEndTime(startTimeDigits, workHours, breakHours);

    if (endTime === "") {
        endTimeDisplay.textContent = "--:--";
        return "";
    }

    endTimeDisplay.textContent = endTime;
    return endTime;
};

/**
 * ページタイトルを退勤時刻に合わせて更新する
 */
const updateDocumentTitle = (endTime: string, defaultTitle: string): void => {
    document.title = endTime === "" ? defaultTitle : `${endTime} | ${defaultTitle}`;
};

const handleEndTimeUpdate = (endTime: string, defaultTitle: string): void => {
    updateDocumentTitle(endTime, defaultTitle);
    scheduleEndTimeNotification(endTime, defaultTitle);
};

/**
 * 現在時刻を入力する
 */
const setCurrentTime = (
    startTimeInput: HTMLInputElement,
    workHoursInput: HTMLInputElement,
    breakHoursInput: HTMLInputElement,
    endTimeDisplay: HTMLDivElement,
    defaultTitle: string
): void => {
    const currentTime = getCurrentTimeInput();
    setStartTimeDigits(startTimeInput, currentTime);

    syncStartTimeValue(startTimeInput);
    const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
    handleEndTimeUpdate(endTime, defaultTitle);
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
        endTimeDisplay,
        setCurrentTimeBtn,
        workHourPresetButtons,
        breakHourPresetButtons,
        workHoursPresetGroup,
        breakHoursPresetGroup,
    } = elements;
    const presetInputs = [workHoursInput, breakHoursInput];
    const presetGroups = [workHoursPresetGroup, breakHoursPresetGroup];

    const showPresetGroup = (group: HTMLDivElement): void => {
        group.classList.add("is-visible");
    };

    const hidePresetGroup = (group: HTMLDivElement): void => {
        group.classList.remove("is-visible");
    };

    const managePresetVisibility = (
        targetInput: HTMLInputElement,
        buttons: HTMLButtonElement[],
        group: HTMLDivElement
    ): void => {
        const buttonSet = new Set(buttons);
        const maybeHide = (): void => {
            window.requestAnimationFrame(() => {
                const active = document.activeElement;
                if (active === targetInput) {
                    return;
                }
                if (buttonSet.has(active as HTMLButtonElement)) {
                    return;
                }
                hidePresetGroup(group);
            });
        };

        targetInput.addEventListener("focus", () => {
            showPresetGroup(group);
        });
        targetInput.addEventListener("blur", maybeHide);
        buttons.forEach((button) => {
            button.addEventListener("focus", () => {
                showPresetGroup(group);
            });
            button.addEventListener("blur", maybeHide);
        });
    };

    managePresetVisibility(workHoursInput, workHourPresetButtons, workHoursPresetGroup);
    managePresetVisibility(breakHoursInput, breakHourPresetButtons, breakHoursPresetGroup);

    const monitorKeyboardDismissal = (): void => {
        const viewport = window.visualViewport;
        const state = { height: viewport?.height ?? window.innerHeight };
        const hideIfDismissed = (): void => {
            const currentHeight = viewport?.height ?? window.innerHeight;
            const keyboardLikelyDismissed = currentHeight > state.height + 20;
            if (keyboardLikelyDismissed) {
                const activeElement = document.activeElement;
                const isPresetInputActive = presetInputs.some(
                    (inputElement) => inputElement === activeElement
                );
                if (isPresetInputActive) {
                    presetGroups.forEach(hidePresetGroup);
                }
            }
            state.height = currentHeight;
        };

        if (viewport) {
            viewport.addEventListener("resize", hideIfDismissed);
        } else {
            window.addEventListener("resize", hideIfDismissed);
        }
    };

    monitorKeyboardDismissal();
    const monitorEnterKey = (
        input: HTMLInputElement,
        handler: () => void
    ): void => {
        input.addEventListener("keydown", (event) => {
            if (event.key !== "Enter") {
                return;
            }

            event.preventDefault();
            handler();
            input.blur();
        });
    };

    // 出勤時刻入力時のイベント
    startTimeInput.addEventListener("input", () => {
        syncStartTimeValue(startTimeInput);
        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        handleEndTimeUpdate(endTime, defaultTitle);
    });

    // 勤務時間入力時のイベント
    workHoursInput.addEventListener("input", () => {
        const workValue = workHoursInput.value;
        const parsedWork = parseFloat(workValue);

        if (isValidHours(parsedWork)) {
            persistValue(storage, STORAGE_KEYS.workHours, workValue);
        }

        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        handleEndTimeUpdate(endTime, defaultTitle);
    });

    // 休憩時間入力時のイベント
    breakHoursInput.addEventListener("input", () => {
        const breakValue = breakHoursInput.value;
        const parsedBreak = parseFloat(breakValue);

        if (isValidHours(parsedBreak)) {
            persistValue(storage, STORAGE_KEYS.breakHours, breakValue);
        }

        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        handleEndTimeUpdate(endTime, defaultTitle);
    });

    // 現在時刻ボタンクリック時のイベント
    setCurrentTimeBtn.addEventListener("click", () => {
        setCurrentTime(
            startTimeInput,
            workHoursInput,
            breakHoursInput,
            endTimeDisplay,
            defaultTitle
        );
    });

    const applyPresetSelection = (
        inputValue: string,
        key: string,
        targetGroup: HTMLDivElement
    ): void => {
        if (key === STORAGE_KEYS.workHours) {
            workHoursInput.value = inputValue;
            workHoursInput.dispatchEvent(new Event("input"));
            workHoursInput.blur();
        } else {
            breakHoursInput.value = inputValue;
            breakHoursInput.dispatchEvent(new Event("input"));
            breakHoursInput.blur();
        }

        persistValue(storage, key, inputValue);
        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        handleEndTimeUpdate(endTime, defaultTitle);
        hidePresetGroup(targetGroup);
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

            applyPresetSelection(value, STORAGE_KEYS.workHours, workHoursPresetGroup);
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

            applyPresetSelection(value, STORAGE_KEYS.breakHours, breakHoursPresetGroup);
        });
    });

    monitorEnterKey(workHoursInput, () => {
        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        handleEndTimeUpdate(endTime, defaultTitle);
    });

    monitorEnterKey(breakHoursInput, () => {
        const endTime = updateEndTime(startTimeInput, workHoursInput, breakHoursInput, endTimeDisplay);
        handleEndTimeUpdate(endTime, defaultTitle);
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
        setStartTimeDigits(elements.startTimeInput, elements.startTimeInput.value);

        const initialEndTime = updateEndTime(
            elements.startTimeInput,
            elements.workHoursInput,
            elements.breakHoursInput,
            elements.endTimeDisplay
        );
        handleEndTimeUpdate(initialEndTime, defaultTitle);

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
