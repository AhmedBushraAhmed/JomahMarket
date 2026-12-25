import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ProductService } from '../../services/product.service';
import { ProductCard } from '../../components/product-card/product-card';
import { CATEGORIES, Product } from '../../models';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductCard],
  templateUrl: './home.html',
})
export class Home {
  private api = inject(ProductService);
  topRated = signal<Product[]>([]);
  newest = signal<Product[]>([]);
  loading = signal(true);
  error = signal(false);

  departments = [
    { name: CATEGORIES[0], icon: 'bi-headphones' },
    { name: CATEGORIES[1], icon: 'bi-handbag' },
    { name: CATEGORIES[2], icon: 'bi-cup-hot' },
    { name: CATEGORIES[3], icon: 'bi-book' },
    { name: CATEGORIES[4], icon: 'bi-bicycle' },
  ];

  constructor() {
    forkJoin({
      top: this.api.list({ sort: 'rating', limit: 4 }),
      latest: this.api.list({ sort: 'newest', limit: 8 }),
    })
      .pipe(catchError(() => { this.error.set(true); return of({ top: [], latest: [] }); }))
      .subscribe(({ top, latest }) => {
        this.topRated.set(top);
        this.newest.set(latest);
        this.loading.set(false);
      });
  }
}
