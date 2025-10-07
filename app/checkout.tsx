import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator, // إضافة مؤشر التحميل
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { CheckCircle } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/colors';
import { useStore } from '@/contexts/StoreContext';

export default function CheckoutScreen() {
  const router = useRouter();
  const { cart, getCartTotal, createOrder } = useStore();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false); // حالة لتتبع الإرسال

  // تعديل الدالة لتكون async وتستخدم await
  const handleSubmitOrder = async () => {
    if (isSubmitting) return;

    // التحقق من الحقول الإلزامية
    if (!customerName.trim()) {
      Alert.alert('خطأ', 'الرجاء إدخال الاسم');
      return;
    }
    if (!customerPhone.trim()) {
      Alert.alert('خطأ', 'الرجاء إدخال رقم الهاتف');
      return;
    }
    if (!customerAddress.trim()) {
      Alert.alert('خطأ', 'الرجاء إدخال العنوان');
      return;
    }

    setIsSubmitting(true);
    try {
      // استخدام await للانتظار حتى يتم حفظ الطلب في Firestore
      await createOrder(customerName, customerPhone, customerAddress, notes);

      // رسالة النجاح والتوجه إلى صفحة الطلبات
      Alert.alert(
        'تم إرسال الطلب بنجاح',
        'شكراً لك! تم استلام طلبك، وسيتم التواصل معك قريباً لتأكيده.',
        [
          {
            text: 'عرض طلباتي',
            onPress: () => router.replace('/(tabs)/orders'),
          },
        ]
      );
    } catch (error) {
      console.error("Checkout Error:", error);
      Alert.alert(
        'فشل إتمام الطلب',
        'حدث خطأ أثناء إرسال طلبك. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalWithDelivery = getCartTotal() + 5000; // إضافة 5000 دينار للتوصيل

  return (
    <>
      <Stack.Screen options={{ title: 'إتمام الطلب' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>معلومات التوصيل</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>الاسم الكامل *</Text>
            <TextInput
              style={styles.input}
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="أدخل اسمك الكامل"
              placeholderTextColor={Colors.textSecondary}
              editable={!isSubmitting} // تعطيل الإدخال أثناء الإرسال
            />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>رقم الهاتف *</Text>
            <TextInput
              style={styles.input}
              value={customerPhone}
              onChangeText={setCustomerPhone}
              placeholder="05xxxxxxxx"
              placeholderTextColor={Colors.textSecondary}
              keyboardType="phone-pad"
              editable={!isSubmitting} // تعطيل الإدخال أثناء الإرسال
            />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>العنوان *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={customerAddress}
              onChangeText={setCustomerAddress}
              placeholder="المدينة، الحي، الشارع، رقم المنزل"
              placeholderTextColor={Colors.textSecondary}
              multiline
              numberOfLines={3}
              editable={!isSubmitting} // تعطيل الإدخال أثناء الإرسال
            />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>ملاحظات (اختياري)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={notes}
              onChangeText={setNotes}
              placeholder="أي ملاحظات إضافية"
              placeholderTextColor={Colors.textSecondary}
              multiline
              numberOfLines={2}
              editable={!isSubmitting} // تعطيل الإدخال أثناء الإرسال
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>طريقة الدفع</Text>
          <View style={styles.paymentMethod}>
            <CheckCircle size={24} color={Colors.success} />
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentTitle}>الدفع عند الاستلام</Text>
              <Text style={styles.paymentSubtitle}>
                ادفع نقداً عند استلام الطلب
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ملخص الطلب</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>عدد المنتجات:</Text>
            <Text style={styles.summaryValue}>{cart.length}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>المجموع الفرعي:</Text>
            <Text style={styles.summaryValue}>{getCartTotal().toLocaleString()} د.ع</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>التوصيل:</Text>
            <Text style={[styles.summaryValue, styles.freeText]}>5,000 د.ع</Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>المجموع الكلي:</Text>
            <Text style={styles.totalValue}>{totalWithDelivery.toLocaleString()} د.ع</Text>
          </View>
        </View>

        <TouchableOpacity 
          onPress={handleSubmitOrder}
          disabled={isSubmitting || cart.length === 0} // تعطيل الزر إذا كان يتم الإرسال أو السلة فارغة
          style={{ opacity: (isSubmitting || cart.length === 0) ? 0.6 : 1 }}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.submitButton}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>تأكيد الطلب</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
  },
  section: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
    textAlign: 'right', // لتحسين تجربة الإدخال باللغة العربية
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: Colors.background,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.success,
  },
  paymentInfo: {
    marginRight: 12,
    flex: 1,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  paymentSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
    // textAlign: 'left', // لا حاجة لهذا بسبب 'row-reverse' في المحاذاة الافتراضية للغة العربية
  },
  freeText: {
    color: Colors.success,
  },
  totalRow: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginBottom: 0,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  totalValue: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  submitButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 32,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
});

