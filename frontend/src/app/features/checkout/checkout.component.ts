
import {
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  Membership,
  MembershipsService
} from '../../shared/services/memberships.service';

import { DemoSessionService } from '../../shared/services/demo-session.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './checkout.component.html'
})
export class CheckoutComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly membershipsService = inject(MembershipsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly session = inject(DemoSessionService);

  readonly membership = signal<Membership | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  readonly demoFinished = signal(false);

  ngOnInit(): void {

    const id = Number(
      this.route.snapshot.paramMap.get('id')
    );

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
              : 'Nem sikerült betölteni a bérlet adatait.'
          );

          this.loading.set(false);
        }
      });
  }

  formatPrice(price: number | null): string {

    if (price === null) {
      return 'Ár nincs megadva';
    }

    return new Intl.NumberFormat('hu-HU').format(price) + ' Ft';
  }

  finishDemo(): void {
    this.demoFinished.set(true);
  }
}
