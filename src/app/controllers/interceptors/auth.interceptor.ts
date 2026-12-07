import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../models/auth.service';
import { CartService } from '../../models/cart.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiBaseUrl)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const cart = inject(CartService);
  const router = inject(Router);

  const headers: Record<string, string> = {
    Accept: 'application/json'
  };

  if (MUTATING_METHODS.has(req.method.toUpperCase())) {
    headers['X-Violetta-Request'] = '1';
  }

  const token = auth.getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const cloned = req.clone({ setHeaders: headers });

  return next(cloned).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const isAuthEndpoint = req.url.includes('/auth/login') || req.url.includes('/auth/register') || req.url.includes('/auth/me');
        if (error.status === 401 && !isAuthEndpoint) {
          auth.handleSessionExpired();
          cart.reset();
          void router.navigate(['/login']);
        }
        if (error.status >= 500 || error.status === 0) {
          console.error('[HTTP Error]', { method: req.method, status: error.status, url: req.url });
        }
      }
      return throwError(() => error);
    })
  );
};
