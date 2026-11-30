import { Routes } from '@angular/router';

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
    path: '**',
    redirectTo: ''
  }
];
