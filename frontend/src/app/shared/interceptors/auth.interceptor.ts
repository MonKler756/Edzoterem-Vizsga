
import { inject } from '@angular/core';

import {
  HttpInterceptorFn
} from '@angular/common/http';

import {
  AuthService
} from '../services/auth.service';

import {
  environment
} from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (
  request,
  next
) => {

  const isOurApi = request.url.startsWith(
    `${environment.apiUrl}/`
  );

  if (!isOurApi) {
    return next(request);
  }

  const publicAuthEndpoint =
    request.url ===
      `${environment.apiUrl}/auth/regisztracio` ||
    request.url ===
      `${environment.apiUrl}/auth/bejelentkezes`;

  if (publicAuthEndpoint) {
    return next(request);
  }

  const auth = inject(AuthService);
  const token = auth.getToken();

  if (!token) {
    return next(request);
  }

  const authenticatedRequest = request.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(authenticatedRequest);
};
