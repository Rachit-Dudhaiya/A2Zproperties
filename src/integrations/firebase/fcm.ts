import app, { db } from "./client";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || "";
const recentNotificationTags = new Set<string>();

/**
 * Displays a native browser/OS desktop notification (like Windows Chrome toast)
 * when Notification permission is granted and the origin is a secure context.
 */
export async function showDesktopNotification(params: {
  title: string;
  body?: string;
  url?: string;
  tag?: string;
}): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (!window.isSecureContext || window.Notification.permission !== "granted") return false;

  if (params.tag) {
    if (recentNotificationTags.has(params.tag)) return false;
    recentNotificationTags.add(params.tag);
    setTimeout(() => recentNotificationTags.delete(params.tag!), 15_000);
  }

  const options: NotificationOptions = {
    body: params.body || "",
    icon: "/az-logo-clean.png",
    badge: "/az-logo-clean.png",
    tag: params.tag,
    data: { url: params.url || "/dashboard" },
  };

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration("/firebase-messaging-sw.js")
        || await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(params.title, options);
        return true;
      }
    }
  } catch {
    // Fall back to window.Notification below
  }

  try {
    const n = new window.Notification(params.title, options);
    n.onclick = () => {
      window.focus();
      if (params.url) window.location.assign(params.url);
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

export async function registerAdminFcmToken(uid?: string) {
  if (!app || !db) return;
  if (!VAPID_KEY) {
    console.warn("VAPID key not configured - push notifications will not work");
    return;
  }
  try {
    const { isSupported, getMessaging, getToken } = await import("firebase/messaging");
    const supported = await isSupported();
    if (!supported) return;

    let serviceWorkerRegistration: ServiceWorkerRegistration | undefined;
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      try {
        serviceWorkerRegistration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
      } catch (swErr) {
        console.warn("Service worker registration for FCM failed:", swErr);
      }
    }

    const messaging = getMessaging(app);
    const currentToken = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      ...(serviceWorkerRegistration ? { serviceWorkerRegistration } : {}),
    });
    if (!currentToken) return;

    try {
      await setDoc(doc(db, "fcm_tokens", currentToken), {
        token: currentToken,
        uid: uid || null,
        role: "admin",
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      console.warn("Failed to save FCM token to Firestore", e);
    }
    return currentToken;
  } catch (err) {
    console.warn("FCM registration failed", err);
  }
}

export function onForegroundMessage(handler: (payload: any) => void) {
  if (!app || typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
    return () => undefined;
  }
  let unsubscribe: (() => void) | undefined;
  let cancelled = false;

  import("firebase/messaging")
    .then(async ({ isSupported, getMessaging, onMessage }) => {
      const supported = await isSupported();
      if (!supported || cancelled || !app) return;
      const messaging = getMessaging(app);
      unsubscribe = onMessage(messaging, handler as any) as unknown as () => void;
    })
    .catch((e) => console.warn("FCM foreground setup failed", e));

  return () => {
    cancelled = true;
    try {
      if (typeof unsubscribe === "function") unsubscribe();
    } catch {
      /* ignore */
    }
  };
}

export default { registerAdminFcmToken, onForegroundMessage, showDesktopNotification };
