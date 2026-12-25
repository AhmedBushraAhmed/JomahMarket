import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  error = signal('');
  loading = signal(false);
  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        const back = this.route.snapshot.queryParamMap.get('returnUrl');
        const safe = back && back.startsWith('/') && !back.startsWith('//') ? back : null;
        this.router.navigateByUrl(safe ?? (this.auth.isAdmin() ? '/dashboard' : '/home'));
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(e.status === 0 ? 'Cannot reach the server. Is the API running?' : e.error?.message || 'Login failed.');
      },
    });
  }
}
