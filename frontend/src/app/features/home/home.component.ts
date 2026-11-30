
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface TrainerCard {
  id: number;
  firstName: string;
  lastName: string;
  image: string;
  description: string;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {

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
      lastName: 'Zejencz',
      image: '/assets/images/trainers/jani-edzo.jpg',
      description: 'Személyi edző'
    }
  ];

}
