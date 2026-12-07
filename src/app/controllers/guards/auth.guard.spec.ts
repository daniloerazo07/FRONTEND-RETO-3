import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from '../../models/auth.service';
import { authGuard, roleGuard } from './auth.guard';

describe('authGuard & roleGuard', () => {
  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = { url: '/admin' } as RouterStateSnapshot;

  it('redirige a /login si el usuario no está autenticado', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { isAuthenticated: () => false, hasRole: () => false }
        }
      ]
    });

    const result = TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState));
    const router = TestBed.inject(Router);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fadmin');
  });

  it('bloquea acceso a /admin cuando el usuario solo tiene rol CLI', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { isAuthenticated: () => true, hasRole: (r: string) => r === 'CLI' }
        }
      ]
    });

    const guard = roleGuard(['ADM', 'EMP']);
    const result = TestBed.runInInjectionContext(() => guard(mockRoute, mockState));
    const router = TestBed.inject(Router);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/');
  });

  it('permite acceso cuando el usuario tiene el rol requerido', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { isAuthenticated: () => true, hasRole: (r: string) => r === 'ADM' }
        }
      ]
    });

    const guard = roleGuard(['ADM', 'EMP']);
    const result = TestBed.runInInjectionContext(() => guard(mockRoute, mockState));
    expect(result).toBe(true);
  });
});
