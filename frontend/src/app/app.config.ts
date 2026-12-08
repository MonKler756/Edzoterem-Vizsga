import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners
} from '@angular/core';

import {
  provideRouter,
  withInMemoryScrolling
} from '@angular/router';

import {
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';

import { routes } from './app.routes';

import {
  AuthService
} from './shared/services/auth.service';

import {
  authInterceptor
} from './shared/interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [

    provideBrowserGlobalErrorListeners(),

    provideHttpClient(
      withInterceptors([authInterceptor])
    ),

    // Frissítéskor a JWT alapján ellenőrizzük
    // a felhasználói munkamenetet.
    provideAppInitializer(() =>
      inject(AuthService).restoreSession()
    ),

    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'top'
      })
    )

  ]
};
