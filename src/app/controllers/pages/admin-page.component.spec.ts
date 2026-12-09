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
  let getRestockOffers: jest.Mock;
  let respondToRestock: jest.Mock;

  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({ modulo: 'resumen' }));
    isAdmin = jest.fn(() => true);
    getSummary = jest.fn(async () => summary);
    listOrders = jest.fn(async (page: number) => ({ data: [], page, totalPages: 2, total: 15 }));
    updateShippingRate = jest.fn(async (update: { provincia: string; tarifa: number }) => update);
    applyShippingRate = jest.fn();
    listPayments = jest.fn(async () => []);
    createProduct = jest.fn(async () => ({ id: 'PRD099' }));
    createOccasion = jest.fn(async () => undefined);
    getRestockOffers = jest.fn(async () => []);
    respondToRestock = jest.fn(async () => undefined);
    TestBed.configureTestingModule({
      imports: [AdminPageComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParamMap: params } },
        { provide: AuthService, useValue: { isAdmin, user: () => null } },
        { provide: AdminService, useValue: {
          getSummary, listOrders, updateShippingRate, listPayments, createProduct, createOccasion, getRestockOffers, respondToRestock
        } },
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
    expect(listOrders).toHaveBeenCalledWith(1, undefined, expect.objectContaining({ estado: '' }));
    component.changeOrderPage(2);
    await Promise.resolve();
    expect(listOrders).toHaveBeenLastCalledWith(2, undefined, expect.objectContaining({ estado: '' }));
    expect(component.page()).toBe(2);
  });

  it('abre la gestión de un pedido debajo de su fila y conserva la acción de producción', async () => {
    params.next(convertToParamMap({ modulo: 'pedidos' }));
    listOrders.mockResolvedValueOnce({
      data: [{
        id: 'PED-1', fecha: '2026-12-09T12:00:00Z', estado: 'CONFIRMADO', total: 28,
        entrega: { tipo: 'RETIRO', fechaProgramada: '2026-12-09' }, items: [], historial: [], pagos: []
      }], page: 1, totalPages: 1, total: 1
    });
    const fixture = TestBed.createComponent(AdminPageComponent);
    const production = jest.spyOn(fixture.componentInstance, 'onLoadProduction').mockResolvedValue();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const view: HTMLElement = fixture.nativeElement;
    const query = view.querySelector<HTMLDetailsElement>('details.record-query')!;
    expect(query.open).toBe(false);
    query.querySelector('summary')!.click();
    expect(query.open).toBe(true);
    expect(query.querySelector('#order-filter-state')).not.toBeNull();
    expect(view.querySelector('app-admin-order-form')).toBeNull();
    const manage = view.querySelector<HTMLButtonElement>('[aria-label="Gestionar pedido PED-1"]')!;
    expect(manage.getAttribute('aria-expanded')).toBe('false');
    manage.click();
    fixture.detectChanges();

    const detail = view.querySelector('#order-panel-PED-1')!;
    expect(detail.closest('td')?.colSpan).toBe(6);
    const showProduction = Array.from(detail.querySelectorAll('button')).find(button =>
      button.textContent?.includes('Ver orden de producción'))!;
    showProduction.click();
    expect(production).toHaveBeenCalledWith('PED-1');

    manage.click();
    fixture.detectChanges();
    expect(view.querySelector('#order-panel-PED-1')).toBeNull();
  });

  it('aplica los filtros de pedidos en la API y los conserva entre páginas', async () => {
    params.next(convertToParamMap({ modulo: 'pedidos' }));
    const component = TestBed.createComponent(AdminPageComponent).componentInstance;
    component.ngOnInit();
    await Promise.resolve();
    component.orderFilterDraft.cliente = 'Ana Pérez';
    component.orderFilterDraft.estado = 'CONFIRMADO';
    expect(listOrders).toHaveBeenCalledTimes(1);
    component.applyOrderFilters();
    await Promise.resolve();

    const applied = expect.objectContaining({ cliente: 'Ana Pérez', estado: 'CONFIRMADO' });
    expect(listOrders).toHaveBeenLastCalledWith(1, undefined, applied);
    expect(component.orderTotal()).toBe(15);
    component.changeOrderPage(2);
    await Promise.resolve();
    expect(listOrders).toHaveBeenLastCalledWith(2, undefined, applied);
    component.clearOrderFilters();
    await Promise.resolve();
    expect(listOrders).toHaveBeenLastCalledWith(1, undefined, expect.objectContaining({ cliente: '', estado: '' }));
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

  it('resuelve la alerta en el servidor y retira el arreglo rechazado del aviso', async () => {
    const component = TestBed.createComponent(AdminPageComponent).componentInstance;
    const offer = { id: 'PRD099', nombre: 'Ramo', cantidadFabricable: 2 };
    component.restockOffer.set(offer);
    respondToRestock.mockRejectedValueOnce(new Error('Intenta nuevamente.'));
    await component.onRespondToRestock('PRD099', true);
    expect(component.restockOffer()).toBe(offer);
    expect(component.restockError()).toBe('Intenta nuevamente.');

    await component.onRespondToRestock('PRD099', false);

    expect(respondToRestock).toHaveBeenLastCalledWith('PRD099', false);
    expect(component.restockOffer()).toBeNull();
  });

  it('cierra únicamente el arreglo que se guardó', () => {
    const view = new AdminProductsViewComponent();
    view.openId = 'PRD099';
    view.formSaved = { form: 'product', id: 'PRD088' };
    expect(view.openId).toBe('PRD099');
    view.formSaved = { form: 'product', id: 'PRD099' };
    expect(view.openId).toBe('');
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
