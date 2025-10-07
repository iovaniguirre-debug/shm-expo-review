import { Category } from '@/constants/categories';

export interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  category: Category;
  imageUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Order {
  id: string;
  customerName: string;
  phoneNumber: string;
  address: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface UserProfile {
  uid: string;
  email: string;
  isAdmin: boolean;
  createdAt: Date;
}

