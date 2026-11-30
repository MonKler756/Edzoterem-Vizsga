
import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {

  // Mobilmenü állapota
  menuOpen = signal(false);

  // Navigációs menüpontok
  navItems = [
    { label: 'Bemutatkozás', path: '/bemutatkozas', ready: true },
    { label: 'Árak', path: '/arak', ready: true },
    { label: 'Edzőink', path: '/edzoink', ready: false },
    { label: 'Galéria', path: '/galeria', ready: false },
    { label: 'Házirend', path: '/hazirend', ready: false },
    { label: 'Kapcsolat', path: '/kapcsolat', ready: true }
  ];

  // Mobilmenü megnyitása / bezárása
  toggleMenu(): void {
    this.menuOpen.update(value => !value);
  }

  // Mobilmenü bezárása
  closeMenu(): void {
    this.menuOpen.set(false);
  }
}
