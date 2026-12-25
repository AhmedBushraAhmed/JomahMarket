import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, merge, of, switchMap } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { CATEGORIES, Product, imgFallback } from '../../models';

@Component({
  selector: 'app-navbar',
  imports: [ReactiveFormsModule, RouterLink, RouterLinkActive, CurrencyPipe],
  templateUrl: './navbar.html',
})
export class Navbar {
  auth = inject(AuthService);
  cart = inject(CartService);
  private router = inject(Router);
  private api = inject(ProductService);

  readonly categories = ['All Categories', ...CATEGORIES];
  readonly fallback = imgFallback;

  category = new FormControl('All Categories', { nonNullable: true });
  query = new FormControl('', { nonNullable: true });
  suggestions = signal<Product[]>([]);
  showSuggestions = signal(false);
  menuOpen = signal(false);

  constructor() {
    merge(this.query.valueChanges, this.category.valueChanges)
      .pipe(
        debounceTime(300),
        map(() => ({ q: this.query.value.trim(), category: this.category.value })),
        distinctUntilChanged((a, b) => a.q === b.q && a.category === b.category),
        switchMap(({ q, category }) =>
          q.length < 2
            ? of([] as Product[])
            : this.api.list({ q, category, limit: 6 }).pipe(catchError(() => of([] as Product[])))
        ),
        takeUntilDestroyed()
      )
      .subscribe((items) => this.suggestions.set(items));
  }

  onSubmit(event: Event) {
    event.preventDefault();
    this.search();
  }

  search(term = this.query.value.trim()) {
    const category = this.category.value;
    this.showSuggestions.set(false);
    this.menuOpen.set(false);
    this.router.navigate(['/products'], {
      queryParams: { q: term || null, category: category === 'All Categories' ? null : category },
    });
  }

  pick(p: Product) {
    this.query.setValue(p.name, { emitEvent: false });
    this.search(p.name);
  }

  logout() {
    this.menuOpen.set(false);
    this.auth.logout();
  }
}
