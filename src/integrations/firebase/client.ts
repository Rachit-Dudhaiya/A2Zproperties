import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import type { FirebaseStorage } from "firebase/storage";

const DEFAULT_FIREBASE_AUTH_DOMAIN = "atozproperties-5ab23.firebaseapp.com";

const resolveAuthDomain = () => {
  const configuredDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const isWebsiteDomain = configuredDomain === "atozproperties.co.in" || configuredDomain === "www.atozproperties.co.in";
  return configuredDomain && !isWebsiteDomain ? configuredDomain : DEFAULT_FIREBASE_AUTH_DOMAIN;
};

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: resolveAuthDomain(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let app: FirebaseApp | null = null;
export let auth: Auth | null = null;
export let db: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;

const hasApiKey = typeof firebaseConfig.apiKey === "string" && firebaseConfig.apiKey.length > 5;
if (!hasApiKey) {
  console.error("Firebase config is missing or invalid. Set VITE_FIREBASE_* env vars and restart the dev server.");
} else {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

/**
 * Lazy-loads Firebase Storage only when an admin uploads images.
 */
export async function getStorageInstance(): Promise<FirebaseStorage | null> {
  if (!app) return null;
  if (!storageInstance) {
    const { getStorage } = await import("firebase/storage");
    storageInstance = getStorage(app);
  }
  return storageInstance;
}

export const generateFirebaseToken = async () => {
  try {
    if (!app) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const { isSupported, getMessaging, getToken } = await import("firebase/messaging");
    const supported = await isSupported();
    if (!supported) return;

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const messaging = getMessaging(app);
      await getToken(messaging, {
        vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
      });
    }
  } catch (error) {
    console.warn("generateFirebaseToken failed", error);
  }
};

export default app;

export const getIdToken = async (): Promise<string | null> => {
  try {
    if (!auth || !auth.currentUser) return null;
    const token = await auth.currentUser.getIdToken();
    return token || null;
  } catch (err) {
    console.warn("getIdToken failed", err);
    return null;
  }
};
