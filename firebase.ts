import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase web yapılandırması gizli değildir; asıl koruma Firestore
// güvenlik kurallarıdır. İstersen Vercel'de NEXT_PUBLIC_FIREBASE_* değişkenleri
// tanımlayarak değerleri koddan ayırabilirsin; tanımlı değilse aşağıdaki
// varsayılanlar kullanılır.
const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ??
    "AIzaSyCVamZ2fIaDV9vSM7egwNq0iDX3qkoXP1Y",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ??
    "bitanemmmmm.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "bitanemmmmm",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "934042466819",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ??
    "1:934042466819:web:4477377eadf1787a15ac36",
};

const hasDefaultApp = getApps().some((item) => item.name === "[DEFAULT]");
const app = hasDefaultApp ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

