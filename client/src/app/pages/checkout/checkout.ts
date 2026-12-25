import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { Order, TAX_RATE, imgFallback } from '../../models';

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './checkout.html',
})
export class Checkout {
  private fb = inject(FormBuilder);
  private orders = inject(OrderService);
  cart = inject(CartService);
  private auth = inject(AuthService);

  fallback = imgFallback;
  taxPercent = Math.round(TAX_RATE * 100);
  placing = signal(false);
  error = signal('');
  placed = signal<Order | null>(null);

  form = this.fb.nonNullable.group({
    fullName: [this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^[+\d][\d\s\-()]{6,19}$/)]],
    street: ['', Validators.required],
    city: ['', Validators.required],
    state: ['', Validators.required],
    postalCode: ['', Validators.required],
    country: ['', Validators.required],
    notes: ['', Validators.maxLength(500)],
  });

  constructor() {
    this.cart.refresh();
  }

  bad(name: 'fullName' | 'phone' | 'street' | 'city' | 'state' | 'postalCode' | 'country' | 'notes') {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  placeOrder() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.cart.items().length === 0) return;
    this.placing.set(true);
    this.error.set('');
    const { notes, ...shippingAddress } = this.form.getRawValue();
    this.orders
      .place({
        items: this.cart.items().map((i) => ({ productId: i.productId, quantity: i.quantity })),
        shippingAddress,
        paymentMethod: 'cod',
        notes,
      })
      .subscribe({
        next: (order) => {
          this.cart.clearCart();
          this.placed.set(order);
          this.placing.set(false);
          window.scrollTo({ top: 0 });
        },
        error: (e) => {
          this.placing.set(false);
          this.error.set(e.status === 0 ? 'Cannot reach the server. Is the API running?' : e.error?.message || 'Could not place your order.');
          if (e.status === 409) this.cart.refresh();
        },
      });
  }
}
