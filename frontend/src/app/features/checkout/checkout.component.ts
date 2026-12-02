
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { MEMBERSHIPS } from '../../shared/data/memberships';
import { DemoSessionService } from '../../shared/services/demo-session.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './checkout.component.html'
})
export class CheckoutComponent {

  private readonly route = inject(ActivatedRoute);

  readonly session = inject(DemoSessionService);
  readonly demoFinished = signal(false);

  readonly membershipId = Number(
    this.route.snapshot.paramMap.get('id')
  );

  readonly membership = MEMBERSHIPS.find(
    item => item.id === this.membershipId
  );

  formatPrice(price: number | null): string {
    if (price === null) {
      return 'Ár egyeztetés alatt';
    }

    return new Intl.NumberFormat('hu-HU').format(price) + ' Ft';
  }

  finishDemo(): void {
    this.demoFinished.set(true);
  }
}
