import { Component, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { CartItem, FREE_SHIPPING_THRESHOLD, TAX_RATE, imgFallback } from '../../models';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './cart.html',
})
export class Cart {
  cart = inject(CartService);
  auth = inject(AuthService);
  fallback = imgFallback;
  freeShippingAt = FREE_SHIPPING_THRESHOLD;
  taxPercent = Math.round(TAX_RATE * 100);

  constructor() {
    this.cart.refresh();
  }

  step(item: CartItem, delta: number) {
    this.cart.updateQuantity(item.productId, item.quantity + delta);
  }
}
