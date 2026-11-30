
import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface TrainerCard {
  id: number;
  firstName: string;
  lastName: string;
  image: string;
  description: string;
}

interface ReviewCard {
  id: number;
  name: string;
  quote: string;
  rating: number;
}


@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {


readonly reviews: ReviewCard[] = [
  {
    id: 1,
    name: 'Szilárd',
    quote: 'Jó érzés, hogy a saját napirendemhez igazíthatom az edzést. Itt könnyű megtalálni a ritmusomat.',
    rating: 5
  },
  {
    id: 2,
    name: 'Zalán',
    quote: 'A modern gépek és a kellemes környezet miatt mindig szívesen térek vissza egy újabb edzésre.',
    rating: 4
  },
  {
    id: 3,
    name: 'Levi',
    quote: 'Minden adott egy alapos edzéshez. Különösen tetszik a szabad súlyos részleg és a gépek választéka.',
    rating: 5
  },
  {
    id: 4,
    name: 'Máté',
    quote: 'Munka előtt vagy késő este is belefér az edzés. Itt könnyű megtalálni a saját ritmusomat.',
    rating: 3
  },
  {
    id: 5,
    name: 'Róbert',
    quote: 'Nagy a tömeg, így elhúzódik az edzés.',
    rating: 1
  }
];

readonly activeReview = signal(0);

readonly orderedReviews = computed(() => {
  const index = this.activeReview();

  return [
    ...this.reviews.slice(index),
    ...this.reviews.slice(0, index)
  ];
});

nextReview(): void {
  this.activeReview.update(
    index => (index + 1) % this.reviews.length
  );
}

previousReview(): void {
  this.activeReview.update(
    index => (index - 1 + this.reviews.length) % this.reviews.length
  );
}


  readonly trainers: TrainerCard[] = [
    {
      id: 1,
      firstName: 'Ákos',
      lastName: 'Takács',
      image: '/assets/images/trainers/akos-edzo.jpg',
      description: 'Személyi edző'
    },
    {
      id: 2,
      firstName: 'Péter',
      lastName: 'Barna',
      image: '/assets/images/trainers/peti-edzo.jpg',
      description: 'Személyi edző'
    },
    {
      id: 3,
      firstName: 'Andrea',
      lastName: 'Sörös',
      image: '/assets/images/trainers/andi-edzo.jpg',
      description: 'Személyi edző'
    },
    {
      id: 4,
      firstName: 'János',
      lastName: 'Zelencz',
      image: '/assets/images/trainers/jani-edzo.jpg',
      description: 'Személyi edző'
    }
  ];

  

}
