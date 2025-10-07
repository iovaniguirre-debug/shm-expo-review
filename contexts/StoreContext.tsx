import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore'; 

// === 1. Inline Dependencies for Single-File Run ===
// تعريف الأنواع لضمان تشغيل الكود في بيئة الملف الواحد
type Product = { id: string, name: string, price: number, description: string };
type CartItem = { product: Product, quantity: number };
type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
type Order = { id: string, items: CartItem[], total: number, customerName: string, customerPhone: string, customerAddress: string, status: OrderStatus, notes: string | null, createdAt: any };
type AdminUser = { username: string, isAuthenticated: boolean };

// محاكاة البيانات الأولية للمنتجات
const initialProducts: Product[] = [
    { id: 'p1', name: 'لابتوب ألعاب قوي', price: 1500000, description: 'لابتوب بمواصفات عالية للألعاب.' },
    { id: 'p2', name: 'سماعات بلوتوث', price: 50000, description: 'سماعات لاسلكية بجودة صوت ممتازة.' },
    { id: 'p3', name: 'هاتف ذكي حديث', price: 900000, description: 'هاتف ذكي بكاميرا متطورة.' },
];

// === 2. Firebase Setup (Replacement for external config) ===
// المتغيرات العامة (ضرورية لعمل Firebase)
const AppId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config === 'string' ? JSON.parse(__firebase_config) : {};
// مسار المجموعة المشتركة
const ORDERS_COLLECTION_PATH = `artifacts/${AppId}/public/data/orders`;

let dbInstance: any = null;
try {
    const app = initializeApp(firebaseConfig);
    dbInstance = getFirestore(app);
} catch (e) {
    // يجب تسجيل الخطأ في حال فشل التهيئة
    console.error("Firebase Initialization Failed:", e);
}


// === 3. Standard React Context Setup ===
interface StoreContextType {
    products: Product[];
    cart: CartItem[];
    orders: Order[];
    admin: AdminUser;
    isLoading: boolean;
    addToCart: (product: Product, quantity?: number) => void;
    removeFromCart: (productId: string) => void;
    updateCartQuantity: (productId: string, quantity: number) => void;
    clearCart: () => void;
    getCartTotal: () => number;
    getCartItemsCount: () => number;
    createOrder: (customerName: string, customerPhone: string, customerAddress: string, notes?: string) => Promise<Order>;
    updateOrderStatus: (orderId: string, status: OrderStatus) => void;
    addProduct: (product: Omit<Product, 'id'>) => void;
    updateProduct: (productId: string, updates: Partial<Product>) => void;
    deleteProduct: (productId: string) => void;
    adminLogin: (username: string, password: string) => boolean;
    adminLogout: () => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const useStore = () => {
    const context = useContext(StoreContext);
    if (context === undefined) {
        throw new Error('useStore must be used within a StoreProvider');
    }
    return context;
};

// === 4. StoreProvider Component ===
export const StoreProvider = ({ children }: { children: React.ReactNode }) => {
    // تم إزالة استخدام AsyncStorage واستخدام حالة React مباشرة لضمان تشغيل الملف
    const [products, setProducts] = useState<Product[]>(initialProducts);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [admin, setAdmin] = useState<AdminUser>({ username: '', isAuthenticated: false });
    const [isLoading, setIsLoading] = useState(true);

    // الدوال المساعدة لتحديث الحالة محلياً
    const saveProducts = (newProducts: Product[]) => setProducts(newProducts);
    const saveCart = (newCart: CartItem[]) => setCart(newCart);
    const saveAdmin = (newAdmin: AdminUser) => setAdmin(newAdmin);


    // الاستماع لطلبات Firestore
    useEffect(() => {
        if (!dbInstance) {
            console.warn("Firestore instance is not available. Check Firebase configuration.");
            setIsLoading(false);
            return;
        }

        // ⭐ إعداد مستمع Firestore للطلبات باستخدام المسار العام المشترك ⭐
        const q = query(collection(dbInstance, ORDERS_COLLECTION_PATH), orderBy("createdAt", "desc"));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedOrders: Order[] = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    createdAt: data.createdAt, 
                    items: data.items || [], 
                    total: data.total || 0,
                    customerName: data.customerName || '',
                    customerPhone: data.customerPhone || '',
                    customerAddress: data.customerAddress || '',
                    status: data.status || 'pending',
                    notes: data.notes || '',
                } as Order;
            });
            setOrders(fetchedOrders);
            setIsLoading(false);
        }, (error) => {
            console.error("Error listening to orders from Firestore:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, []); 

    // **********************************
    // دوال السلة والمنتجات (تم نقلها إلى الداخل لتصبح قابلة للتشغيل)
    // **********************************
    
    const addToCart = useCallback((product: Product, quantity: number = 1) => {
        const existingItem = cart.find(item => item.product.id === product.id);
        let newCart: CartItem[];

        if (existingItem) {
            newCart = cart.map(item =>
                item.product.id === product.id
                    ? { ...item, quantity: item.quantity + quantity }
                    : item
            );
        } else {
            newCart = [...cart, { product, quantity }];
        }
        saveCart(newCart);
    }, [cart]);

    const removeFromCart = useCallback((productId: string) => {
        const newCart = cart.filter(item => item.product.id !== productId);
        saveCart(newCart);
    }, [cart]);

    const updateCartQuantity = useCallback((productId: string, quantity: number) => {
        if (quantity <= 0) {
            removeFromCart(productId);
            return;
        }

        const newCart = cart.map(item =>
            item.product.id === productId ? { ...item, quantity } : item
        );
        saveCart(newCart);
    }, [cart, removeFromCart]);

    const clearCart = useCallback(() => {
        saveCart([]);
    }, []);

    const getCartTotal = useCallback(() => {
        return cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
    }, [cart]);

    const getCartItemsCount = useCallback(() => {
        return cart.reduce((count, item) => count + item.quantity, 0);
    }, [cart]);

    // **********************************
    // الدالة المصححة للحفظ في Firestore (الإصلاح الأصلي لمسار الطلبات)
    // **********************************
    const createOrder = useCallback(async (customerName: string, customerPhone: string, customerAddress: string, notes?: string) => {
        if (!dbInstance) throw new Error("Database not connected.");
        if (cart.length === 0) throw new Error("Cannot place empty order.");

        const orderData = {
            // تنظيف بيانات السلة قبل الإرسال
            items: cart.map(item => ({ 
                productId: item.product.id,
                name: item.product.name,
                price: item.product.price,
                quantity: item.quantity,
            })),
            total: getCartTotal(),
            customerName,
            customerPhone,
            customerAddress,
            status: 'pending',
            createdAt: serverTimestamp(),
            notes: notes || null,
        };

        try {
            // ⭐⭐⭐ استخدام المسار العام ORDERS_COLLECTION_PATH (الإصلاح المطلوب) ⭐⭐⭐
            const docRef = await addDoc(collection(dbInstance, ORDERS_COLLECTION_PATH), orderData);
            
            clearCart();
            
            const savedOrder: Order = {
                id: docRef.id,
                ...orderData,
                createdAt: new Date().toISOString() 
            } as Order;

            return savedOrder;
        } catch (error) {
            console.error("Error creating order in Firestore:", error);
            throw new Error("Failed to place order. Please try again.");
        }
    }, [cart, getCartTotal, clearCart]);

    // **********************************
    // باقي دوال الإدارة
    // **********************************
    const updateOrderStatus = useCallback((orderId: string, status: Order['status']) => {
        const newOrders = orders.map(order =>
            order.id === orderId ? { ...order, status } : order
        );
        setOrders(newOrders); 
    }, [orders]);

    const addProduct = useCallback((product: Omit<Product, 'id'>) => {
        const newProduct: Product = {
            ...product,
            id: Date.now().toString(),
        };
        saveProducts([...products, newProduct]);
    }, [products]);

    const updateProduct = useCallback((productId: string, updates: Partial<Product>) => {
        const newProducts = products.map(p =>
            p.id === productId ? { ...p, ...updates } : p
        );
        saveProducts(newProducts);
    }, [products]);

    const deleteProduct = useCallback((productId: string) => {
        const newProducts = products.filter(p => p.id !== productId);
        saveProducts(newProducts);
    }, [products]);

    const adminLogin = useCallback((username: string, password: string) => {
        if (username === 'admin' && password === 'admin123') {
            const newAdmin = { username, isAuthenticated: true };
            saveAdmin(newAdmin);
            return true;
        }
        return false;
    }, []);

    const adminLogout = useCallback(() => {
        saveAdmin({ username: '', isAuthenticated: false });
    }, []);

    const value = useMemo(() => ({
        products,
        cart,
        orders,
        admin,
        isLoading,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        getCartTotal,
        getCartItemsCount,
        createOrder,
        updateOrderStatus,
        addProduct,
        updateProduct,
        deleteProduct,
        adminLogin,
        adminLogout,
    }), [products, cart, orders, admin, isLoading, addToCart, removeFromCart, updateCartQuantity, clearCart, getCartTotal, getCartItemsCount, createOrder, updateOrderStatus, addProduct, updateProduct, deleteProduct, adminLogin, adminLogout]);


    return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};
