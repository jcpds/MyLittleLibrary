import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "./firebase.js";

function friendlyAuthError(error) {
  const code = error?.code || "";

  if (code === "auth/operation-not-allowed") {
    return new Error("Google sign-in is not enabled in Firebase Authentication > Sign-in method.");
  }

  if (code === "auth/unauthorized-domain") {
    return new Error("This domain is not authorized for Google sign-in. Add localhost and your deployed domain in Firebase Authentication > Settings > Authorized domains.");
  }

  if (code === "auth/popup-blocked") {
    return new Error("The Google sign-in popup was blocked by the browser. Allow popups for this site and try again.");
  }

  if (code === "auth/popup-closed-by-user") {
    return new Error("The Google sign-in popup was closed before login finished.");
  }

  return error;
}

async function saveUserProfile(user, extraData = {}) {
  const userRef = doc(db, "users", user.uid);

  await setDoc(
    userRef,
    {
      uid: user.uid,
      name: extraData.name || user.displayName || "",
      email: user.email || "",
      photoURL: user.photoURL || "",
      providerId: user.providerData?.[0]?.providerId || "password",
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function registerUser(name, email, password) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);

  if (name) {
    await updateProfile(credential.user, { displayName: name });
  }

  await saveUserProfile(credential.user, { name });
  return credential.user;
}

export async function loginUser(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await saveUserProfile(credential.user);
  return credential.user;
}

export async function loginWithGoogle() {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    await saveUserProfile(credential.user);
    return credential.user;
  } catch (error) {
    throw friendlyAuthError(error);
  }
}

export async function logoutUser() {
  await signOut(auth);
}

export function watchAuth(callback) {
  return onAuthStateChanged(auth, callback);
}
