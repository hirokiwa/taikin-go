import { isValidHours } from "./validation.js";

export const getStorage = (): Storage | null => {
    try {
        return window.localStorage;
    } catch (error) {
        console.error("localStorageを利用できません:", error);
        return null;
    }
};

export const loadStoredValue = (storage: Storage | null, key: string): string | null => {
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

export const persistValue = (storage: Storage | null, key: string, value: string): void => {
    if (!storage) {
        return;
    }

    try {
        storage.setItem(key, value);
    } catch (error) {
        console.error("localStorageへの書き込みに失敗しました:", error);
    }
};

export const initializeStoredInput = (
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
