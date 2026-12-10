import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { HomeComponent } from './home.component';
import { TrainersService } from '../../shared/services/trainers.service';

describe('HomeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        {
          provide: TrainersService,
          useValue: { getTrainers: () => of([]) }
        }
      ]
    }).compileComponents();
  });

  it('létrejön a főoldal', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('üres edzőlistával is befejezi a betöltést', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.trainersLoading()).toBe(false);
    expect(fixture.componentInstance.trainers()).toEqual([]);
  });
});
