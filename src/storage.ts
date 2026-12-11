/**
 * localStorageへのアクセスだけを担う薄いシェル。
 * 値の解釈・初期値の決定はformState側の純粋関数で行う。
 */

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
