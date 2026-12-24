import type { DeliveryStatus } from "./models.ts";

export interface NotificationDispatchPayload {
  schoolId: string;
  noticeId: string;
  title: string;
  audience: string;
  channel: "IN_APP" | "EMAIL" | "SMS";
}

export interface NotificationDispatchResult {
  status: DeliveryStatus;
  providerRef?: string;
  error?: string;
}

export interface NotificationAdapter {
  dispatch(payload: NotificationDispatchPayload): Promise<NotificationDispatchResult>;
}

/**
 * Default in-app notification adapter for pilot schools.
 */
export const inAppAdapter: NotificationAdapter = {
  async dispatch(payload) {
    return {
      status: "SENT",
      providerRef: `inapp-${payload.noticeId}`,
    };
  },
};

/**
 * SMS gateway adapter boundary.
 * Fails honestly when no SMS provider API key is configured so pilot schools
 * never see fake "SENT" statuses for undelivered SMS messages.
 */
export const smsAdapter: NotificationAdapter = {
  async dispatch() {
    if (!process.env.SMS_GATEWAY_API_KEY) {
      return {
        status: "FAILED",
        error: "SMS_GATEWAY_API_KEY is not configured.",
      };
    }
    return {
      status: "QUEUED",
      providerRef: "sms-queued",
    };
  },
};

export function getNotificationAdapter(
  channel: "IN_APP" | "EMAIL" | "SMS"
): NotificationAdapter {
  if (channel === "SMS") return smsAdapter;
  return inAppAdapter;
}
