import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ProductService } from '../../services/product.service';
import { OrderService } from '../../services/order.service';
import { CATEGORIES, LOW_STOCK, ORDER_STATUSES, Order, OrderStatus, Product, Stats, imgFallback } from '../../models';

@Component({
  selector: 'app-dashboard',
  imports: [ReactiveFormsModule, CurrencyPipe, DecimalPipe, DatePipe],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private api = inject(ProductService);
  private orderApi = inject(OrderService);
  private fb = inject(FormBuilder);

  readonly categories = CATEGORIES;
  readonly lowStock = LOW_STOCK;
  readonly fallback = imgFallback;
  readonly statuses = ORDER_STATUSES;

  products = signal<Product[]>([]);
  stats = signal<Stats | null>(null);
  orders = signal<Order[]>([]);
  loading = signal(true);
  error = signal('');

  modalOpen = signal(false);
  editing = signal<Product | null>(null);
  saving = signal(false);
  formError = signal('');
  toDelete = signal<Product | null>(null);
  deleting = signal(false);

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: ['', Validators.required],
    category: [CATEGORIES[0], Validators.required],
    price: [0, [Validators.required, Validators.min(0)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    rating: [4, [Validators.required, Validators.min(0), Validators.max(5)]],
    image: ['', [Validators.required, Validators.pattern(/^https?:\/\/\S+$/i)]],
  });
  imageUrl = toSignal(this.form.controls.image.valueChanges, { initialValue: '' });

  constructor() {
    this.reload();
  }

  reload() {
    forkJoin({ products: this.api.list({ sort: 'newest' }), stats: this.api.stats(), orders: this.orderApi.all() }).subscribe({
      next: ({ products, stats, orders }) => {
        this.products.set(products);
        this.stats.set(stats);
        this.orders.set(orders);
        this.loading.set(false);
        this.error.set('');
      },
      error: (e) => {
        this.error.set(e.error?.message || 'Could not load dashboard data.');
        this.loading.set(false);
      },
    });
  }

  openAdd() {
    this.editing.set(null);
    this.formError.set('');
    this.form.reset({ name: '', description: '', category: CATEGORIES[0], price: 0, stock: 0, rating: 4, image: '' });
    this.modalOpen.set(true);
  }

  openEdit(p: Product) {
    this.editing.set(p);
    this.formError.set('');
    this.form.reset({
      name: p.name, description: p.description, category: p.category,
      price: p.price, stock: p.stock, rating: p.rating, image: p.image,
    });
    this.modalOpen.set(true);
  }

  closeModal() {
    if (!this.saving()) this.modalOpen.set(false);
  }

  invalid(name: 'name' | 'description' | 'category' | 'price' | 'stock' | 'rating' | 'image') {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    const body = this.form.getRawValue() as Product;
    const id = this.editing()?._id;
    const request = id ? this.api.update(id, body) : this.api.create(body);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.reload();
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(e.error?.message || 'Could not save the product.');
      },
    });
  }

  customer(o: Order) {
    return typeof o.user === 'object' && o.user ? o.user.name : 'Customer';
  }

  onStatus(o: Order, event: Event) {
    const status = (event.target as HTMLSelectElement).value as OrderStatus;
    this.orderApi.setStatus(o._id, status).subscribe({
      next: () => this.reload(), // also refreshes stock when an order is cancelled
      error: (e) => { this.error.set(e.error?.message || 'Could not update the order.'); this.reload(); },
    });
  }

  askDelete(p: Product) { this.toDelete.set(p); }
  cancelDelete() { if (!this.deleting()) this.toDelete.set(null); }

  confirmDelete() {
    const id = this.toDelete()?._id;
    if (!id) return;
    this.deleting.set(true);
    this.api.remove(id).subscribe({
      next: () => { this.deleting.set(false); this.toDelete.set(null); this.reload(); },
      error: (e) => { this.deleting.set(false); this.toDelete.set(null); this.error.set(e.error?.message || 'Delete failed.'); },
    });
  }
}
