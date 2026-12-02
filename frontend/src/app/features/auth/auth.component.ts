
import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DemoSessionService } from '../../shared/services/demo-session.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './auth.component.html'
})
export class AuthComponent {

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(DemoSessionService);

  readonly mode = signal<'login' | 'register'>('login');
  readonly errorMessage = signal('');

  formData = {
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  };

  setMode(mode: 'login' | 'register'): void {
    this.mode.set(mode);
    this.errorMessage.set('');
    this.formData.password = '';
    this.formData.confirmPassword = '';
  }

  submit(form: NgForm): void {
    this.errorMessage.set('');

    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    if (
      this.mode() === 'register' &&
      this.formData.password !== this.formData.confirmPassword
    ) {
      this.errorMessage.set('A két jelszó nem egyezik.');
      return;
    }

    const demoName = this.mode() === 'register'
      ? this.formData.name.trim()
      : 'Demó felhasználó';

    this.session.enter(
    demoName,
    this.formData.email.trim()
    );

    this.formData.password = '';
    this.formData.confirmPassword = '';

    const returnUrl =
      this.route.snapshot.queryParamMap.get('returnUrl');

    const destination =
      returnUrl && /^\/vasarlas\/\d+$/.test(returnUrl)
        ? returnUrl
        : '/arak';

    void this.router.navigateByUrl(destination);
  }
}
