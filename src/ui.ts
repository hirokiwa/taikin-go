/**
 * UI処理とイベントハンドリング。
 *
 * 状態の決定・遷移・導出はformState.tsなどの純粋関数に寄せ、
 * このファイルはDOMへの描画とイベントの受け付けだけを担う薄いシェル。
 * 入力欄のvalueを書き換えるのはrenderFormStateだけ。
 */

import { buildEndTimeEventRange, createGoogleCalendarUrl, createIcsContent } from "./calendar.js";
import {
    CALENDAR_EVENT_DESCRIPTION,
    CALENDAR_EVENT_DURATION_MINUTES,
    CALENDAR_EVENT_TITLE,
    DEFAULT_BREAK_HOURS,
    DEFAULT_WORK_HOURS,
    ICS_FILE_NAME,
    STORAGE_KEYS,
} from "./constants.js";
import { getCurrentTimeInput } from "./currentTime.js";
import {
    deriveFormResult,
    resolveInitialFormState,
    withBreakHoursInput,
    withStartTimeDigits,
    withStartTimeInput,
    withWorkHoursInput,
} from "./formState.js";
import type { FormResult, FormState } from "./formState.js";
import { scheduleEndTimeNotification } from "./notifications.js";
import { getStorage, loadStoredValue, persistValue } from "./storage.js";
import { formatTimeWithColon } from "./timeInput.js";
import { formatTimeInput } from "./timeUtils.js";
import { parseUrlParameters } from "./urlParameters.js";
import { isValidTimeInput, parseHours } from "./validation.js";

type CalendarButtons = {
    googleCalendarLink: HTMLAnchorElement;
    icalCalendarBtn: HTMLButtonElement;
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

type Elements = ReturnType<typeof getElements>;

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

const renderCalendarActions = (
    state: FormState,
    result: FormResult,
    buttons: CalendarButtons
): void => {
    if (result.endTime === "") {
        disableCalendarButtons(buttons);
        return;
    }

    const eventRange = buildEndTimeEventRange(result.endTime, CALENDAR_EVENT_DURATION_MINUTES);
    if (!eventRange) {
        disableCalendarButtons(buttons);
        return;
    }

    const startInfo = isValidTimeInput(state.startTimeDigits)
        ? formatTimeInput(state.startTimeDigits)
        : null;
    const startInfoDescription = startInfo ? `出勤: ${startInfo}` : null;
    const endTimeDescription = `退勤予定: ${result.endTime}`;
    const descriptionParts = [CALENDAR_EVENT_DESCRIPTION, startInfoDescription, endTimeDescription].filter(d => d !== null);
    const description = descriptionParts.join("\n");
    const details = {
        title: CALENDAR_EVENT_TITLE,
        description,
    };

    buttons.googleCalendarLink.href = createGoogleCalendarUrl(eventRange, details);
    setLinkAvailability(buttons.googleCalendarLink, false);

    buttons.icalCalendarBtn.dataset.icsPayload = createIcsContent(eventRange, details);
    setButtonAvailability(buttons.icalCalendarBtn, false);
};

/**
 * 状態をDOMへ描画する。入力欄・退勤時刻表示を書き換えるのはここだけ。
 */
const renderFormState = (elements: Elements, state: FormState, result: FormResult): void => {
    elements.startTimeInput.value = formatTimeWithColon(state.startTimeDigits);
    elements.workHoursInput.value = state.workHoursInput;
    elements.breakHoursInput.value = state.breakHoursInput;
    elements.endTimeDisplay.textContent = result.endTime === "" ? "--:--" : result.endTime;
    renderCalendarActions(state, result, elements);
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

type FormController = {
    getState: () => FormState;
    commit: (nextState: FormState) => void;
};

/**
 * 現在の状態を保持し、遷移のたびに描画と副作用（タイトル・通知）をまとめて行う。
 */
const createFormController = (
    elements: Elements,
    defaultTitle: string,
    initialState: FormState
): FormController => {
    const holder = { state: initialState };

    const commit = (nextState: FormState): void => {
        holder.state = nextState;
        const result = deriveFormResult(nextState);
        renderFormState(elements, nextState, result);
        document.title = result.endTime === "" ? defaultTitle : `${result.endTime} | ${defaultTitle}`;
        scheduleEndTimeNotification(result.endTime);
    };

    return {
        getState: () => holder.state,
        commit,
    };
};

/**
 * イベントリスナーを設定する。
 * ハンドラは入力値を純粋な状態遷移に変換してcommitするだけで、DOMは直接触らない
 * （プリセット表示やフォーカスなど、状態に含まれない見た目の操作を除く）。
 */
const setupEventListeners = (
    elements: Elements,
    storage: Storage | null,
    controller: FormController
): void => {
    const {
        startTimeInput,
        workHoursInput,
        breakHoursInput,
        setCurrentTimeBtn,
        workHourPresetButtons,
        breakHourPresetButtons,
        workHoursPresetGroup,
        breakHoursPresetGroup,
    } = elements;
    const presetInputs = [workHoursInput, breakHoursInput];
    const presetGroups = [workHoursPresetGroup, breakHoursPresetGroup];
    setupCalendarButtonActions(elements);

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
        const viewportState = { height: viewport?.height ?? window.innerHeight };
        const hideIfDismissed = (): void => {
            const currentHeight = viewport?.height ?? window.innerHeight;
            const keyboardLikelyDismissed = currentHeight > viewportState.height + 20;
            if (keyboardLikelyDismissed) {
                const activeElement = document.activeElement;
                const isPresetInputActive = presetInputs.some(
                    (inputElement) => inputElement === activeElement
                );
                if (isPresetInputActive) {
                    presetGroups.forEach(hidePresetGroup);
                }
            }
            viewportState.height = currentHeight;
        };

        if (viewport) {
            viewport.addEventListener("resize", hideIfDismissed);
        } else {
            window.addEventListener("resize", hideIfDismissed);
        }
    };

    monitorKeyboardDismissal();

    const blurOnEnter = (input: HTMLInputElement): void => {
        input.addEventListener("keydown", (event) => {
            if (event.key !== "Enter") {
                return;
            }

            event.preventDefault();
            input.blur();
        });
    };

    blurOnEnter(workHoursInput);
    blurOnEnter(breakHoursInput);

    startTimeInput.addEventListener("input", () => {
        controller.commit(withStartTimeInput(controller.getState(), startTimeInput.value));
    });

    workHoursInput.addEventListener("input", () => {
        const value = workHoursInput.value;
        if (parseHours(value) !== undefined) {
            persistValue(storage, STORAGE_KEYS.workHours, value);
        }
        controller.commit(withWorkHoursInput(controller.getState(), value));
    });

    breakHoursInput.addEventListener("input", () => {
        const value = breakHoursInput.value;
        if (parseHours(value) !== undefined) {
            persistValue(storage, STORAGE_KEYS.breakHours, value);
        }
        controller.commit(withBreakHoursInput(controller.getState(), value));
    });

    setCurrentTimeBtn.addEventListener("click", () => {
        controller.commit(withStartTimeDigits(controller.getState(), getCurrentTimeInput()));
    });

    workHourPresetButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const value = button.dataset.workHours;
            if (value === undefined || parseHours(value) === undefined) {
                return;
            }

            persistValue(storage, STORAGE_KEYS.workHours, value);
            controller.commit(withWorkHoursInput(controller.getState(), value));
            workHoursInput.blur();
            hidePresetGroup(workHoursPresetGroup);
        });
    });

    breakHourPresetButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const value = button.dataset.breakHours;
            if (value === undefined || parseHours(value) === undefined) {
                return;
            }

            persistValue(storage, STORAGE_KEYS.breakHours, value);
            controller.commit(withBreakHoursInput(controller.getState(), value));
            breakHoursInput.blur();
            hidePresetGroup(breakHoursPresetGroup);
        });
    });
};

/**
 * アプリケーションを初期化する。
 * URLパラメータ・保存値・初期値から初期状態を純粋に決めて、一度だけ描画する。
 * URLパラメータの値はlocalStorageへ保存しない
 * （共有リンクを開いただけで保存値が書き換わらないようにするため）。
 */
const init = (): void => {
    try {
        const elements = getElements();
        const storage = getStorage();
        const initialState = resolveInitialFormState({
            storedWorkHours: loadStoredValue(storage, STORAGE_KEYS.workHours),
            storedBreakHours: loadStoredValue(storage, STORAGE_KEYS.breakHours),
            defaultWorkHours: elements.workHoursInput.value || DEFAULT_WORK_HOURS.toString(),
            defaultBreakHours: elements.breakHoursInput.value || DEFAULT_BREAK_HOURS.toString(),
            urlParameters: parseUrlParameters(new URLSearchParams(window.location.search)),
            currentTimeDigits: getCurrentTimeInput(),
        });
        const controller = createFormController(elements, document.title, initialState);

        controller.commit(initialState);
        setupEventListeners(elements, storage, controller);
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
