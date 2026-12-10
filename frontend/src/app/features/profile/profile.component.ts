import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';

import { FormsModule, NgForm } from '@angular/forms';

import { HttpErrorResponse } from '@angular/common/http';

import { RouterLink } from '@angular/router';

import { finalize, forkJoin } from 'rxjs';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../shared/services/auth.service';

import {
  MembershipsService,
  MembershipOrder
} from '../../shared/services/memberships.service';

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
  styleUrl: './profile.component.css',
})
  export class ProfileComponent implements OnInit {

    readonly session = inject(AuthService);

    private readonly destroyRef = inject(DestroyRef);

    private readonly membershipsService =
      inject(MembershipsService);

    readonly activeMemberships =
      signal<ProfileMembership[]>([]);

    readonly pendingOrders =
      signal<MembershipOrder[]>([]);

    readonly membershipsLoading = signal(true);
    readonly membershipsError = signal('');

  // ==========================================
  // NÉVMÓDOSÍTÁS
  // ==========================================

  nameData = {
    nev: '',
  };

  readonly nameLoading = signal(false);
  readonly nameError = signal('');
  readonly nameMessage = signal('');

  ngOnInit(): void {
    this.nameData.nev =
      this.session.currentUser()?.nev ?? '';

    this.loadMemberships();
  }


loadMemberships(): void {

  this.membershipsLoading.set(true);
  this.membershipsError.set('');

  forkJoin({
    memberships:
      this.membershipsService.getMyActiveMemberships(),

    orders:
      this.membershipsService.getMyOrders()
  })
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.membershipsLoading.set(false))
    )
    .subscribe({

      next: ({ memberships, orders }) => {

        this.activeMemberships.set(
          memberships.map(item => ({
            id: item.id,
            name: item.berlet_nev,
            startDate: item.kezdet,
            expiryDate: item.lejarat,
            status: 'Aktív'
          }))
        );

        this.pendingOrders.set(
          orders.filter(
            order => order.statusz === 'fizetesre_var'
          )
        );
      },

      error: () => {
        this.membershipsError.set(
          'Nem sikerült betölteni a bérleteket.'
        );
      }

    });
}


  saveName(form: NgForm): void {
    if (this.nameLoading()) {
      return;
    }

    this.nameError.set('');
    this.nameMessage.set('');

    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const nev = this.nameData.nev.trim();

    if (nev.length < 2 || nev.length > 100) {
      this.nameError.set('A név 2–100 karakter hosszú legyen.');
      return;
    }

    if (nev === this.session.displayName()) {
      this.nameMessage.set('A név nem változott.');
      return;
    }

    this.nameLoading.set(true);

    this.session
      .updateName(nev)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.nameLoading.set(false)),
      )
      .subscribe({
        next: (user) => {
          this.nameData.nev = user.nev;

          this.nameMessage.set('A nevedet sikeresen módosítottuk!');
        },

        error: (error) => {
          this.nameError.set(this.getErrorMessage(error, 'Nem sikerült módosítani a nevet.'));
        },
      });
  }

  // ==========================================
  // JELSZÓVÁLTOZTATÁS
  // ==========================================

  passwordData = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  };

  readonly passwordLoading = signal(false);
  readonly passwordError = signal('');
  readonly passwordMessage = signal('');

  changePassword(form: NgForm): void {
    if (this.passwordLoading()) {
      return;
    }

    this.passwordError.set('');
    this.passwordMessage.set('');

    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword, confirmPassword } = this.passwordData;

    if (!currentPassword) {
      this.passwordError.set('Add meg a jelenlegi jelszavadat.');
      return;
    }

    if (newPassword.length < 8) {
      this.passwordError.set('Az új jelszó legalább 8 karakter legyen.');
      return;
    }

    if (newPassword !== confirmPassword) {
      this.passwordError.set('A két új jelszó nem egyezik.');
      return;
    }

    if (newPassword === currentPassword) {
      this.passwordError.set('Az új jelszó nem egyezhet meg a régivel.');
      return;
    }

    this.passwordLoading.set(true);

    this.session
      .changePassword(currentPassword, newPassword)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.passwordLoading.set(false)),
      )
      .subscribe({
        next: () => {
          this.passwordData = {
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
          };

          form.resetForm({
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
          });

          this.passwordMessage.set('A jelszavad sikeresen megváltozott!');
        },

        error: (error) => {
          this.passwordError.set(this.getErrorMessage(error, 'Nem sikerült módosítani a jelszót.'));
        },
      });
  }

  // ==========================================
  // HIBAKEZELÉS
  // ==========================================

  private getErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse)) {
      return fallback;
    }

    if (error.status === 0) {
      return 'Nem érhető el a backend szerver.';
    }

    const response = error.error as {
      error?: unknown;
      errors?: unknown;
    } | null;

    if (typeof response?.error === 'string') {
      return response.error;
    }

    if (Array.isArray(response?.errors)) {
      const messages = response.errors.filter(
        (item: unknown): item is string => typeof item === 'string',
      );

      if (messages.length > 0) {
        return messages.join(' ');
      }
    }

    if (error.status === 401) {
      return 'Hibás jelenlegi jelszó vagy lejárt munkamenet.';
    }

    return fallback;
  }
}
