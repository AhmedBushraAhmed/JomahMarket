import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Products } from './pages/products/products';
import { Dashboard } from './pages/dashboard/dashboard';
import { About } from './pages/about/about';
import { Login } from './pages/login/login';
import { Signup } from './pages/signup/signup';
import { Cart } from './pages/cart/cart';
import { Checkout } from './pages/checkout/checkout';
import { Error } from './pages/error/error';
import { authGuard } from './services/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: Home },
  { path: 'products', component: Products }, // Public — accessible before sign-in
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard], data: { role: 'admin' } }, // Protected Admin Dashboard
  { path: 'about', component: About },
  { path: 'login', component: Login },
  { path: 'signup', component: Signup },
  { path: 'cart', component: Cart }, // Public — guests can add and manage items
  { path: 'checkout', component: Checkout, canActivate: [authGuard] }, // Protected — sign in to place an order
  { path: '**', component: Error },
];
