
import {
  Component,
  DestroyRef,
  inject,
  signal
} from '@angular/core';

import {
  FormsModule,
  NgForm
} from '@angular/forms';

import {
  HttpErrorResponse
} from '@angular/common/http';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import {
  finalize
} from 'rxjs';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
  AuthService
} from '../../shared/services/auth.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './auth.component.html'
})
export class AuthComponent {

  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  readonly mode = signal<'login' | 'register'>('login');
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  formData: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    age: number | null;
  } = {
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    age: null
  };

  // ==========================================
  // BEJELENTKEZÉS / REGISZTRÁCIÓ VÁLTÁS
  // ==========================================

  setMode(mode: 'login' | 'register'): void {

    if (this.loading()) {
      return;
    }

    this.mode.set(mode);
    this.errorMessage.set('');

    this.formData.password = '';
    this.formData.confirmPassword = '';
  }

  // ==========================================
  // ŰRLAP BEKÜLDÉSE
  // ==========================================

  submit(form: NgForm): void {

    if (this.loading()) {
      return;
    }

    this.errorMessage.set('');

    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const email = this.formData.email.trim();
    const jelszo = this.formData.password;

    if (this.mode() === 'register') {

      const nev = this.formData.name.trim();
      const kor = this.formData.age;

      if (nev.length < 2) {
        this.errorMessage.set(
          'A név legalább 2 karakter legyen.'
        );
        return;
      }

      if (
        kor === null ||
        !Number.isInteger(kor) ||
        kor < 1 ||
        kor > 120
      ) {
        this.errorMessage.set(
          'Adj meg egy érvényes életkort!'
        );
        return;
      }

      if (jelszo !== this.formData.confirmPassword) {
        this.errorMessage.set(
          'A két jelszó nem egyezik.'
        );
        return;
      }
    }

    this.loading.set(true);

    const request = this.mode() === 'login'
      ? this.auth.login({
          email,
          jelszo
        })
      : this.auth.register({
          nev: this.formData.name.trim(),
          email,
          jelszo,
          kor: this.formData.age!
        });

    request
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({

        next: () => {

          this.formData.password = '';
          this.formData.confirmPassword = '';

          // Sikeres belépés/regisztráció után
          // visszatérünk a Sport Madness főoldalra.
          const returnUrl =
          this.route.snapshot.queryParamMap.get('returnUrl');

          const target =
            returnUrl && /^\/vasarlas\/[1-9]\d*$/.test(returnUrl)
              ? returnUrl
              : '/';

          void this.router.navigateByUrl(target);
        },

        error: (error: unknown) => {
          this.errorMessage.set(
            this.getErrorMessage(error)
          );
        }

      });
  }

  // ==========================================
  // HIBAÜZENETEK
  // ==========================================

  private getErrorMessage(error: unknown): string {

    if (!(error instanceof HttpErrorResponse)) {
      return error instanceof Error
        ? error.message
        : 'Váratlan hiba történt.';
    }

    if (error.status === 0) {
      return (
        'Nem sikerült kapcsolódni a szerverhez. ' +
        'Ellenőrizd, hogy fut-e a backend!'
      );
    }

    const response = error.error as {
      error?: unknown;
      errors?: unknown;
    } | null;

    if (typeof response?.error === 'string') {
      return response.error;
    }

    if (
      Array.isArray(response?.errors) &&
      response.errors.every(
        (item: unknown) => typeof item === 'string'
      )
    ) {
      return response.errors.join(' ');
    }

    if (error.status === 401) {
      return 'Hibás e-mail-cím vagy jelszó.';
    }

    if (error.status === 409) {
      return 'Ezzel az e-mail-címmel már regisztráltak.';
    }

    return 'Nem sikerült a művelet. Próbáld újra!';
  }
}
