import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

const user = {
  id: '0912345678', nombre: 'Ana', apellido: 'Pérez', correo: 'ana@violetta.example',
  telefono: null, estado: 'ACTIVO' as const, roles: ['CLI' as const], rol: 'user' as const
};

describe('AuthService (cookie session)', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('inicia sesión y conserva el usuario en memoria, sin exponer el token', async () => {
    const promise = service.login({ correo: user.correo, password: 'Password123' });
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({ usuario: user, expiraEn: 28800 });

    expect(await promise).toEqual(user);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.canShop()).toBe(true);
    expect(service.isAdmin()).toBe(false);
    expect(Object.keys(req.request.body)).toEqual(['correo', 'password']);
  });

  it('restaura la sesión consultando /auth/me después de recargar', async () => {
    const promise = service.restoreSession();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/me`);
    req.flush({ usuario: user });
    await promise;
    expect(service.user()).toEqual(user);
    expect(service.isAuthenticated()).toBe(true);
  });

  it('limpia la sesión si /auth/me rechaza la cookie', async () => {
    const promise = service.restoreSession();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/me`).flush({}, { status: 401, statusText: 'Unauthorized' });
    await promise;
    expect(service.isAuthenticated()).toBe(false);
  });

  it('revoca la sesión en el servidor al cerrar sesión', async () => {
    const loginPromise = service.login({ correo: user.correo, password: 'Password123' });
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({ usuario: user, expiraEn: 28800 });
    await loginPromise;

    const promise = service.logout();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/logout`);
    expect(req.request.method).toBe('POST');
    req.flush(null);
    await promise;
    expect(service.isAuthenticated()).toBe(false);
  });
});
