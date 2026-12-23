import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDocFromServer } from "firebase/firestore";
import {
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signOut,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  User,
} from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

// Safe browser storage helpers so Safari Private Mode or restricted storage never throw
function safeStorageGet(storage: "local" | "session", key: string): string | null {
  try {
    if (typeof window === "undefined") return null;
    const store = storage === "local" ? window.localStorage : window.sessionStorage;
    return store.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(storage: "local" | "session", key: string, value: string): void {
  try {
    if (typeof window === "undefined") return;
    const store = storage === "local" ? window.localStorage : window.sessionStorage;
    store.setItem(key, value);
  } catch {
    // Ignore storage quota or security restrictions
  }
}

function safeStorageRemove(storage: "local" | "session", key: string): void {
  try {
    if (typeof window === "undefined") return;
    const store = storage === "local" ? window.localStorage : window.sessionStorage;
    store.removeItem(key);
  } catch {
    // Ignore storage quota or security restrictions
  }
}

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Services (explicitly pass firestoreDatabaseId as required)
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);
export const auth = getAuth(app);
auth.useDeviceLanguage();

// Persist auth state with graceful fallback for Safari Private Mode / restricted browsers
async function configureAuthPersistence(): Promise<void> {
  const candidates = [
    browserLocalPersistence,
    browserSessionPersistence,
    inMemoryPersistence,
  ];
  for (const persistence of candidates) {
    try {
      await setPersistence(auth, persistence);
      return;
    } catch {
      // Try next persistence mode
    }
  }
}
void configureAuthPersistence();

export let isFallbackMode = false;
let volatileGuestId: string | null = null;

export function setFallbackMode(val: boolean) {
  isFallbackMode = val;
}

export function getStoredGuestId(): string {
  let guestId = safeStorageGet("local", "vitality_guest_uid") || volatileGuestId;
  if (!guestId) {
    guestId = "guest_" + Math.random().toString(36).substring(2, 15);
    volatileGuestId = guestId;
    safeStorageSet("local", "vitality_guest_uid", guestId);
  } else {
    volatileGuestId = guestId;
  }
  return guestId;
}

// Structured Firestore error handling helper (per Firebase integration guidelines)
export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Seamlessly manage session: Google auth when signed in, or persistent local guest session
export function ensureUserSession(
  onUserReady: (userId: string, user: User | null) => void
): () => void {
  return onAuthStateChanged(
    auth,
    (user) => {
      if (user) {
        isFallbackMode = false;
        onUserReady(user.uid, user);
      } else {
        isFallbackMode = true;
        const guestId = getStoredGuestId();
        onUserReady(guestId, null);
      }
    },
    (error) => {
      console.warn("Auth state listener error, using guest session:", error);
      isFallbackMode = true;
      onUserReady(getStoredGuestId(), null);
    }
  );
}

export let googleAccessToken: string | null = safeStorageGet(
  "session",
  "vitality_google_token"
);

export function getFriendlyAuthError(err: any): {
  code: string;
  message: string;
  actionHint?: string;
} {
  const code = err?.code || "";
  const hostname =
    typeof window !== "undefined" ? window.location.hostname : "this domain";

  switch (code) {
    case "auth/popup-blocked":
      return {
        code,
        message: "The Google Sign-In popup was blocked by your browser.",
        actionHint:
          "Allow pop-ups for this site in Safari/Chrome settings (on iPhone: Settings → Safari → turn off Block Pop-ups), then tap Sign in with Google again.",
      };
    case "auth/popup-closed-by-user":
      return {
        code,
        message: "Sign-in was cancelled before finishing.",
        actionHint: "Tap 'Sign in with Google' again and finish selecting your Google account.",
      };
    case "auth/cancelled-popup-request":
      return {
        code,
        message: "Another sign-in window is already open or was replaced.",
        actionHint: "Close any extra sign-in popups and tap 'Sign in with Google' once.",
      };
    case "auth/unauthorized-domain":
      return {
        code,
        message: `Domain "${hostname}" is not yet authorized in Firebase Authentication.`,
        actionHint: `Add "${hostname}" under Firebase Console → Authentication → Settings → Authorized domains.`,
      };
    case "auth/operation-not-allowed":
      return {
        code,
        message: "Google Sign-In is not enabled for this Firebase project.",
        actionHint:
          "Enable the Google provider under Firebase Console → Authentication → Sign-in method.",
      };
    case "auth/network-request-failed":
      return {
        code,
        message: "Network error while contacting Google Sign-In.",
        actionHint: "Check your internet connection and try again.",
      };
    case "auth/account-exists-with-different-credential":
      return {
        code,
        message: "This email is already linked to a different sign-in method.",
        actionHint: "Use the original sign-in method associated with that email.",
      };
    case "auth/web-storage-unsupported":
      return {
        code,
        message: "Browser cookies or storage are blocked for Google Sign-In.",
        actionHint:
          "Disable Private Browsing, allow cookies and cross-site tracking temporarily (on iPhone: Settings → Safari → turn off Prevent Cross-Site Tracking), and try again.",
      };
    case "auth/internal-error":
      return {
        code,
        message: "Google Sign-In was interrupted by browser security or cross-site cookie rules.",
        actionHint:
          "Allow pop-ups and cookies for this site, turn off Private Browsing if active, and try again.",
      };
    case "auth/invalid-api-key":
    case "auth/app-not-authorized":
      return {
        code,
        message: "This app's Firebase authentication configuration was rejected.",
        actionHint: "Verify the Firebase API key and authorized web origins.",
      };
    default:
      return {
        code: code || "auth/unknown",
        message:
          err?.message?.replace(/^Firebase:\s*/, "") ||
          "Google Sign-In could not be completed.",
        actionHint:
          "Allow pop-ups and cookies for this site in your browser settings and try again.",
      };
  }
}

export async function signInWithGoogle(
  includeFitnessScopes = false
): Promise<{ user: User; accessToken: string | null }> {
  const createProvider = (withScopes: boolean) => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    if (withScopes) {
      provider.addScope("https://www.googleapis.com/auth/fitness.activity.read");
      provider.addScope("https://www.googleapis.com/auth/fitness.body.read");
    }
    return provider;
  };

  let result;
  try {
    // Keep signInWithPopup synchronous inside the click gesture so iOS Safari/Chrome allows the popup
    result = await signInWithPopup(
      auth,
      createProvider(includeFitnessScopes),
      browserPopupRedirectResolver
    );
  } catch (err: any) {
    // If optional Google Fit scopes caused a failure, retry standard Google Sign-In
    const isUserCancel =
      err?.code === "auth/popup-closed-by-user" ||
      err?.code === "auth/cancelled-popup-request" ||
      err?.code === "auth/popup-blocked";
    if (includeFitnessScopes && !isUserCancel) {
      console.warn(
        "Google Fit scope sign-in failed, retrying with standard Google Sign-In:",
        err?.code || err?.message
      );
      result = await signInWithPopup(
        auth,
        createProvider(false),
        browserPopupRedirectResolver
      );
    } else {
      throw err;
    }
  }

  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken || null;
  if (token) {
    googleAccessToken = token;
    safeStorageSet("session", "vitality_google_token", token);
  }
  isFallbackMode = false;
  return { user: result.user, accessToken: token };
}

export async function logOut(): Promise<void> {
  await signOut(auth);
  googleAccessToken = null;
  safeStorageRemove("session", "vitality_google_token");
  isFallbackMode = true;
}

// Validate connection to Firestore
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error: any) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration (client is offline).");
    }
  }
}
testConnection();
