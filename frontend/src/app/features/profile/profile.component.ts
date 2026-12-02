
import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { DemoSessionService } from '../../shared/services/demo-session.service';

interface ProfileMembership {
  id: number;
  name: string;
  startDate: string;
  expiryDate: string;
  status: string;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent {

  readonly session = inject(DemoSessionService);
  private readonly router = inject(Router);

  readonly activeMemberships = signal<ProfileMembership[]>([]);

  passwordData = {
    newPassword: '',
    confirmPassword: ''
  };

  readonly passwordError = signal('');
  readonly passwordMessage = signal('');

  checkPassword(form: NgForm): void {
    this.passwordError.set('');
    this.passwordMessage.set('');

    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    if (
      this.passwordData.newPassword !==
      this.passwordData.confirmPassword
    ) {
      this.passwordError.set('A két jelszó nem egyezik.');
      return;
    }

    this.passwordMessage.set(
      'Az új tesztjelszó megfelel a megadott feltételeknek. ' +
      'A tényleges jelszóváltoztatás a backend bekötése után lesz elérhető.'
    );

    this.passwordData = {
      newPassword: '',
      confirmPassword: ''
    };

    form.resetForm();
  }

  logout(): void {
    this.session.logout();
    void this.router.navigateByUrl('/');
  }
}
