
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

interface BackendMembership {
  id: number;
  nev: string;
  ar: number | string | null;
  idotartam: number | string | null;
}

export interface Membership {
  id: number;
  name: string;
  type: string;
  description: string;
  priceHuf: number | null;
  duration: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class MembershipsService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    'http://localhost:3000/api/berletek';

  private mapMembership(data: BackendMembership): Membership {

    const name = data.nev.trim();

    const numericPrice =
      data.ar === null || data.ar === ''
        ? NaN
        : Number(data.ar);

    const duration =
      data.idotartam === null || data.idotartam === undefined
        ? null
        : String(data.idotartam);

    return {
      id: Number(data.id),
      name,

      type: /alkalmi|jegy/i.test(name)
        ? 'Jegy'
        : 'Bérlet',

      description: duration
        ? `Időtartam: ${duration}`
        : 'Az időtartam nincs megadva.',

      priceHuf: Number.isFinite(numericPrice)
        ? numericPrice
        : null,

      duration
    };
  }

  getMemberships(): Observable<Membership[]> {

    return this.http
      .get<BackendMembership[]>(this.apiUrl)
      .pipe(
        map(data => {
          if (!Array.isArray(data)) {
            throw new Error('A bérletlista nem tömb.');
          }

          return data.map(item => this.mapMembership(item));
        })
      );
  }

  getMembership(id: number): Observable<Membership> {

    return this.http
      .get<BackendMembership>(`${this.apiUrl}/${id}`)
      .pipe(
        map(data => this.mapMembership(data))
      );
  }
}
