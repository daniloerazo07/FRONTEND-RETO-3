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
    service.setShipping(3.5);
    expect(service.cart()).toMatchObject({ iva: 7.73, envio: 3.5, total: 59.23 });
    expect(service.quoteShipping(0)).toMatchObject({ iva: 7.2, envio: 0, total: 55.2 });
    expect(service.cart().envio).toBe(3.5);
    expect(service.drawerOpen()).toBe(true);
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
