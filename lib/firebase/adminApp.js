// lib/firebase/adminApp.js
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

const raw = process.env.FIREBASE_ADMIN_SDK_CONFIG;
if (!raw) throw new Error("FIREBASE_ADMIN_SDK_CONFIG no está definida.");

const svc = JSON.parse(raw);
if (svc.private_key && svc.private_key.includes("\\n")) {
  svc.private_key = svc.private_key.replace(/\\n/g, "\n");
}

const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;
if (!storageBucket) {
  throw new Error("FIREBASE_STORAGE_BUCKET no está definida.");
}

const adminApp =
  getApps()[0] ||
  initializeApp({
    credential: cert(svc),
    projectId: svc.project_id,
    storageBucket, // 👈 se toma del .env
  });

export const adminAuth = getAuth(adminApp);
export const adminDb = getFirestore(adminApp);
export const adminBucket = getStorage(adminApp).bucket();
export default adminApp;
