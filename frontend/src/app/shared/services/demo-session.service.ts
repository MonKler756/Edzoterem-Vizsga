
import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class DemoSessionService {

  readonly displayName = signal<string | null>(null);
  readonly email = signal<string | null>(null);

  enter(name: string, email: string): void {
    this.displayName.set(name);
    this.email.set(email);
  }

  logout(): void {
    this.displayName.set(null);
    this.email.set(null);
  }
}
