import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { PricingComponent } from './pricing.component';
import { MembershipsService } from '../../shared/services/memberships.service';
import type { Membership } from '../../shared/services/memberships.service';

describe('PricingComponent', () => {
  let memberships$: Subject<Membership[]>;

  beforeEach(async () => {
    memberships$ = new Subject<Membership[]>();

    await TestBed.configureTestingModule({
      imports: [PricingComponent],
      providers: [
        provideRouter([]),
        {
          provide: MembershipsService,
          useValue: { getMemberships: () => memberships$.asObservable() }
        }
      ]
    }).compileComponents();
  });

  it('létrejön az árak oldala', () => {
    const fixture = TestBed.createComponent(PricingComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('üres bérletlista esetén megjeleníti az üres állapotot', () => {
    const fixture = TestBed.createComponent(PricingComponent);
    fixture.detectChanges();

    memberships$.next([]);
    fixture.detectChanges();

    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.componentInstance.memberships()).toEqual([]);
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Jelenleg nincs elérhető bérlet');
  });
});
