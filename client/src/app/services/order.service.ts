import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_URL, Order, OrderStatus, ShippingAddress } from '../models';

export interface PlaceOrderBody {
  items: { productId: string; quantity: number }[];
  shippingAddress: ShippingAddress;
  paymentMethod: 'cod';
  notes?: string;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private http = inject(HttpClient);

  place(body: PlaceOrderBody) { return this.http.post<Order>(`${API_URL}/orders`, body); }
  mine() { return this.http.get<Order[]>(`${API_URL}/orders/mine`); }
  all() { return this.http.get<Order[]>(`${API_URL}/orders`); }
  setStatus(id: string, status: OrderStatus) { return this.http.patch<Order>(`${API_URL}/orders/${id}/status`, { status }); }
}
