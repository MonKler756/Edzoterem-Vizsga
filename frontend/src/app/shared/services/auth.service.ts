
import {
  Injectable,
  computed,
  inject,
  signal
} from '@angular/core';

import {
  HttpClient
} from '@angular/common/http';

import {
  Observable,
  catchError,
  map,
  of,
  tap
} from 'rxjs';

import {
  environment
} from '../../../environments/environment';

export interface AuthUser {
  id: number;
  nev: string;
  email: string;
  kor?: number;
  szerepkor?: string;
}

export interface RegisterRequest {
  nev: string;
  email: string;
  jelszo: string;
  kor: number;
}

export interface LoginRequest {
  email: string;
  jelszo: string;
}

interface AuthResponse {
  message?: string;
  felhasznalo: AuthUser;
  token: string;
}

interface ProfileUpdateResponse {
  message: string;
  felhasznalo: AuthUser;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/auth`;

  private readonly storageKey =
    'sportmadness_access_token';

  private readonly accessToken = signal<string | null>(
    this.readStoredToken()
  );

  readonly currentUser = signal<AuthUser | null>(null);

  readonly isLoggedIn = computed(() =>
    this.currentUser() !== null &&
    this.accessToken() !== null
  );

  readonly displayName = computed(() =>
    this.currentUser()?.nev ?? null
  );

  readonly email = computed(() =>
    this.currentUser()?.email ?? null
  );

  private readStoredToken(): string | null {
    try {
      if (typeof sessionStorage === 'undefined') {
        return null;
      }

      return sessionStorage.getItem(this.storageKey);
    } catch {
      return null;
    }
  }

  getToken(): string | null {
    return this.accessToken();
  }

  private saveSession(response: AuthResponse): void {

    if (!response.token || !response.felhasznalo) {
      throw new Error(
        'Hiányos hitelesítési válasz érkezett.'
      );
    }

    this.accessToken.set(response.token);
    this.currentUser.set(response.felhasznalo);

    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(
          this.storageKey,
          response.token
        );
      }
    } catch {
    }
  }

  register(data: RegisterRequest): Observable<AuthUser> {

    return this.http.post<AuthResponse>(
      `${this.apiUrl}/regisztracio`,
      data
    ).pipe(
      tap(response => this.saveSession(response)),
      map(response => response.felhasznalo)
    );
  }

  login(data: LoginRequest): Observable<AuthUser> {

    return this.http.post<AuthResponse>(
      `${this.apiUrl}/bejelentkezes`,
      data
    ).pipe(
      tap(response => this.saveSession(response)),
      map(response => response.felhasznalo)
    );
  }

  restoreSession(): Observable<void> {

    if (!this.accessToken()) {
      return of(undefined);
    }

    return this.http.get<AuthUser>(
      `${this.apiUrl}/profil`
    ).pipe(

      tap(user => {
        this.currentUser.set(user);
      }),

      map(() => undefined),

      catchError(() => {
        this.logout();
        return of(undefined);
      })

    );
  }


  // ==========================================
  // NÉV MÓDOSÍTÁSA
  // ==========================================

  updateName(nev: string): Observable<AuthUser> {
    return this.http.put<ProfileUpdateResponse>(
      `${this.apiUrl}/profil`,
      { nev }
    ).pipe(
      map(response => response.felhasznalo),

      tap(user => {
        // A fejléc és profil azonnal frissül.
        this.currentUser.set(user);
      })
    );
  }

  // ==========================================
  // JELSZÓ MÓDOSÍTÁSA
  // ==========================================

  changePassword(
    jelenlegiJelszo: string,
    ujJelszo: string
  ): Observable<void> {
    return this.http.put<ProfileUpdateResponse>(
      `${this.apiUrl}/profil`,
      {
        jelenlegiJelszo,
        jelszo: ujJelszo
      }
    ).pipe(
      map(() => undefined)
    );
  }



  logout(): void {

    this.currentUser.set(null);
    this.accessToken.set(null);

    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(this.storageKey);
      }
    } catch {
    }
  }
}
