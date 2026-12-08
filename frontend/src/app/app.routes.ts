import { Routes } from '@angular/router';
import { authGuard } from './shared/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home.component')
        .then(m => m.HomeComponent)
  },
  {
    path: 'bemutatkozas',
    loadComponent: () =>
      import('./features/about/about.component')
        .then(m => m.AboutComponent)
  },
  {
    path: 'arak',
    loadComponent: () =>
      import('./features/pricing/pricing.component')
        .then(m => m.PricingComponent)
  },
  {
    path: 'kapcsolat',
    loadComponent: () =>
      import('./features/contact/contact.component')
        .then(m => m.ContactComponent)
  },
  {
    path: 'belepes',
    loadComponent: () =>
      import('./features/auth/auth.component')
        .then(m => m.AuthComponent)
  },
  {
    path: 'vasarlas/:id',
    loadComponent: () =>
      import('./features/checkout/checkout.component')
        .then(m => m.CheckoutComponent)
  },
  {
    path: 'profil',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/profile.component')
        .then(m => m.ProfileComponent)
  },
  {
    path: 'edzoink',
    loadComponent: () =>
      import('./features/trainers/trainers')
        .then(m => m.TrainersComponent)
  },
  {
    path: 'galeria',
    loadComponent: () =>
      import('./features/gallery/gallery')
        .then(m => m.GalleryComponent)
  },
  {
    path: 'idopontfoglalas',
    loadComponent: () =>
      import('./features/booking/booking')
        .then(m => m.BookingComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
