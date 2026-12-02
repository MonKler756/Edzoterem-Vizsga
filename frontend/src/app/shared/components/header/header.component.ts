
import { Component, inject, signal } from '@angular/core';
import { DemoSessionService } from '../../services/demo-session.service';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {

  readonly session = inject(DemoSessionService);

  menuOpen = signal(false);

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
