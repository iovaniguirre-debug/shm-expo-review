import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// تم ملء هذه الإعدادات بمفاتيح Firebase الخاصة بك
const firebaseConfig = {
    // API Key الذي تم استخراجه من لوحة تحكم مشروعك
    apiKey: "AIzaSyCXB57g8uXk7mP1v4-Your-Firebase-API-Key",
    
    // Auth Domain بناءً على معرف مشروعك
    authDomain: "shop-online-f1552.firebaseapp.com",
    
    // معرف المشروع (ProjectId)
    projectId: "shop-online-f1552",
    
    // Storage Bucket
    storageBucket: "shop-online-f1552.appspot.com",

    // Messaging Sender ID
    messagingSenderId: "148003180415",
    
    // App ID
    appId: "1:148003180415:web:531e21b02316e6d5e97669"
};

// تهيئة Firebase
const app = initializeApp(firebaseConfig);

// تهيئة Firestore
export const db = getFirestore(app);
