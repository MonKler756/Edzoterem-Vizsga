
import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  // Mobilmenü állapota
  menuOpen = signal(false);

  // A már meglévő oldalak aktívak.
  // A többit később kapcsoljuk be.
  navItems = [
    { label: 'Bemutatkozás', path: '/bemutatkozas', ready: true },
    { label: 'Árak', path: '/arak', ready: true },
    { label: 'Edzőink', path: '/edzoink', ready: false },
    { label: 'Galéria', path: '/galeria', ready: false },
    { label: 'Házirend', path: '/hazirend', ready: false },
    { label: 'Kapcsolat', path: '/kapcsolat', ready: true }
  ];

  toggleMenu(): void {
    this.menuOpen.update(value => !value);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }
}
