import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  Membership,
  MembershipOrder,
  MembershipsService,
} from '../../shared/services/memberships.service';

import { AuthService } from '../../shared/services/auth.service';
import { finalize, switchMap } from 'rxjs';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './checkout.component.html',
})
export class CheckoutComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly membershipsService = inject(MembershipsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly session = inject(AuthService);

  readonly membership = signal<Membership | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  readonly orderLoading = signal(false);
  readonly orderError = signal('');
  readonly order = signal<MembershipOrder | null>(null);

  readonly paymentLoading = signal(false);
  readonly paymentError = signal('');

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage.set('Érvénytelen bérletazonosító.');
      this.loading.set(false);
      return;
    }

    this.membershipsService
      .getMembership(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.membership.set(data);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            error.status === 404
              ? 'Nem található ilyen bérlet.'
              : 'Nem sikerült betölteni a bérlet adatait.',
          );

          this.loading.set(false);
        },
      });
  }

  formatPrice(price: number | null): string {
    if (price === null) {
      return 'Ár nincs megadva';
    }

    return new Intl.NumberFormat('hu-HU').format(price) + ' Ft';
  }

  formatCardNumber(event: Event): void {
    const input = event.target as HTMLInputElement;

    input.value = input.value
      .replace(/\D/g, '')
      .slice(0, 16)
      .replace(/(.{4})/g, '$1 ')
      .trim();
  }

  formatExpiry(event: Event): void {
    const input = event.target as HTMLInputElement;

    const digits = input.value.replace(/\D/g, '').slice(0, 4);

    input.value = digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits;
  }

  formatCvv(event: Event): void {
    const input = event.target as HTMLInputElement;

    input.value = input.value.replace(/\D/g, '').slice(0, 3);
  }

  private isExpiryValid(expiry: string): boolean {
    if (!/^\d{2}\/\d{2}$/.test(expiry)) {
      return false;
    }

    const [month, shortYear] = expiry.split('/').map(Number);

    const year = 2000 + shortYear;
    const now = new Date();

    if (month < 1 || month > 12) {
      return false;
    }

    return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
  }

  payByCard(
    event: Event,
    cardholder: string,
    cardNumber: string,
    expiry: string,
    cvv: string,
  ): void {
    event.preventDefault();

    const membership = this.membership();

    if (
      !membership ||
      !this.session.isLoggedIn() ||
      this.paymentLoading() ||
      this.order()?.statusz === 'aktiv'
    ) {
      return;
    }

    this.paymentError.set('');

    const price = membership.priceHuf;

    if (price === null || price <= 0) {
      this.paymentError.set('Érvénytelen bérletár.');
      return;
    }

    const number = cardNumber.replace(/\s/g, '');

    // Kártyabirtokos ellenőrzése
    if (cardholder.trim().length < 2) {
      this.paymentError.set('Add meg a kártyabirtokos nevét.');
      return;
    }

    // Kártyaszám ellenőrzése
    if (!/^\d{16}$/.test(number)) {
      this.paymentError.set('A kártyaszám pontosan 16 számjegyből álljon.');
      return;
    }

    // Lejárati dátum ellenőrzése
    if (!this.isExpiryValid(expiry)) {
      this.paymentError.set('Érvénytelen lejárati dátum.');
      return;
    }

    // CVV ellenőrzése
    if (!/^\d{3}$/.test(cvv)) {
      this.paymentError.set('A CVV-kód pontosan 3 számjegyből álljon.');
      return;
    }

    // Kártyaadatok törlése az űrlapból
    const form = event.target as HTMLFormElement;
    form.reset();

    this.paymentLoading.set(true);

    // Rendelés létrehozása vagy folytatása
    this.membershipsService
      .orderMembership(membership.id, price)
      .pipe(
        // A rendelés létrehozása után fizetünk
        switchMap((order) => {
          this.order.set(order);

          if (order.ar !== price) {
            throw new Error('A korábbi rendelés összege eltér a megjelenített ártól.');
          }

          return this.membershipsService.payMembership(order.id);
        }),

        takeUntilDestroyed(this.destroyRef),

        finalize(() => this.paymentLoading.set(false)),
      )
      .subscribe({
        next: (updatedOrder) => {
          this.order.set(updatedOrder);
        },

        error: (error) => {
          if (error instanceof HttpErrorResponse) {
            this.paymentError.set(
              typeof error.error?.error === 'string'
                ? error.error.error
                : 'Nem sikerült feldolgozni a fizetést.',
            );
          } else {
            this.paymentError.set(
              error instanceof Error ? error.message : 'Váratlan hiba történt.',
            );
          }
        },
      });
  }
}
