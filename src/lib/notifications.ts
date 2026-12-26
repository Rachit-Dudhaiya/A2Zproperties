import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db, getIdToken } from "@/integrations/firebase/client";
import { GOOGLE_SHEET_URL, UPI_ID } from "@/lib/data";

/**
 * Resolves the backend API base URL safely across local dev, LAN devices, and production.
 * Prevents cross-origin localhost:3000 CORS/preflight errors when accessed via LAN IP or preview builds.
 */
export function resolveApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_FUNCTIONS_URL as string | undefined)?.trim();
  if (!configured) return "/api";

  // Ignore known malformed Cloud Functions hostname if left in deployment env vars
  if (/atozproperties-5ab23-us-central1\.cloudfunctions\.net/i.test(configured)) {
    return "/api";
  }

  const isLocalTarget = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(configured);
  if (isLocalTarget) {
    if (import.meta.env.DEV) {
      // Route through Vite's same-origin /api proxy so LAN devices & Lighthouse avoid CORS preflight failures
      return "/api";
    }
    if (typeof window !== "undefined" && !["localhost", "127.0.0.1"].includes(window.location.hostname)) {
      return "/api";
    }
  }

  // Prevent browser Mixed Content block when an HTTPS page tries to fetch an http:// endpoint
  if (typeof window !== "undefined" && window.location.protocol === "https:" && /^http:\/\//i.test(configured)) {
    return "/api";
  }

  return configured.replace(/\/$/, "");
}

export interface AdminNotificationPayload {
  type: "booking" | "inquiry" | "contact" | string;
  refId: string;
  title: string;
  message: string;
}

/**
 * Records an admin notification document in Firestore and triggers push notification endpoint.
 */
export async function notifyAdmin(payload: AdminNotificationPayload): Promise<void> {
  if (!db) return;
  try {
    await addDoc(collection(db, "notifications"), {
      type: payload.type,
      refId: payload.refId,
      title: payload.title,
      message: payload.message,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("Failed to create Firestore notification", err);
  }

  try {
    const fnUrl = resolveApiBaseUrl();
    const token = await getIdToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    await fetch(`${fnUrl}/sendNotification`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.warn("sendNotification call failed", err);
  }
}

export async function submitAppsScriptWebhook(payload: Record<string, unknown>): Promise<void> {
  const webhookUrl = import.meta.env.VITE_APPS_SCRIPT_WEBHOOK_URL;
  const webhookSecret = import.meta.env.VITE_APPS_SCRIPT_WEBHOOK_SECRET;
  if (!webhookUrl) return;
  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(webhookSecret ? { "x-webhook-secret": webhookSecret } : {}),
      },
      body: JSON.stringify({ ...payload, submittedAt: new Date().toISOString() }),
    });
  } catch (err) {
    console.warn("Apps Script webhook failed", err);
  }
}

const fileToBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

export async function uploadPaymentScreenshotToSheet(params: {
  file: File;
  bookingId?: string;
  name: string;
  phone: string;
  amount: number;
  propertyId: string;
  propertyTitle: string;
  visitDate: string;
  timeSlot: string;
  paymentMethod: string;
}): Promise<void> {
  const base64 = await fileToBase64(params.file);
  const formData = new FormData();
  formData.append("bookingId", params.bookingId || "");
  formData.append("name", params.name || "");
  formData.append("phone", params.phone || "");
  formData.append("amount", String(params.amount));
  formData.append("upi", UPI_ID);
  formData.append("propertyId", params.propertyId || "");
  formData.append("propertyTitle", params.propertyTitle || "");
  formData.append("visitDate", params.visitDate || "");
  formData.append("timeSlot", params.timeSlot || "");
  formData.append("paymentMethod", params.paymentMethod);
  formData.append("screenshotName", params.file.name);
  formData.append("screenshot", base64);
  formData.append("timestamp", new Date().toISOString());

  try {
    const res = await fetch(GOOGLE_SHEET_URL, { method: "POST", body: formData });
    if (res.type !== "opaque" && !res.ok) throw new Error(`Sheet error ${res.status}`);
  } catch {
    await fetch(GOOGLE_SHEET_URL, { method: "POST", mode: "no-cors", body: formData });
  }
}
