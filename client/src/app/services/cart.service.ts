import { Injectable, computed, inject, signal } from '@angular/core';
import { CartItem, FREE_SHIPPING_THRESHOLD, Product, SHIPPING_FLAT, TAX_RATE, round2 } from '../models';
import { ProductService } from './product.service';

const KEY = 'jomahmarket_cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  private api = inject(ProductService);

  readonly items = signal<CartItem[]>(this.load());
  /** Messages about items that changed since they were added (price, stock, removed). */
  readonly changes = signal<string[]>([]);

  readonly totalItems = computed(() => this.items().reduce((n, i) => n + i.quantity, 0));
  readonly subtotal = computed(() => round2(this.items().reduce((s, i) => s + i.price * i.quantity, 0)));
  readonly shipping = computed(() =>
    this.items().length === 0 || this.subtotal() >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT
  );
  readonly tax = computed(() => round2(this.subtotal() * TAX_RATE));
  readonly total = computed(() => round2(this.subtotal() + this.shipping() + this.tax()));
  readonly amountToFreeShipping = computed(() =>
    this.items().length === 0 ? 0 : Math.max(0, round2(FREE_SHIPPING_THRESHOLD - this.subtotal()))
  );

  /** Adds items without going over stock. Returns false if nothing could be added. */
  addToCart(product: Product, quantity = 1): boolean {
    const id = product._id;
    if (!id || product.stock <= 0 || quantity < 1) return false;
    const items = [...this.items()];
    const existing = items.find((i) => i.productId === id);
    if (existing) {
      if (existing.quantity >= product.stock) return false;
      existing.quantity = Math.min(existing.quantity + quantity, product.stock);
      existing.stock = product.stock;
      existing.price = product.price;
    } else {
      items.push({
        productId: id, name: product.name, image: product.image, category: product.category,
        price: product.price, stock: product.stock, quantity: Math.min(quantity, product.stock),
      });
    }
    this.commit(items);
    return true;
  }

  removeFromCart(productId: string) {
    this.commit(this.items().filter((i) => i.productId !== productId));
  }

  updateQuantity(productId: string, quantity: number) {
    if (quantity < 1) return this.removeFromCart(productId);
    this.commit(
      this.items().map((i) => (i.productId === productId ? { ...i, quantity: Math.min(Math.floor(quantity), i.stock) } : i))
    );
  }

  quantityOf(productId?: string): number {
    return this.items().find((i) => i.productId === productId)?.quantity ?? 0;
  }

  clearCart() {
    this.commit([]);
  }

  /** Re-checks prices and stock against the store, so the cart never shows stale data. */
  refresh() {
    if (this.items().length === 0) return;
    this.api.list().subscribe({
      next: (products) => {
        const byId = new Map(products.map((p) => [p._id, p]));
        const notes: string[] = [];
        const next: CartItem[] = [];
        for (const item of this.items()) {
          const p = byId.get(item.productId);
          if (!p || p.stock <= 0) {
            notes.push(`"${item.name}" is no longer available and was removed.`);
            continue;
          }
          const quantity = Math.min(item.quantity, p.stock);
          if (quantity < item.quantity) notes.push(`Only ${p.stock} of "${item.name}" left, so we adjusted your quantity.`);
          if (p.price !== item.price) notes.push(`The price of "${item.name}" changed.`);
          next.push({ ...item, name: p.name, image: p.image, category: p.category, price: p.price, stock: p.stock, quantity });
        }
        this.changes.set(notes);
        if (notes.length) this.commit(next);
      },
      error: () => {}, // offline or API down: keep what we have
    });
  }

  private commit(items: CartItem[]) {
    this.items.set(items);
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable: cart still works for this session */
    }
  }

  private load(): CartItem[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter((i) => i && i.productId && i.quantity > 0) : [];
    } catch {
      return [];
    }
  }
}
