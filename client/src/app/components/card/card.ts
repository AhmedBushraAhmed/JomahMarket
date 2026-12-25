import { Component, computed, input } from '@angular/core';
import { Product } from '../../models';

@Component({
  selector: 'app-card',
  templateUrl: './card.html',
  styleUrl: './card.css'
})
export class Card {
  product = input.required<Product>();

  icon = computed(() => {
    const c = this.product().category.toLowerCase();
    if (c.includes('veg')) return 'bi-flower1';
    if (c.includes('fruit')) return 'bi-apple';
    if (c.includes('bak') || c.includes('bread')) return 'bi-cake2';
    if (c.includes('dairy') || c.includes('milk')) return 'bi-droplet';
    if (c.includes('drink') || c.includes('juice')) return 'bi-cup-straw';
    return 'bi-basket';
  });
}
