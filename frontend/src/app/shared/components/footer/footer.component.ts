import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface FooterLink {
  label: string;
  path: string | null;
}

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css'
})
export class FooterComponent {

  readonly currentYear = new Date().getFullYear();

  readonly navigationItems: FooterLink[] = [
    {
      label: 'Bemutatkozás',
      path: '/bemutatkozas'
    },
    {
      label: 'Árak',
      path: '/arak'
    },
    {
      label: 'Edzőink',
      path: '/edzoink'
    },
    {
      label: 'Galéria',
      path: '/galeria'
    },
    {
      label: 'Házirend',
      path: null
    },
    {
      label: 'Kapcsolat',
      path: '/kapcsolat'
    }
  ];

}
