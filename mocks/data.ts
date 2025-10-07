// يتم استيراد الأنواع (Types) من ملف types/index.ts
import { Category, Product } from '@/types';

// قائمة التصنيفات الجديدة والمطلوبة لمتجر سهم.
// هذه القائمة يجب أن تستبدل القائمة القديمة بالكامل.
export const categories: Category[] = [
  { id: '1', nameAr: 'حقائب', icon: 'shopping-bag' },
  { id: '2', nameAr: 'شالات', icon: 'scarf' }, // استخدام أيقونة مناسبة
  { id: '3', nameAr: 'مكياج', icon: 'tally-2' }, // استخدام أيقونة مناسبة
  { id: '4', nameAr: 'مخاوير', icon: 'shirt' },
  { id: '5', nameAr: 'عبايات', icon: 'dices' }, // استخدام أيقونة مناسبة
  { id: '6', nameAr: 'عطور', icon: 'flask-round' },
  { id: '7', nameAr: 'بخور', icon: 'flame' },
  { id: '8', nameAr: 'مباخر', icon: 'candle' },
  { id: '9', nameAr: 'اكسسوارات', icon: 'jewelry' },
];

// بيانات منتجات تجريبية (Mock Data) محدثة لربطها بالتصنيفات الجديدة
// تم تحديث الأسعار والمسميات لتناسب متجر "سهم".
export const initialProducts: Product[] = [
  {
    id: '1',
    nameAr: 'حقيبة يد نسائية فاخرة',
    descriptionAr: 'حقيبة جلدية بتصميم عصري وأنيق، مثالية للسهرات.',
    price: 95000,
    image: 'https://placehold.co/400x400/007FFF/FFFFFF?text=Bag+Mock',
    categoryId: '1', // حقائب
    stock: 12,
    featured: true,
  },
  {
    id: '2',
    nameAr: 'شال شتوي صوفي',
    descriptionAr: 'شال صوفي دافئ وكبير، مثالي لمواسم البرد، متوفر بألوان متعددة.',
    price: 25000,
    image: 'https://placehold.co/400x400/FF5733/FFFFFF?text=Scarf+Mock',
    categoryId: '2', // شالات
    stock: 30,
    featured: false,
  },
  {
    id: '3',
    nameAr: 'طقم أحمر شفاه مات',
    descriptionAr: 'مجموعة من 6 ألوان جريئة لأحمر الشفاه بلمسة نهائية مطفية تدوم طويلاً.',
    price: 45000,
    image: 'https://placehold.co/400x400/9B59B6/FFFFFF?text=Makeup+Mock',
    categoryId: '3', // مكياج
    stock: 55,
    featured: true,
  },
  {
    id: '4',
    nameAr: 'مخاوير إماراتية مطرزة',
    descriptionAr: 'مخاوير من الحرير بتطريز يدوي ذهبي على الأكمام والصدر.',
    price: 150000,
    image: 'https://placehold.co/400x400/1ABC9C/FFFFFF?text=Dress+Mock',
    categoryId: '4', // مخاوير
    stock: 20,
    featured: true,
  },
  {
    id: '5',
    nameAr: 'عباية كلاسيكية سوداء',
    descriptionAr: 'عباية يومية بتصميم كلاسيكي، قماش خفيف ومريح مناسب للارتداء اليومي.',
    price: 120000,
    image: 'https://placehold.co/400x400/34495E/FFFFFF?text=Abaya+Mock',
    categoryId: '5', // عبايات
    stock: 40,
    featured: false,
  },
  {
    id: '6',
    nameAr: 'عطر "رصاصة" نسائي',
    descriptionAr: 'عطر شرقي بلمسة من الياسمين والعود، رائحة قوية وثابتة تدوم طويلاً.',
    price: 75000,
    image: 'https://placehold.co/400x400/E74C3C/FFFFFF?text=Perfume+Mock',
    categoryId: '6', // عطور
    stock: 10,
    featured: true,
  },
  {
    id: '7',
    nameAr: 'بخور عود كمبودي',
    descriptionAr: 'بخور عود طبيعي فاخر، رائحة ملكية مناسبة للمناسبات الكبيرة.',
    price: 180000,
    image: 'https://placehold.co/400x400/F39C12/FFFFFF?text=Incense+Mock',
    categoryId: '7', // بخور
    stock: 5,
    featured: true,
  },
  {
    id: '8',
    nameAr: 'مبخرة كهربائية ذكية',
    descriptionAr: 'مبخرة إلكترونية آمنة، تعمل بالشحن وتناسب السيارة والمكتب.',
    price: 60000,
    image: 'https://placehold.co/400x400/9B59B6/FFFFFF?text=Burner+Mock',
    categoryId: '8', // مباخر
    stock: 18,
    featured: false,
  },
];
