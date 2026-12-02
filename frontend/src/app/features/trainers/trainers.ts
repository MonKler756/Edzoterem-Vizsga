import {
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  TrainersService,
  TrainerCard
} from '../../shared/services/trainers.service';

@Component({
  selector: 'app-trainers',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './trainers.html',
  styleUrl: './trainers.css'
})
export class TrainersComponent implements OnInit {

  private readonly trainersService = inject(TrainersService);
  private readonly destroyRef = inject(DestroyRef);

  readonly trainers = signal<TrainerCard[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadTrainers();
  }

  loadTrainers(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.trainersService
      .getTrainers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.trainers.set(data);
          this.loading.set(false);
        },
        error: (error) => {
          console.error('Edzők betöltési hiba:', error);

          this.errorMessage.set(
            'Nem sikerült betölteni az edzőket.'
          );

          this.loading.set(false);
        }
      });
  }

  onTrainerImageError(event: Event): void {
    const img = event.target as HTMLImageElement;

    const fallback =
      '/assets/images/trainers/default-edzo.jpg';

    if (!img.src.endsWith(fallback)) {
      img.src = fallback;
    }
  }
}