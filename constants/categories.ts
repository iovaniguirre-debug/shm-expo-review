export const CATEGORIES = [
  'حقائب',
  'شالات',
  'مكياج',
  'مخاوير',
  'عبايات',
  'عطور',
  'بخور',
  'مباخر',
  'اكسسوارات'
] as const;

export type Category = typeof CATEGORIES[number];

