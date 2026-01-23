import { NOTIFICATION_TAG } from "./constants.js";
import { millisecondsUntilTime } from "./timeUtils.js";

let notificationTimerId: number | null = null;

const clearNotificationSchedule = (): void => {
    if (notificationTimerId !== null) {
        window.clearTimeout(notificationTimerId);
        notificationTimerId = null;
    }
};

const isNotificationSupported = (): boolean => {
    return "Notification" in window;
};

export const scheduleEndTimeNotification = (endTime: string): void => {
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
            new Notification("🎉退勤時刻になりました", {
                body: `${endTime}になりました。お疲れさまでした！`,
                tag: NOTIFICATION_TAG,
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
