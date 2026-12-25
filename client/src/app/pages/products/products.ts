import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ProductService } from '../../services/product.service';
import { ProductCard } from '../../components/product-card/product-card';
import { CATEGORIES, Product } from '../../models';

@Component({
  selector: 'app-products',
  imports: [ReactiveFormsModule, ProductCard],
  templateUrl: './products.html',
})
export class Products {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ProductService);

  readonly categories = ['All Categories', ...CATEGORIES];
  items = signal<Product[]>([]);
  loading = signal(true);
  error = signal('');
  term = signal('');

  filters = new FormGroup({
    category: new FormControl('All Categories', { nonNullable: true }),
    sort: new FormControl('featured', { nonNullable: true }),
    minPrice: new FormControl<number | null>(null),
    maxPrice: new FormControl<number | null>(null),
  });

  constructor() {
    this.route.queryParamMap
      .pipe(
        tap((p) => {
          this.term.set(p.get('q') ?? '');
          this.filters.patchValue(
            {
              category: p.get('category') ?? 'All Categories',
              sort: p.get('sort') ?? 'featured',
              minPrice: p.get('minPrice') !== null ? Number(p.get('minPrice')) : null,
              maxPrice: p.get('maxPrice') !== null ? Number(p.get('maxPrice')) : null,
            },
            { emitEvent: false }
          );
          this.loading.set(true);
          this.error.set('');
        }),
        switchMap((p) =>
          this.api
            .list({
              q: p.get('q'),
              category: p.get('category'),
              sort: p.get('sort'),
              minPrice: p.get('minPrice'),
              maxPrice: p.get('maxPrice'),
            })
            .pipe(
              catchError(() => {
                this.error.set('Could not load products. Make sure the API is running on port 5000.');
                return of([] as Product[]);
              })
            )
        ),
        takeUntilDestroyed()
      )
      .subscribe((items) => {
        this.items.set(items);
        this.loading.set(false);
      });
  }

  apply() {
    const v = this.filters.getRawValue();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: this.term() || null,
        category: v.category === 'All Categories' ? null : v.category,
        sort: v.sort === 'featured' ? null : v.sort,
        minPrice: v.minPrice ?? null,
        maxPrice: v.maxPrice ?? null,
      },
    });
  }

  clearAll() {
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }
}
