
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  TrainersService,
  TrainerCard
} from '../../shared/services/trainers.service';

type BookingDuration = 30 | 60 | 90;

interface CalendarDay {
  iso: string;
  weekday: string;
  dayNumber: number;
  isToday: boolean;
  isPast: boolean;
}

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './booking.html',
  styleUrl: './booking.css'
})
export class BookingComponent implements OnInit {

  private readonly trainersService = inject(TrainersService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly trainers = signal<TrainerCard[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  readonly selectedTrainerId = signal<number | null>(null);

  readonly selectedTrainer = computed(() =>
    this.trainers().find(
      trainer => trainer.id === this.selectedTrainerId()
    ) ?? null
  );

  readonly today = this.toLocalIso(new Date());

  readonly weekStart = signal(
    this.getMonday(this.today)
  );

  readonly selectedDate = signal('');

  readonly weekDays = computed<CalendarDay[]>(() => {

    const monday = this.fromLocalIso(this.weekStart());

    return Array.from({ length: 7 }, (_, index) => {

      const date = new Date(monday);
      date.setDate(monday.getDate() + index);

      const iso = this.toLocalIso(date);

      return {
        iso,

        weekday: new Intl.DateTimeFormat('hu-HU', {
          weekday: 'short'
        }).format(date),

        dayNumber: date.getDate(),
        isToday: iso === this.today,
        isPast: iso < this.today
      };
    });
  });

  readonly weekLabel = computed(() => {

    const days = this.weekDays();

    const formatter = new Intl.DateTimeFormat('hu-HU', {
      month: 'short',
      day: 'numeric'
    });

    return (
      formatter.format(this.fromLocalIso(days[0].iso)) +
      ' – ' +
      formatter.format(this.fromLocalIso(days[6].iso))
    );
  });

  readonly canGoPreviousWeek = computed(
    () => this.weekStart() > this.getMonday(this.today)
  );

  readonly selectedDateLabel = computed(() => {

    const iso = this.selectedDate();

    if (!iso) {
      return '';
    }

    return new Intl.DateTimeFormat('hu-HU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    }).format(this.fromLocalIso(iso));
  });

  readonly durationOptions: BookingDuration[] = [
    30, 60, 90
  ];

  readonly selectedDuration =
    signal<BookingDuration>(60);

  readonly selectedTime = signal('');

  readonly timeSlots = computed(() => {

    const date = this.selectedDate();

    if (!date || date < this.today) {
      return [];
    }

    const duration = this.selectedDuration();
    const now = new Date();

    const isToday = date === this.toLocalIso(now);

    const currentMinutes =
      now.getHours() * 60 + now.getMinutes();

    const times: string[] = [];

    for (
      let start = 6 * 60;
      start + duration <= 21 * 60;
      start += 30
    ) {

      if (isToday && start <= currentMinutes) {
        continue;
      }

      times.push(this.minutesToTime(start));
    }

    return times;
  });

  readonly selectedEndTime = computed(() => {

    const start = this.selectedTime();

    if (!start) {
      return '';
    }

    const [hours, minutes] = start.split(':').map(Number);

    const endMinutes =
      hours * 60 + minutes + this.selectedDuration();

    return this.minutesToTime(endMinutes);
  });

  readonly submitted = signal(false);
  readonly previewVisible = signal(false);

  readonly canPreview = computed(() => {

    return (
      this.selectedTrainer() !== null &&
      this.selectedDate() >= this.today &&
      this.selectedDate() !== '' &&
      this.selectedTime() !== '' &&
      this.timeSlots().includes(this.selectedTime())
    );
  });


  ngOnInit(): void {

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {

        const rawId = params.get('edzo');
        const id = rawId ? Number(rawId) : null;

        this.selectedTrainerId.set(
          id !== null &&
            Number.isInteger(id) &&
            id > 0
            ? id
            : null
        );

        this.resetPreview();
      });

    this.loadTrainers();
  }

  loadTrainers(): void {

    this.loading.set(true);
    this.errorMessage.set('');

    this.trainersService
      .getTrainers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: data => {
          this.trainers.set(data);
          this.loading.set(false);
        },

        error: error => {
          console.error('Edzők betöltési hiba:', error);

          this.errorMessage.set(
            'Nem sikerült betölteni az edzőket.'
          );

          this.loading.set(false);
        }

      });
  }

  private toLocalIso(date: Date): string {

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private fromLocalIso(iso: string): Date {

    const [year, month, day] = iso.split('-').map(Number);

    return new Date(year, month - 1, day);
  }

  private getMonday(iso: string): string {

    const date = this.fromLocalIso(iso);

    const weekday = (date.getDay() + 6) % 7;

    date.setDate(date.getDate() - weekday);

    return this.toLocalIso(date);
  }

  private minutesToTime(minutes: number): string {

    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return (
      String(hours).padStart(2, '0') +
      ':' +
      String(mins).padStart(2, '0')
    );
  }

  private resetPreview(): void {
    this.submitted.set(false);
    this.previewVisible.set(false);
  }

  onTrainerChange(id: number | null): void {

    this.selectedTrainerId.set(
      id === null ? null : Number(id)
    );

    this.resetPreview();
  }

  changeWeek(direction: -1 | 1): void {

    const date = this.fromLocalIso(this.weekStart());

    date.setDate(date.getDate() + direction * 7);

    const nextWeek = this.toLocalIso(date);

    if (nextWeek < this.getMonday(this.today)) {
      return;
    }

    this.weekStart.set(nextWeek);

    this.selectedDate.set('');
    this.selectedTime.set('');

    this.resetPreview();
  }

  selectDate(iso: string): void {

    if (iso < this.today) {
      return;
    }

    this.selectedDate.set(iso);
    this.selectedTime.set('');

    this.resetPreview();
  }

  selectDuration(duration: BookingDuration): void {

    if (this.selectedDuration() === duration) {
      return;
    }

    this.selectedDuration.set(duration);

    this.selectedTime.set('');

    this.resetPreview();
  }

  selectTime(time: string): void {

    if (!this.timeSlots().includes(time)) {
      return;
    }

    this.selectedTime.set(time);

    this.resetPreview();
  }

  showPreview(): void {

    this.submitted.set(true);
    this.previewVisible.set(false);

    if (!this.canPreview()) {
      return;
    }

    this.previewVisible.set(true);
  }

  onTrainerImageError(event: Event): void {

    const img = event.target as HTMLImageElement;

    const fallback =
      '/assets/images/trainers/default-edzo.jpg';

    if (!img.src.endsWith(fallback)) {
      img.src = fallback;
    } else {
      img.style.display = 'none';
    }
  }

  onTrainerImageLoad(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'block';
  }
}
