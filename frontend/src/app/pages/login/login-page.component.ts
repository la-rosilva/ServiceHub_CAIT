import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ServiceHubStoreService } from '../../data/servicehub-store.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule],
  templateUrl: './login-page.component.html',
  styleUrl: './auth-pages.css',
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(ServiceHubStoreService);
  private readonly router = inject(Router);

  protected readonly isRegistering = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');

  protected readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    password: ['', [Validators.required, Validators.maxLength(72)]],
  });

  protected readonly registerForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.isRegistering.set(params.get('mode') === 'register');
    });
    void this.store.ready.then(() => {
      if (this.store.sessionRestoreErrorMessage()) {
        this.errorMessage.set(this.store.sessionRestoreErrorMessage());
      }
    });
  }

  protected setAuthMode(registering: boolean): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { mode: registering ? 'register' : null },
      queryParamsHandling: 'merge',
    });
  }

  protected submit(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (this.isRegistering()) {
      this.register();
    } else {
      this.login();
    }
  }

  private async login(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    const result = await this.store.login(email, password);
    if (!result.ok) {
      this.store.logout();
      this.errorMessage.set(result.error);
      return;
    }

    void this.router.navigate([result.user.role === 'ADMIN' ? '/admin/agents' : '/requests']);
  }

  private async register(): Promise<void> {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { fullName, email, password } = this.registerForm.getRawValue();
    const result = await this.store.register(fullName, email, password);
    if (!result.ok) {
      this.errorMessage.set(result.error);
      return;
    }

    this.loginForm.controls.email.setValue(email);
    this.loginForm.controls.password.reset('');
    this.registerForm.reset({ fullName: '', email: '', password: '' });
    this.setAuthMode(false);
    this.successMessage.set('Account created. Sign in with your email and password.');
  }
}
