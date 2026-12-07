import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../models/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let handleSessionExpired: jest.Mock;

  beforeEach(() => {
    handleSessionExpired = jest.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            getToken: () => 'header.payload.sig',
            handleSessionExpired
          }
        }
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('adjunta Authorization Bearer y X-Violetta-Request en métodos mutables', () => {
    http.post(`${environment.apiBaseUrl}/carrito/items`, { productoId: 'PRD001', cantidad: 1 }).subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/carrito/items`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer header.payload.sig');
    expect(req.request.headers.get('X-Violetta-Request')).toBe('1');
    req.flush({ data: {} });
  });

  it('expira la sesión local cuando la API responde 401', () => {
    http.get(`${environment.apiBaseUrl}/pedidos/mis-pedidos`).subscribe({ error: () => undefined });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/pedidos/mis-pedidos`);
    req.flush({ error: { message: 'Inicia sesión' } }, { status: 401, statusText: 'Unauthorized' });

    expect(handleSessionExpired).toHaveBeenCalledTimes(1);
  });
});
