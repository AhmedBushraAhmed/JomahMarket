import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Requires a logged-in user. Add `data: { role: 'admin' }` to a route to also require the admin role.
 * Guests are sent to /login and returned to the page they wanted after signing in.
 */
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }
  if (route.data['role'] === 'admin' && !auth.isAdmin()) return router.createUrlTree(['/home']);
  return true;
};
