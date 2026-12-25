import { Component, computed, inject, input, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { LOW_STOCK, Product, imgFallback } from '../../models';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe, DecimalPipe],
  // The host must be a block that fills its grid column, otherwise cards can't share a height.
  host: { class: 'd-block h-100' },
  template: `
    @let p = product();
    <article class="product-card d-flex flex-column h-100 rounded-3">
      <div class="img-wrap">
        <img [src]="p.image" [alt]="p.name" loading="lazy" (error)="fallback($event)">
      </div>
      <div class="p-3 d-flex flex-column flex-grow-1">
        <span class="category-tag">{{ p.category }}</span>
        <h3 class="h6 title clamp-2 mt-1 mb-1" [title]="p.name">{{ p.name }}</h3>
        <p class="desc small text-body-secondary clamp-2 mb-3">{{ p.description }}</p>
        <div class="mt-auto">
          <div class="d-flex justify-content-between align-items-center">
            <span class="price">{{ p.price | currency }}</span>
            <span class="rating"><i class="bi bi-star-fill me-1"></i>{{ p.rating | number: '1.1-1' }}</span>
          </div>
          <small class="d-block mt-1"
                 [class.text-danger]="p.stock === 0"
                 [class.text-warning-emphasis]="p.stock > 0 && p.stock < lowStock"
                 [class.text-success]="p.stock >= lowStock">
            @if (p.stock === 0) { Out of stock } @else if (p.stock < lowStock) { Only {{ p.stock }} left } @else { In stock }
          </small>
          <button type="button" class="btn btn-sm w-100 mt-2"
                  [class.btn-primary]="state() !== 'added'" [class.btn-success]="state() === 'added'"
                  [disabled]="p.stock === 0 || state() === 'max'" (click)="add()">
            <i class="bi me-1" [class.bi-cart-plus]="state() === 'idle'" [class.bi-check-lg]="state() === 'added'"></i>
            @switch (state()) {
              @case ('added') { Added to cart }
              @case ('max') { Max in cart }
              @default { {{ p.stock === 0 ? 'Out of stock' : 'Add to cart' }} }
            }
          </button>
        </div>
      </div>
    </article>
  `,
})
export class ProductCard {
  private cart = inject(CartService);
  product = input.required<Product>();
  fallback = imgFallback;
  lowStock = LOW_STOCK;
  private justAdded = signal(false);

  state = computed<'idle' | 'added' | 'max'>(() => {
    const p = this.product();
    if (this.justAdded()) return 'added';
    return p.stock > 0 && this.cart.quantityOf(p._id) >= p.stock ? 'max' : 'idle';
  });

  add() {
    if (this.cart.addToCart(this.product())) {
      this.justAdded.set(true);
      setTimeout(() => this.justAdded.set(false), 1200);
    }
  }
}
