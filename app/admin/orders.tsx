import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, serverTimestamp, query, where, orderBy, limit } from 'firebase/firestore';
import { getAuth, signInAnonymously, signInWithCustomToken } from 'firebase/auth';

// ----------------------------------------------------------------
// 1. إعدادات Firebase والتحقق من البيئة (معالجة قوية للخطأ)
// ----------------------------------------------------------------
const AppId = (typeof __app_id !== 'undefined' ? __app_id : 'default-app-id').trim();
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : undefined;

let firebaseConfig = {};
let dbInstance = null;
let auth = null;
let initError = null;

try {
    const configString = typeof __firebase_config === 'string' ? __firebase_config.trim() : '';
    if (configString !== '') {
        firebaseConfig = JSON.parse(configString);
        const app = initializeApp(firebaseConfig);
        dbInstance = getFirestore(app);
        auth = getAuth(app);
    } else {
        initError = "خطأ: لم يتم توفير إعدادات Firebase (__firebase_config).";
    }
} catch (e) {
    initError = `خطأ في تهيئة Firebase: ${e.message}`;
}

// مسارات البيانات المشتركة
const PRODUCTS_COLLECTION_PATH = `artifacts/${AppId}/public/data/products`; 
const ORDERS_COLLECTION_PATH = `artifacts/${AppId}/public/data/orders`;

// ----------------------------------------------------------------
// 2. الثوابت والأدوات المساعدة
// ----------------------------------------------------------------
const ORDER_STATUSES = {
    'قيد المراجعة': 'bg-yellow-100 text-yellow-800 border-yellow-400',
    'قيد التجهيز': 'bg-blue-100 text-blue-800 border-blue-400',
    'تم الشحن': 'bg-indigo-100 text-indigo-800 border-indigo-400',
    'تم التوصيل': 'bg-green-100 text-green-800 border-green-400',
    'ملغى': 'bg-red-100 text-red-800 border-red-400',
};

const formatPrice = (price) => {
    return `${price ? price.toLocaleString('ar-IQ', { style: 'currency', currency: 'IQD', minimumFractionDigits: 0 }) : '0 IQD'}`;
};

const getStatusBadge = (status) => (
    <span className={`inline-flex items-center px-3 py-0.5 rounded-full text-sm font-medium border ${ORDER_STATUSES[status] || ORDER_STATUSES['قيد المراجعة']}`}>
        {status}
    </span>
);

// الأيقونات المشتركة (Lucide icons using SVG)
const Plus = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>;
const Trash = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const Edit = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>;
const ShoppingBag = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>;
const Box = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8l-7-4-7 4"/><path d="M21 16l-7 4-7-4"/><path d="M2 12h20"/><path d="M12 2v20"/></svg>;


// ----------------------------------------------------------------
// 3. مكون شاشة إدارة المنتجات (ProductManagerScreen)
// ----------------------------------------------------------------

const ProductManagerScreen = ({ globalAuthError }) => {
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(globalAuthError); 
    const [isAuthReady, setIsAuthReady] = useState(false);
    
    // حالة النموذج
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [description, setDescription] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);

    // === Authentication Setup ===
    useEffect(() => {
        if (!auth || globalAuthError) return;
        
        const setupAuth = async () => {
            try {
                // محاولة تسجيل الدخول باستخدام التوكن المخصص أو مجهول
                if (!auth.currentUser) {
                    await (initialAuthToken ? signInWithCustomToken(auth, initialAuthToken) : signInAnonymously(auth));
                }
                setIsAuthReady(true);
            } catch (e) {
                setError(`خطأ في المصادقة: ${e.message}`);
            }
        };
        setupAuth();
    }, [globalAuthError]);

    // === Real-time Products Listener ===
    useEffect(() => {
        let unsubscribe = () => {};

        if (isAuthReady && dbInstance) {
            const productsCollectionRef = collection(dbInstance, PRODUCTS_COLLECTION_PATH);
            unsubscribe = onSnapshot(query(productsCollectionRef), (querySnapshot) => {
                const fetchedProducts = querySnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    price: Number(doc.data().price) || 0,
                }));
                setProducts(fetchedProducts);
                setIsLoading(false);
            }, (e) => {
                console.error("Firestore Error (Products):", e.message);
                setError(`فشل جلب المنتجات: ${e.message}.`);
                setIsLoading(false);
            });
        } else if (!dbInstance) {
             setIsLoading(false);
        }
        return () => unsubscribe();
    }, [isAuthReady, globalAuthError]);

    const startEditing = (product) => {
        setEditingProduct(product);
        setName(product.name);
        setPrice(product.price.toString());
        setDescription(product.description || '');
        setImageUrl(product.imageUrl || '');
    };

    const resetForm = () => {
        setEditingProduct(null);
        setName('');
        setPrice('');
        setDescription('');
        setImageUrl('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting || !dbInstance || error) return;
        if (!name || !price) { setError('الرجاء إدخال اسم المنتج والسعر.'); return; }

        setIsSubmitting(true);
        setError(null);
        const productData = {
            name: name.trim(),
            price: parseFloat(price),
            description: description.trim(),
            imageUrl: imageUrl.trim() || `https://placehold.co/100x100/4F46E5/FFFFFF?text=${name.slice(0, 3)}`,
            updatedAt: serverTimestamp(),
        };

        try {
            if (editingProduct) {
                await updateDoc(doc(dbInstance, PRODUCTS_COLLECTION_PATH, editingProduct.id), productData);
            } else {
                await addDoc(collection(dbInstance, PRODUCTS_COLLECTION_PATH), { ...productData, createdAt: serverTimestamp() });
            }
            resetForm();
        } catch (e) {
            console.error("Error saving product:", e);
            setError(`فشل الحفظ/التعديل: ${e.message}. (تحقق من قواعد الأمان)`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (productId) => {
        // استخدام نمط تنبيه مخصص بدلاً من window.confirm
        const isConfirmed = window.prompt('للتأكيد، اكتب "حذف":') === 'حذف';
        if (isSubmitting || !dbInstance || !isConfirmed) return;
        
        setIsSubmitting(true);
        setError(null);
        try {
            await deleteDoc(doc(dbInstance, PRODUCTS_COLLECTION_PATH, productId));
        } catch (e) {
            console.error("Error deleting product:", e);
            setError(`فشل الحذف: ${e.message}. (تحقق من قواعد الأمان)`);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    // ... (مكون ProductRow)
    const ProductRow = ({ product }) => (
        <tr className="border-b hover:bg-indigo-50 transition duration-150">
            <td className="p-4 flex items-center gap-3">
                <img 
                    src={product.imageUrl} 
                    alt={product.name} 
                    className="w-12 h-12 object-cover rounded-md border border-gray-200" 
                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "https://placehold.co/48x48/F3F4F6/6B7280?text=صورة"; }}
                />
                <span className="font-semibold text-gray-800 text-sm">{product.name}</span>
            </td>
            <td className="p-4 text-center text-sm text-gray-600 max-w-xs truncate">
                {product.description || 'لا يوجد وصف'}
            </td>
            <td className="p-4 text-center text-lg font-bold text-green-600">
                {formatPrice(product.price)}
            </td>
            <td className="p-4 text-center space-x-2 flex justify-center items-center h-full">
                <button
                    onClick={() => startEditing(product)}
                    className="p-2 bg-blue-500 text-white rounded-lg shadow-md hover:bg-blue-600 transition"
                    title="تعديل المنتج"
                    type="button"
                >
                    <Edit size={16} />
                </button>
                <button
                    onClick={() => handleDelete(product.id)}
                    className="p-2 bg-red-500 text-white rounded-lg shadow-md hover:bg-red-600 transition"
                    title="حذف المنتج"
                    type="button"
                >
                    <Trash size={16} />
                </button>
            </td>
        </tr>
    );

    if (!dbInstance && !globalAuthError) { // انتظار التحقق الأولي إذا لم يكن هناك خطأ إعداد واضح
        return <div className="text-center py-10">...جاري التحقق من إعدادات النظام</div>;
    }

    return (
        <div className="bg-gray-50 p-4 sm:p-8 min-h-screen" dir="rtl">
            <h2 className="text-3xl font-extrabold text-indigo-700 border-b pb-4 mb-6">إدارة المنتجات</h2>
            
            {(error || globalAuthError) && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm font-medium">{error || globalAuthError}</div>
            )}
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* نموذج الإضافة / التعديل */}
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-xl sticky lg:top-40 flex flex-col gap-4 border border-gray-100">
                        <h3 className="text-xl font-bold text-gray-800 border-b pb-3 mb-2">{editingProduct ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
                        
                        {/* Fields */}
                        <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className="w-full px-4 py-2 border rounded-lg text-right" placeholder="اسم المنتج"/>
                        <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} required min="0" step="any" className="w-full px-4 py-2 border rounded-lg text-right" placeholder="السعر (IQD)"/>
                        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows="2" className="w-full px-4 py-2 border rounded-lg text-right" placeholder="وصف مختصر"/>
                        <input type="text" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="w-full px-4 py-2 border rounded-lg text-right" placeholder="رابط الصورة (اختياري)"/>
                        
                        <button
                            type="submit"
                            className={`flex justify-center items-center gap-2 py-3 mt-4 rounded-xl font-bold text-white transition ${isSubmitting ? 'bg-indigo-400' : 'bg-indigo-600 hover:bg-indigo-700 shadow-lg'}`}
                            disabled={isSubmitting || !dbInstance || error}
                        >
                            {isSubmitting ? 'جاري الحفظ...' : editingProduct ? 'حفظ التعديلات' : 'إضافة المنتج'}
                        </button>
                        
                        {editingProduct && (
                             <button type="button" onClick={resetForm} className="w-full py-2 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300">إلغاء التعديل</button>
                        )}
                    </form>
                </div>
                
                {/* جدول المنتجات */}
                <div className="lg:col-span-2">
                    <div className="bg-white p-6 rounded-xl shadow-xl border border-gray-100">
                        <h3 className="text-xl font-bold text-gray-800 border-b pb-3 mb-4">قائمة المنتجات ({products.length})</h3>
                        
                        {isLoading ? (
                            <div className="text-center py-10">...جاري تحميل المنتجات</div>
                        ) : products.length === 0 ? (
                            <div className="text-center py-10">لا توجد منتجات معروضة حالياً.</div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 text-right">
                                    <thead><tr><th className="p-4">المنتج</th><th className="p-4">الوصف</th><th className="p-4 text-center">السعر</th><th className="p-4 text-center">إجراءات</th></tr></thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {products.map(product => <ProductRow key={product.id} product={product} />)}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// ----------------------------------------------------------------
// 4. مكون شاشة إدارة الطلبات (OrdersManagerScreen)
// ----------------------------------------------------------------

const OrdersManagerScreen = ({ globalAuthError }) => {
    const [orders, setOrders] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(globalAuthError);
    const [isAuthReady, setIsAuthReady] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null); 
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

    // === Authentication Setup ===
    useEffect(() => {
        if (!auth || globalAuthError) return;
        const setupAuth = async () => {
             try {
                if (!auth.currentUser) {
                    await (initialAuthToken ? signInWithCustomToken(auth, initialAuthToken) : signInAnonymously(auth));
                }
                setIsAuthReady(true);
            } catch (e) {
                setError(`خطأ في المصادقة: ${e.message}`);
            }
        };
        setupAuth();
    }, [globalAuthError]);

    // === Real-time Orders Listener ===
    useEffect(() => {
        let unsubscribe = () => {};

        if (isAuthReady && dbInstance) {
            const ordersCollectionRef = collection(dbInstance, ORDERS_COLLECTION_PATH);
            // فرز محلياً بعد الجلب لتجنب مشاكل الفهرسة المعقدة
            unsubscribe = onSnapshot(query(ordersCollectionRef), (querySnapshot) => {
                const fetchedOrders = querySnapshot.docs.map(doc => {
                     const data = doc.data();
                     return {
                        id: doc.id,
                        ...data,
                        // تحويل الختم الزمني لسهولة الفرز والعرض
                        timestampDate: data.timestamp ? data.timestamp.toDate() : new Date(0),
                        timestamp: data.timestamp ? data.timestamp.toDate().toLocaleString('ar-IQ') : 'N/A',
                    };
                });

                // فرز محلياً حسب التاريخ الأحدث أولاً
                fetchedOrders.sort((a, b) => b.timestampDate - a.timestampDate);
                
                setOrders(fetchedOrders);
                setIsLoading(false);
            }, (e) => {
                console.error("Firestore Error (Orders):", e.message);
                setError(`فشل جلب الطلبات: ${e.message}.`);
                setIsLoading(false);
            });
        } else if (!dbInstance) {
             setIsLoading(false);
        }
        return () => unsubscribe();
    }, [isAuthReady, globalAuthError]);

    // === دالة تحديث حالة الطلب (تُستخدم داخل المودال) ===
    const handleStatusUpdate = async (orderId, newStatus, currentOrder) => {
        if (!dbInstance || isUpdatingStatus) return;
        
        setIsUpdatingStatus(true);
        setError(null);
        try {
            const orderDocRef = doc(dbInstance, ORDERS_COLLECTION_PATH, orderId);
            await updateDoc(orderDocRef, {
                status: newStatus,
                statusUpdatedAt: serverTimestamp()
            });
            // تحديث حالة الطلب في المودال فوراً
            setSelectedOrder({ ...currentOrder, status: newStatus }); 

        } catch (e) {
            console.error("Error updating status:", e);
            setError(`فشل تحديث الحالة: ${e.message}`);
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    // ... (مكون OrderDetailModal)
    const OrderDetailModal = ({ order, onClose }) => {
        const [currentStatus, setCurrentStatus] = useState(order.status);
        
        const handleSave = async () => {
             // استخدام دالة التحديث المركزية
             await handleStatusUpdate(order.id, currentStatus, order);
             onClose();
        };
        
        const closeModal = () => {
            if (isUpdatingStatus) return;
            onClose();
        }

        return (
            <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center p-4" onClick={closeModal} dir="rtl">
                <div className="bg-white w-full max-w-lg rounded-xl shadow-2xl p-6 relative" onClick={(e) => e.stopPropagation()}>
                    <h3 className="text-2xl font-bold text-indigo-700 border-b pb-3 mb-4">تفاصيل الطلب #{order.id.slice(0, 8)}...</h3>
                    
                    <button onClick={closeModal} className="absolute top-4 left-4 text-gray-500 hover:text-gray-700 transition">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                    
                    <div className="space-y-3 mb-6 text-gray-700">
                        <div className="flex justify-between">
                            <span className="font-semibold">العميل:</span>
                            <span className="font-medium">{order.customerName}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="font-semibold">الهاتف:</span>
                            <span className="font-medium">{order.customerPhone}</span>
                        </div>
                         <div className="flex justify-between">
                            <span className="font-semibold">العنوان:</span>
                            <span className="text-left max-w-[60%] font-medium">{order.customerAddress}</span>
                        </div>
                        <div className="flex justify-between font-bold text-green-700 border-t pt-2 mt-2">
                            <span className="font-semibold">الإجمالي:</span>
                            <span>{formatPrice(order.totalPrice)}</span>
                        </div>
                    </div>
                    
                    <h4 className="font-semibold text-gray-700 mb-2 border-t pt-3">المنتجات المطلوبة:</h4>
                    <ul className="list-disc pr-5 text-sm space-y-1 max-h-40 overflow-y-auto border p-3 rounded-lg bg-gray-50">
                        {order.items.map((item, index) => (
                            <li key={index} className="flex justify-between text-gray-800">
                                <span>{item.name} (x{item.quantity})</span>
                                <span>{formatPrice(item.price * item.quantity)}</span>
                            </li>
                        ))}
                    </ul>

                    <div className="mt-6 border-t pt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">تغيير حالة الطلب:</label>
                        <select
                            value={currentStatus}
                            onChange={(e) => setCurrentStatus(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 transition"
                            disabled={isUpdatingStatus}
                        >
                            {Object.keys(ORDER_STATUSES).map(status => (
                                <option key={status} value={status}>{status}</option>
                            ))}
                        </select>
                        <div className="mt-2 text-center">{getStatusBadge(currentStatus)}</div>
                    </div>
                    
                    <div className="mt-6 flex justify-end gap-3">
                        <button 
                            onClick={handleSave} 
                            disabled={isUpdatingStatus || currentStatus === order.status}
                            className={`px-4 py-2 rounded-lg font-bold text-white transition ${isUpdatingStatus ? 'bg-gray-400' : 'bg-indigo-600 hover:bg-indigo-700'} ${currentStatus === order.status ? 'bg-gray-400 cursor-not-allowed' : ''}`}
                        >
                            {isUpdatingStatus ? 'جاري التحديث...' : 'حفظ حالة جديدة'}
                        </button>
                        <button 
                            onClick={closeModal} 
                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300 transition"
                            disabled={isUpdatingStatus}
                        >
                            إغلاق
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    // ... (مكون OrderRow)
    const OrderRow = ({ order }) => (
        <tr className="border-b hover:bg-yellow-50 transition duration-150 cursor-pointer" onClick={() => setSelectedOrder(order)}>
            <td className="p-4 font-bold text-sm text-gray-800">{order.customerName}</td>
            <td className="p-4 text-sm text-gray-600">{order.timestamp}</td>
            <td className="p-4 text-center">{order.items ? order.items.length : 0} أصناف</td>
            <td className="p-4 text-center font-extrabold text-lg text-red-600">{formatPrice(order.totalPrice)}</td>
            <td className="p-4 text-center">{getStatusBadge(order.status)}</td>
        </tr>
    );


    if (!dbInstance && !globalAuthError) {
        return <div className="text-center py-10">...جاري التحقق من إعدادات النظام</div>;
    }

    return (
        <div className="bg-white p-4 sm:p-8 min-h-screen" dir="rtl">
            <h2 className="text-3xl font-extrabold text-yellow-700 border-b pb-4 mb-6">الطلبات الواردة</h2>

            {(error || globalAuthError) && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm font-medium">{error || globalAuthError}</div>
            )}
            
            {isLoading ? (
                <div className="text-center py-10">...جاري تحميل الطلبات</div>
            ) : orders.length === 0 ? (
                <div className="text-center py-10 bg-gray-50 rounded-xl p-6">لا توجد طلبات جديدة حالياً.</div>
            ) : (
                <div className="overflow-x-auto shadow-md rounded-xl">
                    <table className="min-w-full divide-y divide-gray-200 text-right">
                        <thead className="bg-yellow-50">
                            <tr>
                                <th className="px-4 py-3 text-sm font-medium text-gray-700">اسم العميل</th>
                                <th className="px-4 py-3 text-sm font-medium text-gray-700">تاريخ الطلب</th>
                                <th className="px-4 py-3 text-sm font-medium text-gray-700 text-center">عدد الأصناف</th>
                                <th className="px-4 py-3 text-sm font-medium text-gray-700 text-center">الإجمالي</th>
                                <th className="px-4 py-3 text-sm font-medium text-gray-700 text-center">الحالة</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {orders.map(order => <OrderRow key={order.id} order={order} />)}
                        </tbody>
                    </table>
                </div>
            )}

            {selectedOrder && (
                <OrderDetailModal 
                    order={selectedOrder} 
                    onClose={() => setSelectedOrder(null)} 
                />
            )}
        </div>
    );
};


// ----------------------------------------------------------------
// 5. المكون الرئيسي (AdminPanel) الذي يربط الشاشتين
// ----------------------------------------------------------------
const AdminPanel = () => {
    // 0: المنتجات, 1: الطلبات
    const [activeView, setActiveView] = useState(0); 
    
    const tabs = [
        { id: 0, name: 'إدارة المنتجات', component: ProductManagerScreen, icon: Box, color: 'text-indigo-600' },
        { id: 1, name: 'الطلبات الواردة', component: OrdersManagerScreen, icon: ShoppingBag, color: 'text-yellow-600' },
    ];
    
    const RenderComponent = tabs.find(tab => tab.id === activeView)?.component;

    return (
        <div className="min-h-screen bg-gray-100 font-sans" dir="rtl">
            <header className="bg-white shadow-md sticky top-0 z-20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-gray-800">لوحة تحكم المتجر</h1>
                    <span className="text-sm text-gray-500">
                         {initError ? '❌ الاتصال بالقاعدة: فشل' : '✅ الاتصال بالقاعدة: سليم'}
                    </span>
                </div>
                
                {/* Tabs Navigation */}
                <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-gray-200">
                    <div className="flex space-x-4 space-x-reverse">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveView(tab.id)}
                                className={`
                                    flex items-center px-4 py-3 text-base font-semibold border-b-2 transition duration-200
                                    ${activeView === tab.id
                                        ? `border-b-4 ${tab.color} border-current`
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }
                                `}
                            >
                                <tab.icon className="w-5 h-5 ml-2" />
                                {tab.name}
                            </button>
                        ))}
                    </div>
                </nav>
            </header>
            
            <main>
                {RenderComponent && <RenderComponent globalAuthError={initError} />}
            </main>
        </div>
    );
}

export default AdminPanel;
