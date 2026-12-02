
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import { RouterLink } from '@angular/router';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  TrainersService,
  TrainerCard
} from '../../shared/services/trainers.service';

interface ReviewCard {
  id: number;
  name: string;
  quote: string;
  rating: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {

  private readonly trainersService = inject(TrainersService);
  private readonly destroyRef = inject(DestroyRef);

  readonly trainers = signal<TrainerCard[]>([]);

  readonly trainersLoading = signal(true);

  onTrainerImageError(event: Event): void {
    const img = event.target as HTMLImageElement;

    const fallbackImage =
      '/assets/images/trainers/default-edzo.jpg';

    if (!img.src.endsWith(fallbackImage)) {
      img.src = fallbackImage;
    }
  }
  readonly trainersError = signal('');

  ngOnInit(): void {
    this.loadTrainers();
  }

  loadTrainers(): void {

    this.trainersLoading.set(true);
    this.trainersError.set('');

    this.trainersService
      .getTrainers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (data: TrainerCard[]) => {
          this.trainers.set(data);
          this.trainersLoading.set(false);
        },

        error: (error) => {
          console.error(
            'Hiba az edzők betöltésekor:',
            error
          );

          this.trainersError.set(
            'Nem sikerült betölteni az edzőket. Próbáld újra később!'
          );

          this.trainersLoading.set(false);
        }

      });
  }

  readonly reviews: ReviewCard[] = [
    {
      id: 1,
      name: 'Szilárd',
      quote: 'Jó érzés, hogy a saját napirendemhez igazíthatom az edzést. Itt könnyű megtalálni a ritmusomat.',
      rating: 5
    },
    {
      id: 2,
      name: 'Zalán',
      quote: 'A modern gépek és a kellemes környezet miatt mindig szívesen térek vissza egy újabb edzésre.',
      rating: 4
    },
    {
      id: 3,
      name: 'Levi',
      quote: 'Minden adott egy alapos edzéshez. Különösen tetszik a szabad súlyos részleg és a gépek választéka.',
      rating: 5
    },
    {
      id: 4,
      name: 'Máté',
      quote: 'Munka előtt vagy késő este is belefér az edzés. Itt könnyű megtalálni a saját ritmusomat.',
      rating: 3
    },
    {
      id: 5,
      name: 'Róbert',
      quote: 'Nagy a tömeg, így elhúzódik az edzés.',
      rating: 1
    }
  ];

  readonly activeReview = signal(0);
  readonly orderedReviews = computed(() => {

    const index = this.activeReview();

    return [
      ...this.reviews.slice(index),
      ...this.reviews.slice(0, index)
    ];

  });

  nextReview(): void {

    this.activeReview.update(
      index => (index + 1) % this.reviews.length
    );
  }

  previousReview(): void {

    this.activeReview.update(
      index =>
        (index - 1 + this.reviews.length) %
        this.reviews.length
    );
  }
}
