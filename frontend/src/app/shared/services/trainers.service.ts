import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

interface BackendTrainer {
  id: number;
  nev: string;
  email?: string | null;
  telefonszam?: string | null;
  specializacio?: string | null;
}

export interface TrainerCard {
  id: number;
  firstName: string;
  lastName: string;
  image: string;
  description: string;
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

      .replace(/á/g, 'a')
      .replace(/é/g, 'e')
      .replace(/í/g, 'i')
      .replace(/ó|ö|ő/g, 'o')
      .replace(/ú|ü|ű/g, 'u')

      .replace(/\s+/g, '-')

      .replace(/[^a-z0-9-]/g, '');

    return `/assets/images/trainers/${fileName}-edzo.jpg`;
  }

  getTrainers(): Observable<TrainerCard[]> {

    return this.http
      .get<BackendTrainer[]>(this.apiUrl)
      .pipe(
        map(edzok =>
          edzok.map(edzo => {

            const nameParts = edzo.nev.trim().split(/\s+/);

            const lastName = nameParts.shift() ?? '';
            const firstName = nameParts.join(' ');

            return {
              id: edzo.id,
              firstName,
              lastName,
              image: this.getTrainerImage(edzo.nev),
              description:
                edzo.specializacio?.trim() || 'Személyi edző'
            };

          })
        )
      );
  }
}
