
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {

  readonly session = inject(AuthService);
  private readonly router = inject(Router);

  menuOpen = signal(false);

  navItems = [
    { label: 'Bemutatkozás', path: '/bemutatkozas', ready: true },
    { label: 'Árak', path: '/arak', ready: true },
    { label: 'Edzőink', path: '/edzoink', ready: true },
    { label: 'Galéria', path: '/galeria', ready: true },
    { label: 'Házirend', path: '/hazirend', ready: false },
    { label: 'Kapcsolat', path: '/kapcsolat', ready: true }
  ];

  toggleMenu(): void {
    this.menuOpen.update(value => !value);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  logout(): void {
    this.session.logout();
    this.closeMenu();
    void this.router.navigateByUrl('/');
  }
}