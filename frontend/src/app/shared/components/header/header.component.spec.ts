import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HeaderComponent } from './header.component';
import { AuthService } from '../../services/auth.service';

describe('HeaderComponent', () => {
  let authMock: {
    displayName: ReturnType<typeof signal<string | null>>;
    isLoggedIn: ReturnType<typeof signal<boolean>>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authMock = {
      displayName: signal<string | null>('Teszt Elek'),
      isLoggedIn: signal(true),
      logout: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authMock }
      ]
    }).compileComponents();
  });

  it('létrejön a fejléc', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('bejelentkezve láthatók a kijelentkezés ikonok', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const buttons = element.querySelectorAll('button[aria-label="Kijelentkezés"]');
    expect(buttons.length).toBe(2); // asztali és mobil
  });

  it('a kijelentkezés törli a munkamenetet és a főoldalra navigál', () => {
    const router = TestBed.inject(Router);
    const navigation = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();

    fixture.componentInstance.menuOpen.set(true);
    fixture.componentInstance.logout();

    expect(authMock.logout).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.menuOpen()).toBe(false);
    expect(navigation).toHaveBeenCalledWith('/');
  });

  it('kijelentkezett állapotban nem jelenít meg kijelentkezés ikont', () => {
    authMock.displayName.set(null);
    authMock.isLoggedIn.set(false);
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('button[aria-label="Kijelentkezés"]')).toBeNull();
  });
});
