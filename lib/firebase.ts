import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAnalytics, isSupported, logEvent as firebaseLogEvent, Analytics } from "firebase/analytics";
import { getFirestore, collection, addDoc, serverTimestamp, Firestore } from "firebase/firestore";

const rawApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBf7JLbXWaV6DMDiLrpF7G0dypSLz_LcJw";
const rawAppId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

const firebaseConfig = {
  apiKey: rawApiKey,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "anup-portfolio-1.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "anup-portfolio-1",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "anup-portfolio-1.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "571700589578",
  ...(rawAppId && rawAppId !== "1:571700589578:web:e9ad29723a16150bf6dbf3" ? { appId: rawAppId } : {}),
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-1G4FJJVWEB",
};

// Check if valid Firebase configuration values are present
const isConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== "your-api-key" &&
  firebaseConfig.apiKey !== "YOUR_ACTUAL_API_KEY"
);

// Initialize Firebase App instance safely (singleton pattern)
let app: FirebaseApp | null = null;
let db: Firestore | null = null;

if (isConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  db = getFirestore(app);
}

let analyticsInstance: Analytics | null = null;
let analyticsPromise: Promise<Analytics | null> | null = null;
let warnedMissingConfig = false;

/**
 * Safely retrieve the Analytics instance on the client-side.
 */
export const getClientAnalytics = async (): Promise<Analytics | null> => {
  if (typeof window === "undefined") return null;

  if (!isConfigured || !app) {
    if (process.env.NODE_ENV === "development" && !warnedMissingConfig) {
      console.info(
        "[Firebase Analytics] Tracking is disabled: add NEXT_PUBLIC_FIREBASE_API_KEY and NEXT_PUBLIC_FIREBASE_APP_ID to your .env.local file to enable."
      );
      warnedMissingConfig = true;
    }
    return null;
  }

  if (analyticsInstance) return analyticsInstance;

  if (!analyticsPromise) {
    analyticsPromise = (async () => {
      try {
        const supported = await isSupported();
        if (supported && app) {
          analyticsInstance = getAnalytics(app);
          return analyticsInstance;
        }
      } catch (err) {
        console.warn("[Firebase Analytics] Skipped or unsupported in this browser environment:", err);
      }
      return null;
    })();
  }

  return analyticsPromise;
};

/**
 * Universal safe helper to log Google Analytics / Firebase events.
 */
export const trackEvent = async (
  eventName: string,
  eventParams?: Record<string, any>
) => {
  try {
    const analytics = await getClientAnalytics();
    if (analytics) {
      firebaseLogEvent(analytics, eventName, eventParams);
    }
  } catch (error) {
    console.error(`[Firebase Event Error: ${eventName}]`, error);
  }
};

export interface ContactData {
  name: string;
  email: string;
  message: string;
  type?: string;
}

/**
 * Save contact form message submission to Cloud Firestore.
 */
export async function saveContactMessage(
  dataOrName: string | ContactData,
  email?: string,
  message?: string,
  type?: string
): Promise<{ success: boolean; id?: string; error?: any }> {
  try {
    let payload: { name: string; email: string; message: string; type?: string };
    if (typeof dataOrName === "object") {
      payload = dataOrName;
    } else {
      payload = {
        name: dataOrName,
        email: email || "",
        message: message || "",
        type: type || "General Inquiry",
      };
    }

    if (!db) {
      if (!app) {
        app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
      }
      db = getFirestore(app);
    }

    const docRef = await addDoc(collection(db, "contacts"), {
      name: payload.name,
      email: payload.email,
      message: payload.message,
      type: payload.type || "General Inquiry",
      createdAt: serverTimestamp(),
    });

    console.log("Message sent successfully! ID: ", docRef.id);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Error adding document to Firestore: ", error);
    return { success: false, error };
  }
}

export { app, db };

