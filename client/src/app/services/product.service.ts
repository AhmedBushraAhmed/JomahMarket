import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { API_URL, Product, Stats } from '../models';

export type ProductQuery = Record<string, string | number | null | undefined>;

@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);

  list(query: ProductQuery = {}) {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== null && value !== undefined && value !== '' && value !== 'All Categories') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<Product[]>(`${API_URL}/products`, { params });
  }

  create(p: Product) { return this.http.post<Product>(`${API_URL}/products`, p); }
  update(id: string, p: Product) { return this.http.put<Product>(`${API_URL}/products/${id}`, p); }
  remove(id: string) { return this.http.delete<{ message: string }>(`${API_URL}/products/${id}`); }
  stats() { return this.http.get<Stats>(`${API_URL}/stats`); }
}
