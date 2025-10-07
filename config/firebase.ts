// ملف إعداد Firebase - تم تحديثه ليدعم البيئة الخاصة (Canvas) والمصادقة التلقائية
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
// التغيير الحاسم: استخدام indexedDBLocalPersistence بدلاً من getReactNativePersistence
import { initializeAuth, indexedDBLocalPersistence, Auth, getAuth } from 'firebase/auth'; 
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
// تم إزالة استيراد AsyncStorage لأنه لم يعد مطلوبًا مع indexedDBLocalPersistence

// الإعلان عن المتغيرات العالمية المتاحة في بيئة التشغيل (Canvas)
declare const __firebase_config: string | undefined;
declare const __initial_auth_token: string | undefined;

// معلومات الإعدادات الخاصة بمشروعك (هذه تُستخدم كخيار احتياطي أو أساسي)
const localFirebaseConfig = {
  apiKey: "AIzaSyCmVwDnTDOkvvCuaxLtQg_rRd4_JzPtwko",
  authDomain: "sahmstore-581ce.firebaseapp.com",
  projectId: "sahmstore-581ce",
  storageBucket: "sahmstore-581ce.appspot.com",
  messagingSenderId: "916191549043",
  appId: "1:916191549043:web:df51ca80c30326f3733c06",
  measurementId: "G-PWLK1CNPE1"
};

// استخدام إعدادات البيئة إذا كانت متاحة، وإلا نستخدم الإعدادات المحلية
let finalConfig = localFirebaseConfig;
if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    try {
        finalConfig = JSON.parse(__firebase_config);
        console.log("Using Canvas provided Firebase config.");
    } catch (e) {
        console.error("Error parsing __firebase_config. Falling back to local config.", e);
    }
} else {
    console.log("Using local hardcoded Firebase config.");
}


// 1. تهيئة التطبيق (App)
const app: FirebaseApp = getApps().length === 0 ? initializeApp(finalConfig) : getApp();

// 2. تهيئة المصادقة (Auth)
let auth: Auth;
try {
  // التغيير الحاسم: استخدام indexedDBLocalPersistence
  // هذا يحل مشكلة عدم توفر getReactNativePersistence في بيئة المتصفح/Canvas
  auth = initializeAuth(app, {
    persistence: indexedDBLocalPersistence, 
  });
} catch (e: any) {
  // يعالج مشكلة "auth/already-initialized"
  if (e.name === 'FirebaseError' && e.code === 'auth/already-initialized') {
    auth = getAuth(app); 
  } else {
    console.error('Firebase Auth initialization error:', e);
    throw e;
  }
}

// 3. تهيئة Firestore و Storage
const db: Firestore = getFirestore(app);
const storage: FirebaseStorage = getStorage(app);

// 4. تصدير جميع الخدمات والمتغيرات
export { app, auth, db, storage, finalConfig as firebaseConfig, __initial_auth_token };
