/**
 * UI処理とイベントハンドリング
 */

import { calculateEndTime } from "./calculations.js";
import { buildEndTimeEventRange, createGoogleCalendarUrl, createIcsContent } from "./calendar.js";
import { getCurrentTimeInput } from "./currentTime.js";
import {
    CALENDAR_EVENT_DESCRIPTION,
    CALENDAR_EVENT_DURATION_MINUTES,
    CALENDAR_EVENT_TITLE,
    DEFAULT_BREAK_HOURS,
    DEFAULT_WORK_HOURS,
    ICS_FILE_NAME,
    STORAGE_KEYS,
} from "./constants.js";
import { scheduleEndTimeNotification } from "./notifications.js";
import { getStorage, initializeStoredInput, persistValue } from "./storage.js";
import { extractTimeDigits, setStartTimeDigits, syncStartTimeValue } from "./timeInput.js";
import { formatTimeInput } from "./timeUtils.js";
import { parseUrlParameters } from "./urlParameters.js";
import { isValidHours, isValidTimeInput } from "./validation.js";

type FormState = {
    startTimeDigits: string;
    workHours: number;
    breakHours: number;
};

type CalendarButtons = {
    googleCalendarLink: HTMLAnchorElement;
    icalCalendarBtn: HTMLButtonElement;
};

const getFormState = (
    startTimeInput: HTMLInputElement,
    workHoursInput: HTMLInputElement,
    breakHoursInput: HTMLInputElement
): FormState => {
    const startTimeDigits = extractTimeDigits(startTimeInput.value);
    const workHours = parseFloat(workHoursInput.value);
    const breakHours = parseFloat(breakHoursInput.value);

    return {
        startTimeDigits,
        workHours,
        breakHours,
    };
};

const setButtonAvailability = (button: HTMLButtonElement, disabled: boolean): void => {
    button.disabled = disabled;
    if (disabled) {
        button.setAttribute("aria-disabled", "true");
    } else {
        button.removeAttribute("aria-disabled");
    }
};

const setLinkAvailability = (link: HTMLAnchorElement, disabled: boolean): void => {
    if (disabled) {
        link.setAttribute("aria-disabled", "true");
        link.setAttribute("tabindex", "-1");
        link.classList.add("is-disabled");
    } else {
        link.removeAttribute("aria-disabled");
        link.removeAttribute("tabindex");
        link.classList.remove("is-disabled");
    }
};

const disableCalendarButtons = (buttons: CalendarButtons): void => {
    buttons.googleCalendarLink.removeAttribute("href");
    setLinkAvailability(buttons.googleCalendarLink, true);
    setButtonAvailability(buttons.icalCalendarBtn, true);
    delete buttons.icalCalendarBtn.dataset.icsPayload;
};

const updateCalendarActions = (
    formState: FormState,
    endTime: string,
    buttons: CalendarButtons
): void => {
    if (
        endTime === "" ||
        !isValidTimeInput(formState.startTimeDigits) ||
        !isValidHours(formState.workHours) ||
        !isValidHours(formState.breakHours)
    ) {
        disableCalendarButtons(buttons);
        return;
    }

    const eventRange = buildEndTimeEventRange(endTime, CALENDAR_EVENT_DURATION_MINUTES);
    if (!eventRange) {
        disableCalendarButtons(buttons);
        return;
    }

    const startInfo = isValidTimeInput(formState.startTimeDigits)
        ? formatTimeInput(formState.startTimeDigits)
        : null;
    const startInfoDescription = startInfo ? `出勤: ${startInfo}` : null;
    const endTimeDescription = `退勤予定: ${endTime}`;
    const descriptionParts = [CALENDAR_EVENT_DESCRIPTION, startInfoDescription, endTimeDescription].filter(d => d !== null);
    const description = descriptionParts.join("\n");
    const details = {
        title: CALENDAR_EVENT_TITLE,
        description,
    };

    const googleUrl = createGoogleCalendarUrl(eventRange, details);
    const icsContent = createIcsContent(eventRange, details);

    buttons.googleCalendarLink.href = googleUrl;
    setLinkAvailability(buttons.googleCalendarLink, false);

    buttons.icalCalendarBtn.dataset.icsPayload = icsContent;
    setButtonAvailability(buttons.icalCalendarBtn, false);
};

const setupCalendarButtonActions = (buttons: CalendarButtons): void => {
    buttons.icalCalendarBtn.addEventListener("click", () => {
        const payload = buttons.icalCalendarBtn.dataset.icsPayload;
        if (!payload) {
            return;
        }
        const blob = new Blob([payload], { type: "text/calendar" });
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = ICS_FILE_NAME;
        link.click();
        URL.revokeObjectURL(objectUrl);
    });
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
    const googleCalendarLink = document.getElementById("googleCalendarLink") as HTMLAnchorElement;
    const icalCalendarBtn = document.getElementById("icalCalendarBtn") as HTMLButtonElement;

    if (
        !startTimeInput ||
        !workHoursInput ||
        !breakHoursInput ||
        !endTimeDisplay ||
        !setCurrentTimeBtn ||
        workHourPresetButtons.length === 0 ||
        breakHourPresetButtons.length === 0 ||
        !workHoursPresetGroup ||
        !breakHoursPresetGroup ||
        !googleCalendarLink ||
        !icalCalendarBtn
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
        googleCalendarLink,
        icalCalendarBtn,
    };
};

/**
 * 退勤時刻を更新する
 */
const updateEndTime = (formState: FormState, endTimeDisplay: HTMLDivElement): string => {
    if (
        !isValidTimeInput(formState.startTimeDigits) ||
        !isValidHours(formState.workHours) ||
        !isValidHours(formState.breakHours)
    ) {
        endTimeDisplay.textContent = "--:--";
        return "";
    }

    const endTime = calculateEndTime(
        formState.startTimeDigits,
        formState.workHours,
        formState.breakHours
    );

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

const processEndTimeChange = (
    formState: FormState,
    endTime: string,
    defaultTitle: string,
    calendarButtons: CalendarButtons
): void => {
    handleEndTimeUpdate(endTime, defaultTitle);
    updateCalendarActions(formState, endTime, calendarButtons);
};

/**
 * 現在時刻を入力する
 */
const setCurrentTime = (
    startTimeInput: HTMLInputElement,
    workHoursInput: HTMLInputElement,
    breakHoursInput: HTMLInputElement,
    endTimeDisplay: HTMLDivElement,
    defaultTitle: string,
    calendarButtons: CalendarButtons
): void => {
    const currentTime = getCurrentTimeInput();
    setStartTimeDigits(startTimeInput, currentTime);

    syncStartTimeValue(startTimeInput);
    const formState = getFormState(startTimeInput, workHoursInput, breakHoursInput);
    const endTime = updateEndTime(formState, endTimeDisplay);
    processEndTimeChange(formState, endTime, defaultTitle, calendarButtons);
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
        googleCalendarLink,
        icalCalendarBtn,
    } = elements;
    const calendarButtons: CalendarButtons = {
        googleCalendarLink,
        icalCalendarBtn,
    };
    const presetInputs = [workHoursInput, breakHoursInput];
    const presetGroups = [workHoursPresetGroup, breakHoursPresetGroup];
    setupCalendarButtonActions(calendarButtons);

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
        const formState = getFormState(startTimeInput, workHoursInput, breakHoursInput);
        const endTime = updateEndTime(formState, endTimeDisplay);
        processEndTimeChange(formState, endTime, defaultTitle, calendarButtons);
    });

    // 勤務時間入力時のイベント
    workHoursInput.addEventListener("input", () => {
        const workValue = workHoursInput.value;
        const parsedWork = parseFloat(workValue);

        if (isValidHours(parsedWork)) {
            persistValue(storage, STORAGE_KEYS.workHours, workValue);
        }

        const formState = getFormState(startTimeInput, workHoursInput, breakHoursInput);
        const endTime = updateEndTime(formState, endTimeDisplay);
        processEndTimeChange(formState, endTime, defaultTitle, calendarButtons);
    });

    // 休憩時間入力時のイベント
    breakHoursInput.addEventListener("input", () => {
        const breakValue = breakHoursInput.value;
        const parsedBreak = parseFloat(breakValue);

        if (isValidHours(parsedBreak)) {
            persistValue(storage, STORAGE_KEYS.breakHours, breakValue);
        }

        const formState = getFormState(startTimeInput, workHoursInput, breakHoursInput);
        const endTime = updateEndTime(formState, endTimeDisplay);
        processEndTimeChange(formState, endTime, defaultTitle, calendarButtons);
    });

    // 現在時刻ボタンクリック時のイベント
    setCurrentTimeBtn.addEventListener("click", () => {
        setCurrentTime(
            startTimeInput,
            workHoursInput,
            breakHoursInput,
            endTimeDisplay,
            defaultTitle,
            calendarButtons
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
        const formState = getFormState(startTimeInput, workHoursInput, breakHoursInput);
        const endTime = updateEndTime(formState, endTimeDisplay);
        processEndTimeChange(formState, endTime, defaultTitle, calendarButtons);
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
        const formState = getFormState(startTimeInput, workHoursInput, breakHoursInput);
        const endTime = updateEndTime(formState, endTimeDisplay);
        processEndTimeChange(formState, endTime, defaultTitle, calendarButtons);
    });

    monitorEnterKey(breakHoursInput, () => {
        const formState = getFormState(startTimeInput, workHoursInput, breakHoursInput);
        const endTime = updateEndTime(formState, endTimeDisplay);
        processEndTimeChange(formState, endTime, defaultTitle, calendarButtons);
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
        const initialCalendarButtons: CalendarButtons = {
            googleCalendarLink: elements.googleCalendarLink,
            icalCalendarBtn: elements.icalCalendarBtn,
        };
        disableCalendarButtons(initialCalendarButtons);
        const defaultWorkHours =
            elements.workHoursInput.value || DEFAULT_WORK_HOURS.toString();
        const defaultBreakHours =
            elements.breakHoursInput.value || DEFAULT_BREAK_HOURS.toString();

        initializeStoredInput(storage, elements.workHoursInput, STORAGE_KEYS.workHours, defaultWorkHours);
        initializeStoredInput(storage, elements.breakHoursInput, STORAGE_KEYS.breakHours, defaultBreakHours);

        // URLパラメータがあれば保存値・初期値より優先して入力する。
        // 共有リンクを開いただけで保存値が書き換わらないよう、localStorageへは保存しない。
        const urlParameters = parseUrlParameters(new URLSearchParams(window.location.search));
        if (urlParameters.workHours !== undefined) {
            elements.workHoursInput.value = urlParameters.workHours.toString();
        }
        if (urlParameters.breakHours !== undefined) {
            elements.breakHoursInput.value = urlParameters.breakHours.toString();
        }
        if (urlParameters.startTime !== undefined) {
            setStartTimeDigits(
                elements.startTimeInput,
                urlParameters.startTime.kind === "now"
                    ? getCurrentTimeInput()
                    : urlParameters.startTime.digits
            );
        } else {
            setStartTimeDigits(elements.startTimeInput, elements.startTimeInput.value);
        }

        const initialFormState = getFormState(
            elements.startTimeInput,
            elements.workHoursInput,
            elements.breakHoursInput
        );
        const initialEndTime = updateEndTime(initialFormState, elements.endTimeDisplay);
        processEndTimeChange(initialFormState, initialEndTime, defaultTitle, initialCalendarButtons);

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
