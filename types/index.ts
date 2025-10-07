export interface Product {
  id: string;
  nameAr: string;
  descriptionAr: string;
  price: number;
  image: string;
  categoryId: string;
  stock: number;
  featured: boolean;
}

export interface Category {
  id: string;
  nameAr: string;
  icon: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: string;
  notes?: string;
}

export interface AdminUser {
  username: string;
  isAuthenticated: boolean;
}
