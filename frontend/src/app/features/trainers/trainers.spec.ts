import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { TrainersComponent } from './trainers';
import { TrainersService } from '../../shared/services/trainers.service';

describe('TrainersComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrainersComponent],
      providers: [
        provideRouter([]),
        {
          provide: TrainersService,
          useValue: { getTrainers: () => of([]) }
        }
      ]
    }).compileComponents();
  });

  it('létrejön az edzők oldala', () => {
    const fixture = TestBed.createComponent(TrainersComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('kezeli az üres edzőlistát', () => {
    const fixture = TestBed.createComponent(TrainersComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.componentInstance.trainers()).toEqual([]);
  });
});
