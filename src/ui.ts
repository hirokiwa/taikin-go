/**
 * UI処理とイベントハンドリング
 */

import { calculateEndTime } from "./calculations.js";
import { getCurrentTimeInput } from "./currentTime.js";
import { DEFAULT_BREAK_HOURS, DEFAULT_WORK_HOURS, STORAGE_KEYS } from "./constants.js";
import { scheduleEndTimeNotification } from "./notifications.js";
import { getStorage, initializeStoredInput, persistValue } from "./storage.js";
import { extractTimeDigits, setStartTimeDigits, syncStartTimeValue } from "./timeInput.js";
import { isValidHours, isValidTimeInput } from "./validation.js";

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
    scheduleEndTimeNotification(endTime);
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
        const defaultWorkHours =
            elements.workHoursInput.value || DEFAULT_WORK_HOURS.toString();
        const defaultBreakHours =
            elements.breakHoursInput.value || DEFAULT_BREAK_HOURS.toString();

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
        window.requestAnimationFrame(() => {
            elements.setCurrentTimeBtn.focus();
        });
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
