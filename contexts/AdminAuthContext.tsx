import createContextHook from '@nkzw/create-context-hook';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
  signInWithCustomToken // استيراد الدالة المطلوبة للمصادقة التلقائية
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
// استيراد auth و db و __initial_auth_token من ملف الإعداد المحدث
import { auth, db, __initial_auth_token } from '@/config/firebase'; 
import { UserProfile } from '@/types';

export const [AdminAuthProvider, useAdminAuth] = createContextHook(() => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  // **********************************************
  // FIX 1: معالجة المصادقة التلقائية عبر التوكن الأولي
  // **********************************************
  useEffect(() => {
    // التحقق مما إذا كان هناك توكن أولي للمصادقة التلقائية
    if (typeof __initial_auth_token === 'string' && __initial_auth_token.length > 0) {
      console.log("Attempting automatic sign-in with custom token...");
      
      const authenticateWithToken = async () => {
        try {
          // يتم تسجيل الدخول باستخدام التوكن المخصص (Custom Token)
          await signInWithCustomToken(auth, __initial_auth_token);
          // onAuthStateChanged سيتكفل بالبقية
          console.log("Automatic sign-in successful.");
        } catch (error) {
          console.error("Failed to sign in with custom token (Canvas environment required):", error);
          // في حال فشل المصادقة، نترك setLoading(false) ليتمكن المستخدم من تسجيل الدخول يدوياً
          setLoading(false);
        }
      };
      
      authenticateWithToken();
    } else {
      // إذا لم يكن هناك توكن، نضع علامة "انتهى التحميل" فوراً
      console.log("No initial auth token found. Waiting for manual sign-in.");
      setLoading(false);
    }
  }, []); // يعمل فقط عند تحميل المكون لأول مرة

  // **********************************************
  // FIX 2: مراقب حالة المصادقة (بقي كما هو، لكنه الآن يعتمد على FIX 1)
  // **********************************************
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // إذا كنا قد قمنا بالفعل بتسجيل الدخول التلقائي، فسيعمل هذا الكود
      setUser(firebaseUser);
      
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const data = userDoc.data() as UserProfile;
            setUserProfile(data);
            setIsAdmin(data.isAdmin === true);
            // التأكد من أن المستخدم لديه صلاحيات المسؤول حتى لو كان مسجلاً بالتوكن
            if (data.isAdmin !== true) {
                // إذا كان المستخدم ليس مسؤولاً، نقوم بتسجيل الخروج منه
                console.warn("User signed in but lacks admin privileges. Signing out.");
                await firebaseSignOut(auth);
                setUser(null); // تحديث الحالة يدوياً لتجنب التأخير
                setUserProfile(null);
                setIsAdmin(false);
            }
          } else {
            // إذا لم يتم العثور على ملف المستخدم، نقوم بتسجيل الخروج لضمان الأمان
            console.warn("User profile not found. Signing out.");
            await firebaseSignOut(auth);
            setUserProfile(null);
            setIsAdmin(false);
          }
        } catch (error) {
          console.error('Error fetching user profile or sign-out:', error);
          setUserProfile(null);
          setIsAdmin(false);
        }
      } else {
        setUserProfile(null);
        setIsAdmin(false);
      }
      
      // نضع setLoading(false) هنا فقط إذا لم يكن هناك توكن أولي، أو بعد اكتمال onAuthStateChanged
      // في حالة التوكن الأولي، setLoading(false) يتم تنفيذه بعد محاولة المصادقة.
      // نضعه هنا للتأكد من انتهاء onAuthStateChanged
      if (typeof __initial_auth_token !== 'string' || __initial_auth_token.length === 0) {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // ... (باقي الدوال signIn و signOut تبقى كما هي) ...

  const signIn = useCallback(async (email: string, password: string): Promise<void> => {
    try {
      setLoading(true);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      const userDocRef = doc(db, 'users', userCredential.user.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (!userDoc.exists()) {
        await firebaseSignOut(auth);
        throw new Error('User profile not found');
      }
      
      const data = userDoc.data() as UserProfile;
      
      if (!data.isAdmin) {
        await firebaseSignOut(auth);
        throw new Error('Access denied: Admin privileges required');
      }
      
      setUserProfile(data);
      setIsAdmin(true);
    } catch (error: any) {
      console.error('Sign in error:', error);
      throw error;
    } finally {
      // ملاحظة: setLoading(false) هنا قد يتعارض مع المنطق أعلاه، لكنه مطلوب لـ signIn اليدوي
      setLoading(false); 
    }
  }, []);

  const signOut = useCallback(async (): Promise<void> => {
    try {
      await firebaseSignOut(auth);
      setUser(null);
      setUserProfile(null);
      setIsAdmin(false);
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  }, []);

  return useMemo(() => ({
    user,
    userProfile,
    isAdmin,
    loading,
    signIn,
    signOut,
  }), [user, userProfile, isAdmin, loading, signIn, signOut]);
});
