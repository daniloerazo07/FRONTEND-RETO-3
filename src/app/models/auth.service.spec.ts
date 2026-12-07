import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

function makeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('AuthService (JWT)', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('almacena el token JWT y roles al iniciar sesión', async () => {
    const token = makeJwt({ sub: '0912345678', roles: ['CLI'], exp: Math.floor(Date.now() / 1000) + 3600 });
    const promise = service.login({ correo: 'ana@violetta.example', password: 'Password123' });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({
      token,
      expiraEn: 28800,
      usuario: {
        id: '0912345678',
        nombre: 'Ana',
        apellido: 'Pérez',
        correo: 'ana@violetta.example',
        telefono: null,
        estado: 'ACTIVO',
        roles: ['CLI'],
        rol: 'user'
      }
    });

    const user = await promise;
    expect(user.nombre).toBe('Ana');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.canShop()).toBe(true);
    expect(service.isAdmin()).toBe(false);
    expect(localStorage.getItem('violetta_jwt_token')).toBe(token);
  });

  it('descarta automáticamente un JWT expirado al restaurar sesión', async () => {
    const expired = makeJwt({ sub: '0912345678', exp: Math.floor(Date.now() / 1000) - 60 });
    localStorage.setItem('violetta_jwt_token', expired);

    await service.restoreSession();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
    expect(localStorage.getItem('violetta_jwt_token')).toBeNull();
  });

  it('limpia el estado y token al cerrar sesión', async () => {
    const token = makeJwt({ sub: '0000000001', exp: Math.floor(Date.now() / 1000) + 3600 });
    const loginPromise = service.login({ correo: 'admin@violetta.example', password: 'Password123' });
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      token,
      expiraEn: 28800,
      usuario: {
        id: '0000000001',
        nombre: 'Admin',
        apellido: 'Violetta',
        correo: 'admin@violetta.example',
        telefono: null,
        estado: 'ACTIVO',
        roles: ['ADM'],
        rol: 'admin'
      }
    });
    await loginPromise;
    expect(service.isAdmin()).toBe(true);

    const logoutPromise = service.logout();
    const logoutReq = httpMock.expectOne(`${environment.apiBaseUrl}/auth/logout`);
    expect(logoutReq.request.method).toBe('POST');
    logoutReq.flush(null);
    await logoutPromise;

    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
  });
});
