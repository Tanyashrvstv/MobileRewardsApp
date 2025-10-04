// src/firebase/firebaseConfig.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDP9j2BzvDpoYxw6VkLmkCKIgWb9Mr88YM",
    authDomain: "rewards-app-858e4.firebaseapp.com",
    projectId: "rewards-app-858e4",
    storageBucket: "rewards-app-858e4.firebasestorage.app",
    messagingSenderId: "117653052133",
    appId: "1:117653052133:web:45d0f6c3458a253106920c"
};

// safe init to avoid duplicate init during hot reloads
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);
export const auth = getAuth(app);
