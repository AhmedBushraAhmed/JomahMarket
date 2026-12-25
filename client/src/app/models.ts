export type Role = 'user' | 'admin';

export interface User { _id: string; name: string; email: string; role: Role; }

export interface Product {
  _id?: string;
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  rating: number;
  image: string;
}

export interface Stats { totalProducts: number; totalCategories: number; lowStock: number; totalUsers: number; totalOrders: number; }

export interface CartItem {
  productId: string;
  name: string;
  image: string;
  category: string;
  price: number;
  stock: number;
  quantity: number;
}

export interface ShippingAddress {
  fullName: string; phone: string; street: string; city: string; state: string; postalCode: string; country: string;
}
export interface OrderItem { product: string; name: string; image: string; price: number; quantity: number; }
export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export const ORDER_STATUSES: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export interface Order {
  _id: string;
  orderNumber: string;
  user?: { name: string; email: string } | string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  notes?: string;
  subtotal: number; shipping: number; tax: number; total: number;
  status: OrderStatus;
  createdAt: string;
}

// Keep in sync with backend/config/pricing.js
export const FREE_SHIPPING_THRESHOLD = 50;
export const SHIPPING_FLAT = 5.99;
export const TAX_RATE = 0.08;
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const API_URL = 'http://localhost:5000/api';
export const CATEGORIES = ['Electronics', 'Fashion', 'Home & Kitchen', 'Books', 'Sports'];
export const LOW_STOCK = 10;

export const FALLBACK_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">' +
      '<rect width="600" height="450" fill="#e7ece9"/>' +
      '<text x="300" y="235" font-family="sans-serif" font-size="26" fill="#6b7c76" text-anchor="middle">Image unavailable</text></svg>'
  );

/** Use as (error)="fallback($event)" on <img>. Runs once per element to avoid loops. */
export function imgFallback(event: Event): void {
  const img = event.target as HTMLImageElement;
  if (img.dataset['fallback']) return;
  img.dataset['fallback'] = '1';
  img.src = FALLBACK_IMG;
}
