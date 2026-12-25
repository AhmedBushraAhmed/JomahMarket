import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { API_URL, User } from '../models';

interface AuthResponse { token: string; user: User; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly user = signal<User | null>(this.readUser());
  readonly isLoggedIn = computed(() => !!this.user());
  readonly isAdmin = computed(() => this.user()?.role === 'admin');

  token(): string | null {
    return localStorage.getItem('token');
  }

  login(body: { email: string; password: string }) {
    return this.http.post<AuthResponse>(`${API_URL}/auth/login`, body).pipe(tap((r) => this.save(r)));
  }

  signup(body: { name: string; email: string; password: string }) {
    return this.http.post<AuthResponse>(`${API_URL}/auth/signup`, body).pipe(tap((r) => this.save(r)));
  }

  logout(expired = false) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.user.set(null);
    this.router.navigate(expired ? ['/login'] : ['/home']);
  }

  private save(r: AuthResponse) {
    localStorage.setItem('token', r.token);
    localStorage.setItem('user', JSON.stringify(r.user));
    this.user.set(r.user);
  }

  private readUser(): User | null {
    try {
      const raw = localStorage.getItem('user');
      return raw && localStorage.getItem('token') ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }
}
