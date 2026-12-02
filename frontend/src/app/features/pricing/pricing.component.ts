import {
  Component,
  ElementRef,
  afterNextRender,
  signal,
  viewChild
} from '@angular/core';
import { RouterLink } from '@angular/router';

interface Membership {
  id: number;
  name: string;
  type: string;
  description: string;
  priceHuf: number | null;
}

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './pricing.component.html',
  styleUrl: './pricing.component.css'
})
export class PricingComponent {

  readonly memberships: Membership[] = [
    {
      id: 1,
      name: 'Alkalmi belépő',
      type: 'Jegy',
      description: 'Azoknak, akik egy-egy alkalommal szeretnének edzeni.',
      priceHuf: 2500
    },
    {
      id: 2,
      name: '10 alkalmas bérlet',
      type: 'Bérlet',
      description: 'Azoknak, akik több alkalmat terveznek.',
      priceHuf: 18000
    },
    {
      id: 3,
      name: 'Havi korlátlan felnőtt bérlet',
      type: 'Bérlet',
      description: 'Azoknak, akik rendszeresen szeretnének edzeni.',
      priceHuf: 15000
    },
    {
      id: 4,
      name: 'Havi korlátlan diák bérlet',
      type: 'Bérlet',
      description: 'Azoknak, akik rendszeresen szeretnének edzeni.',
      priceHuf: 12000
    },
    {
      id: 5,
      name: 'Havi korlátlan Nyugdíjas bérlet',
      type: 'Bérlet',
      description: 'Azoknak, akik rendszeresen szeretnének edzeni.',
      priceHuf: 9500
    }
  ];


  readonly membershipSlider =
    viewChild<ElementRef<HTMLDivElement>>('membershipSlider');

  readonly currentSlide = signal(1);
  readonly totalSlides = signal(1);

  readonly canGoPrevious = signal(false);
  readonly canGoNext = signal(false);

  constructor() {
    afterNextRender({
      read: () => this.updateSliderState()
    });
  }

  slideMembership(direction: -1 | 1): void {
    const slider = this.membershipSlider()?.nativeElement;
    const card = slider?.querySelector<HTMLElement>(
      '[data-membership-card]'
    );

    if (!slider || !card) return;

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

    if (!slider || !card) return;

    const gap = parseFloat(getComputedStyle(slider).gap) || 0;
    const step = card.getBoundingClientRect().width + gap;

    const visibleCards = Math.max(
      1,
      Math.round((slider.clientWidth + gap) / step)
    );

    const total = Math.max(
      1,
      this.memberships.length - visibleCards + 1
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

  formatPrice(price: number | null): string {
    if (price === null) {
      return 'Ár egyeztetés alatt';
    }

    return new Intl.NumberFormat('hu-HU').format(price) + ' Ft';
  }
}