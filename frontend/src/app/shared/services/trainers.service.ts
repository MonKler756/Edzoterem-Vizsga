
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

interface BackendTrainer {
  id: number;
  nev: string;
  email?: string | null;
  telefonszam?: string | number | null;
  specializacio?: string | null;
  leiras?: string | null;
}

export interface TrainerCard {
  id: number;
  firstName: string;
  lastName: string;
  image: string;
  description: string;
  bio: string | null;
  email: string | null;
  phone: string | null;
  phoneHref: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class TrainersService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    'http://localhost:3000/api/edzok';

  private getTrainerImage(name: string): string {

    const fileName = name
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    return `/assets/images/trainers/${fileName}-edzo.jpg`;
  }

  getTrainers(): Observable<TrainerCard[]> {

    return this.http
      .get<BackendTrainer[]>(this.apiUrl)
      .pipe(
        map(edzok =>
          edzok.map(edzo => {

            const fullName = edzo.nev.trim();
            const nameParts = fullName.split(/\s+/);

            const lastName = nameParts.shift() ?? '';
            const firstName = nameParts.join(' ');

            const email =
              edzo.email?.trim() || null;

            const phone = edzo.telefonszam != null
              ? String(edzo.telefonszam).trim()
              : null;

            return {
              id: edzo.id,
              firstName,
              lastName,

              image: this.getTrainerImage(fullName),

              description:
                edzo.specializacio?.trim() ||
                'Személyi edző',

              bio: edzo.leiras?.trim() || null,

              email,
              phone,

              phoneHref: phone
                ? 'tel:' + phone.replace(/[^\d+]/g, '')
                : null
            };

          })
        )
      );
  }
}
