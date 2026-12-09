import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { CartService } from './cart.service';

describe('CartService', () => {
  let service: CartService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CartService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('agrega y actualiza cantidades del carrito correctamente', async () => {
    const addPromise = service.addItem('PRD001', 1, true);
    const postReq = httpMock.expectOne(`${environment.apiBaseUrl}/carrito/items`);
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({ productoId: 'PRD001', cantidad: 1 });

    postReq.flush({
      data: {
        items: [
          {
            producto: {
              id: 'PRD001',
              nombre: 'Brisa Coral',
              descripcion: 'Rosas coral',
              precio: 48,
              imagen: null,
              categorias: ['celebracion'],
              alt: 'Brisa Coral',
              detalle: 'Rosas',
              crop: '',
              cantidadFabricable: 5
            },
            cantidad: 1,
            totalLinea: 48
          }
        ],
        cantidad: 1,
        subtotal: 48,
        ivaPorcentaje: 15,
        iva: 7.2,
        envio: null,
        total: 55.2,
        actualizado: '2026-12-07T16:00:00Z'
      }
    });

    await addPromise;
    expect(service.itemCount()).toBe(1);
    expect(service.cart()).toMatchObject({ iva: 7.2, envio: null, total: 55.2 });
    service.setShippingLocation({ provincia: 'Tungurahua', ciudad: 'Ambato' });
    const initialRates = {
      tarifas: { Tungurahua: 3.5, Pichincha: 4 },
      gratis: { provincia: 'Pichincha', ciudad: 'Quito' }
    };
    const firstRatesRequest = service.refreshShippingRates();
    httpMock.expectOne(`${environment.apiBaseUrl}/destinos/tarifas`).flush({ data: initialRates });
    await firstRatesRequest;
    expect(service.cart()).toMatchObject({ iva: 7.73, envio: 3.5, total: 59.23 });
    expect(service.shippingRate({ provincia: 'PICHINCHA', ciudad: 'QUITO' })).toBe(0);
    expect(service.drawerOpen()).toBe(true);

    service.applyShippingRate({ provincia: 'Tungurahua', tarifa: 8 });
    expect(service.cart()).toMatchObject({ envio: 8, total: 64.4 });

    service.closeDrawer();
    service.openDrawer();
    const refreshed = service.refreshShippingRates();
    expect(service.shippingLoading()).toBe(true);
    httpMock.expectOne(`${environment.apiBaseUrl}/destinos/tarifas`).flush({
      data: { ...initialRates, tarifas: { ...initialRates.tarifas, Tungurahua: 9 } }
    });
    await refreshed;
    expect(service.shippingLoading()).toBe(false);
    expect(service.cart()).toMatchObject({ iva: 8.55, envio: 9, total: 65.55 });

    service.refreshSelectedShipping();
    const retry = service.refreshShippingRates();
    httpMock.expectOne(`${environment.apiBaseUrl}/destinos/tarifas`).flush({}, { status: 503, statusText: 'Unavailable' });
    await expect(retry).rejects.toThrow();
    expect(service.shippingFailed()).toBe(true);
    expect(service.cart()).toMatchObject({ envio: null, total: 55.2 });
  });

  it('elimina un producto cuando la cantidad baja a 0', async () => {
    const promise = service.updateQuantity('PRD001', 0);
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/carrito/items/PRD001`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({
      data: { items: [], cantidad: 0, subtotal: 0, ivaPorcentaje: 15, iva: 0, envio: null, total: 0, actualizado: null }
    });
    await promise;
    expect(service.itemCount()).toBe(0);
  });
});
