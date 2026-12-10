import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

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

export interface MembershipOrder {
  id: number;
  user_id: number;
  berlet_id: number;
  berlet_nev: string;
  ar: number;
  idotartam: number;
  letrehozva: string;
  kezdet: string | null;
  lejarat: string | null;

  statusz:
    | 'fizetesre_var'
    | 'aktiv'
    | 'lejart'
    | 'lemondott';
}

export interface ActiveMembership {
  id: number;
  berlet_nev: string;
  kezdet: string;
  lejarat: string;
  statusz: string;
}

@Injectable({
  providedIn: 'root',
})
export class MembershipsService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/berletek`;

  private mapMembership(data: BackendMembership): Membership {
    const name = data.nev.trim();

    const numericPrice = data.ar === null || data.ar === '' ? NaN : Number(data.ar);

    const durationDays = Number(data.idotartam);

    const duration =
      Number.isSafeInteger(durationDays) && durationDays > 0 ? `${durationDays} nap` : null;

    return {
      id: Number(data.id),
      name,

      type: /bérlet/i.test(name) ? 'Bérlet' : /jegy|belépő|alkalmi/i.test(name) ? 'Jegy' : 'Bérlet',

      description: duration ? `Időtartam: ${duration}` : 'Az időtartam nincs megadva.',

      priceHuf: Number.isFinite(numericPrice) ? numericPrice : null,

      duration,
    };
  }

  getMemberships(): Observable<Membership[]> {
    return this.http.get<BackendMembership[]>(this.apiUrl).pipe(
      map((data) => {
        if (!Array.isArray(data)) {
          throw new Error('A bérletlista nem tömb.');
        }

        return data.map((item) => this.mapMembership(item));
      }),
    );
  }

  getMembership(id: number): Observable<Membership> {
    return this.http
      .get<BackendMembership>(`${this.apiUrl}/${id}`)
      .pipe(map((data) => this.mapMembership(data)));
  }

  getMyActiveMemberships(): Observable<ActiveMembership[]> {
    return this.http.get<ActiveMembership[]>(`${environment.apiUrl}/tagberletek/sajat`);
  }
  // Bérlet megrendelése
orderMembership(
  membershipId: number,
  expectedPrice: number
): Observable<MembershipOrder> {

  return this.http.post<MembershipOrder>(
    `${environment.apiUrl}/tagberletek/rendeles`,
    {
      berlet_id: membershipId,
      vart_ar: expectedPrice
    }
  );
}

payMembership(
  orderId: number
): Observable<MembershipOrder> {

  return this.http.post<MembershipOrder>(
    `${environment.apiUrl}/tagberletek/${orderId}/fizetes`,
    {}
  );
}

  // Saját rendelések lekérdezése
getMyOrders(): Observable<MembershipOrder[]> {

  return this.http.get<MembershipOrder[]>(
    `${environment.apiUrl}/tagberletek/rendelesek`
  );
}
}
