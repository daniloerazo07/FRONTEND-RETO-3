import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AdminService } from '../../models/admin.service';
import { AuthService } from '../../models/auth.service';
import { CatalogService } from '../../models/catalog.service';
import { CartService } from '../../models/cart.service';
import { CustomerService } from '../../models/customer.service';
import { AdminSummary } from '../../models/domain.model';
import { AdminProductsViewComponent } from '../../views/admin/admin-products-view.component';
import { AdminPageComponent } from './admin-page.component';

describe('AdminPageComponent', () => {
  const summary: AdminSummary = { productos: 1, componentes: 0, pedidos: 0, facturas: 0, ventasFacturadas: 0 };
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let isAdmin: jest.Mock<boolean, []>;
  let getSummary: jest.Mock<Promise<AdminSummary>, []>;
  let listOrders: jest.Mock;
  let updateShippingRate: jest.Mock;
  let applyShippingRate: jest.Mock;
  let listPayments: jest.Mock;
  let createProduct: jest.Mock;
  let createOccasion: jest.Mock;

  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({ modulo: 'resumen' }));
    isAdmin = jest.fn(() => true);
    getSummary = jest.fn(async () => summary);
    listOrders = jest.fn(async (page: number) => ({ data: [], page, totalPages: 2 }));
    updateShippingRate = jest.fn(async (update: { provincia: string; tarifa: number }) => update);
    applyShippingRate = jest.fn();
    listPayments = jest.fn(async () => []);
    createProduct = jest.fn(async () => ({ id: 'PRD099' }));
    createOccasion = jest.fn(async () => undefined);
    TestBed.configureTestingModule({
      imports: [AdminPageComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParamMap: params } },
        { provide: AuthService, useValue: { isAdmin, user: () => null } },
        { provide: AdminService, useValue: { getSummary, listOrders, updateShippingRate, listPayments, createProduct, createOccasion } },
        { provide: CartService, useValue: { applyShippingRate } },
        { provide: CatalogService, useValue: { loadOptions: async () => null, refreshOptions: async () => null } },
        { provide: CustomerService, useValue: {} }
      ]
    });
  });

  it('abre Pedidos desde la URL y pide la página siguiente a la API', async () => {
    params.next(convertToParamMap({ modulo: 'pedidos' }));
    const component = TestBed.createComponent(AdminPageComponent).componentInstance;
    component.ngOnInit();
    await Promise.resolve();

    expect(component.activeModuleLabel()).toBe('Pedidos');
    expect(listOrders).toHaveBeenCalledWith(1);
    component.changeOrderPage(2);
    await Promise.resolve();
    expect(listOrders).toHaveBeenLastCalledWith(2);
    expect(component.page()).toBe(2);
  });

  it('resuelve las secciones de configuración solo para el administrador', () => {
    isAdmin.mockReturnValue(false);
    params.next(convertToParamMap({ modulo: 'usuarios' }));
    const component = TestBed.createComponent(AdminPageComponent).componentInstance;
    component.ngOnInit();

    expect(component.activeTab()).toBe('resumen');
    expect(component.navigation().some(group => group.label === 'Configuración')).toBe(false);
  });

  it('abre Pagos para el personal y consulta su historial', async () => {
    isAdmin.mockReturnValue(false);
    params.next(convertToParamMap({ modulo: 'pagos' }));
    const component = TestBed.createComponent(AdminPageComponent).componentInstance;
    component.ngOnInit();
    await Promise.resolve();

    expect(component.activeModuleLabel()).toBe('Pagos');
    expect(listPayments).toHaveBeenCalledTimes(1);
    expect(component.moduleReady()).toBe(true);
  });

  it('cierra y limpia los formularios de arreglos y ocasiones al confirmar el guardado', async () => {
    const page = TestBed.createComponent(AdminPageComponent).componentInstance;
    const view = new AdminProductsViewComponent();
    view.showCreate = true;
    view.showOccasionForm = true;
    view.newProd.nombre = 'Ramo de prueba';
    view.newOccasion.nombre = 'Graduación';

    createProduct.mockRejectedValueOnce(new Error('El arreglo ya existe.'));
    await page.onCreateProduct(view.newProd);
    view.createdProductId = page.createdProductId();
    expect(view.showCreate).toBe(true);
    expect(view.newProd.nombre).toBe('Ramo de prueba');

    await page.onCreateProduct(view.newProd);
    view.createdProductId = page.createdProductId();
    expect(view.showCreate).toBe(false);
    expect(view.newProd.nombre).toBe('');
    expect(view.showOccasionForm).toBe(true);

    await page.onCreateOccasion(view.newOccasion);
    view.createdOccasionName = page.createdOccasionName();
    expect(view.showOccasionForm).toBe(false);
    expect(view.newOccasion.nombre).toBe('');
  });

  it('actualiza inmediatamente la tarifa del carrito al guardar el costo de envío', async () => {
    const component = TestBed.createComponent(AdminPageComponent).componentInstance;
    await component.onSaveShippingRate({ provincia: 'Tungurahua', tarifa: 9 });

    expect(updateShippingRate).toHaveBeenCalledWith({ provincia: 'Tungurahua', tarifa: 9 });
    expect(applyShippingRate).toHaveBeenCalledWith({ provincia: 'Tungurahua', tarifa: 9 });
  });

  it('descarta la respuesta anterior cuando el usuario cambia rápidamente de módulo', async () => {
    let finishSummary!: (value: AdminSummary) => void;
    getSummary.mockImplementationOnce(() => new Promise(resolve => { finishSummary = resolve; }));
    const component = TestBed.createComponent(AdminPageComponent).componentInstance;
    component.ngOnInit();
    params.next(convertToParamMap({ modulo: 'pedidos' }));
    await Promise.resolve();
    finishSummary(summary);
    await Promise.resolve();

    expect(component.activeTab()).toBe('pedidos');
    expect(component.summary()).toBeNull();
    expect(component.moduleReady()).toBe(true);
    expect(component.loading()).toBe(false);
  });
});
