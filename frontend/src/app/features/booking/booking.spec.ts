import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { BookingComponent } from './booking';
import { TrainersService } from '../../shared/services/trainers.service';

describe('BookingComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookingComponent],
      providers: [
        provideRouter([]),
        {
          provide: TrainersService,
          useValue: { getTrainers: () => of([]) }
        }
      ]
    }).compileComponents();
  });

  it('létrejön a foglalási komponens backend nélkül', () => {
    const fixture = TestBed.createComponent(BookingComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.componentInstance.loading()).toBe(false);
  });

  it('nem enged múltbeli dátumot kiválasztani', () => {
    const component = TestBed.createComponent(BookingComponent).componentInstance;
    component.selectDate('2000-01-01');
    expect(component.selectedDate()).toBe('');
  });

  it('edző és időpont nélkül nem enged foglalási előnézetet', () => {
    const fixture = TestBed.createComponent(BookingComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.showPreview();
    expect(component.previewVisible()).toBe(false);
  });
});
