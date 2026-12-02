
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  inject,
  signal,
  viewChild
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  Membership,
  MembershipsService
} from '../../shared/services/memberships.service';

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './pricing.component.html',
  styleUrl: './pricing.component.css'
})
export class PricingComponent implements OnInit {

  private readonly membershipsService = inject(MembershipsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  // ==========================================
  // BÉRLETEK – BACKEND API
  // ==========================================

  readonly memberships = signal<Membership[]>([]);

  readonly loading = signal(true);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadMemberships();
  }

  loadMemberships(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.membershipsService
      .getMemberships()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.memberships.set(data);
          this.loading.set(false);

          // Megvárjuk a kártyák megjelenítését,
          // mielőtt megmérjük a slider méretét.
          this.cdr.detectChanges();

          const slider = this.membershipSlider()?.nativeElement;

          if (slider) {
            slider.scrollLeft = 0;
          }

          this.updateSliderState();
        },

        error: (error) => {
          console.error('Bérletek lekérési hiba:', error);

          this.errorMessage.set(
            'Nem sikerült betölteni a bérleteket.'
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

  // ==========================================
  // BÉRLETEK SLIDER
  // ==========================================

  readonly membershipSlider =
    viewChild<ElementRef<HTMLDivElement>>('membershipSlider');

  readonly currentSlide = signal(1);
  readonly totalSlides = signal(1);

  readonly canGoPrevious = signal(false);
  readonly canGoNext = signal(false);

  slideMembership(direction: -1 | 1): void {
    const slider = this.membershipSlider()?.nativeElement;
    const card = slider?.querySelector<HTMLElement>(
      '[data-membership-card]'
    );

    if (!slider || !card) {
      return;
    }

    const gap = parseFloat(getComputedStyle(slider).gap) || 0;
    const step = card.getBoundingClientRect().width + gap;

    const currentIndex = Math.round(slider.scrollLeft / step);
    const targetIndex = currentIndex + direction;

    const maxScroll = slider.scrollWidth - slider.clientWidth;

    slider.scrollTo({
      left: Math.max(0, Math.min(targetIndex * step, maxScroll)),
      behavior: 'smooth'
    });
  }

  updateSliderState(): void {
    const slider = this.membershipSlider()?.nativeElement;
    const card = slider?.querySelector<HTMLElement>(
      '[data-membership-card]'
    );

    if (!slider || !card) {
      this.currentSlide.set(1);
      this.totalSlides.set(1);
      this.canGoPrevious.set(false);
      this.canGoNext.set(false);
      return;
    }

    const gap = parseFloat(getComputedStyle(slider).gap) || 0;
    const step = card.getBoundingClientRect().width + gap;

    if (step <= 0) {
      return;
    }

    const visibleCards = Math.max(
      1,
      Math.round((slider.clientWidth + gap) / step)
    );

    const total = Math.max(
      1,
      this.memberships().length - visibleCards + 1
    );

    const current = Math.max(
      1,
      Math.min(
        total,
        Math.round(slider.scrollLeft / step) + 1
      )
    );

    this.currentSlide.set(current);
    this.totalSlides.set(total);

    this.canGoPrevious.set(slider.scrollLeft > 1);

    this.canGoNext.set(
      slider.scrollLeft + slider.clientWidth <
      slider.scrollWidth - 1
    );
  }
}
