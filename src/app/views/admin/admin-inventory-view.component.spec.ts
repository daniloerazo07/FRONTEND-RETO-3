import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComponentStock, Lot, Purchase } from '../../models/domain.model';
import { AdminInventoryViewComponent } from './admin-inventory-view.component';

describe('AdminInventoryViewComponent', () => {
  let fixture: ComponentFixture<AdminInventoryViewComponent>;
  let component: AdminInventoryViewComponent;

  const componentStock = (id: string, unidad: string): ComponentStock => ({
    id,
    nombre: id,
    descripcion: null,
    tipo: 'FLOR',
    unidad,
    perecible: 'N',
    stockMinimo: 0,
    estado: 'A',
    diasVidaUtil: null,
    stock: { fisico: 10, utilizable: 10, reservado: 0, disponible: 10 }
  });
  const lot = (id: string, componenteId: string): Lot => ({
    id,
    componenteId,
    saldo: 10,
    fechaIngreso: '2025-01-01',
    fechaCaducidad: null,
    observacion: null,
    utilizable: true
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminInventoryViewComponent]
    }).compileComponents();
    fixture = TestBed.createComponent(AdminInventoryViewComponent);
    component = fixture.componentInstance;
    component.components = [componentStock('ROSA', 'TALLO'), componentStock('CINTA', 'METRO')];
    component.lots = [lot('LOT-ROSA', 'ROSA'), lot('LOT-CINTA', 'CINTA')];
    fixture.detectChanges();
  });

  it('solo permite cantidades enteras para lotes contados por unidad', () => {
    component.adjust = { loteId: 'LOT-ROSA', tipo: 'AJUSTE_NEGATIVO', cantidad: 1.5, motivo: 'Ajuste' };
    expect(component.adjustmentStep()).toBe(1);
    expect(component.adjustmentQuantityValid()).toBe(false);

    const emit = jest.spyOn(component.submitAdjustment, 'emit');
    component.emitAdjustment();
    expect(emit).not.toHaveBeenCalled();

    component.adjust.cantidad = 2;
    expect(component.adjustmentQuantityValid()).toBe(true);
    component.emitAdjustment();
    expect(emit).toHaveBeenCalledWith({
      loteId: 'LOT-ROSA', tipo: 'AJUSTE_NEGATIVO', cantidad: 2, motivo: 'Ajuste'
    });
  });

  it('permite decimales de hasta dos posiciones para lotes en metros', () => {
    component.adjust = { loteId: 'LOT-CINTA', tipo: 'AJUSTE_NEGATIVO', cantidad: 1.25, motivo: 'Ajuste' };
    expect(component.adjustmentStep()).toBe(0.01);
    expect(component.adjustmentQuantityValid()).toBe(true);

    component.adjust.cantidad = 1.256;
    expect(component.adjustmentQuantityValid()).toBe(false);
  });

  it('aplica los filtros de saldos solo al buscar y permite elegir la unidad', () => {
    component.componentFilterDraft.unidad = 'METRO';
    expect(component.filteredComponents()).toHaveLength(2);

    component.applyComponentFilter();
    expect(component.filteredComponents().map(item => item.id)).toEqual(['CINTA']);
  });

  it('muestra los proveedores que trajeron el componente y filtra por compras registradas', () => {
    const purchase = (id: string, name: string, componentId: string, estado: Purchase['estado'] = 'REGISTRADA'): Purchase => ({
      id, proveedorId: name, fecha: '2026-12-09', numeroDocumento: null, observacion: null, estado,
      proveedor: { id: name, razonSocial: name },
      detalleCompraList: [{ componenteId: componentId, cantidad: 10, precioUnitario: 1,
        componente: { nombre: componentId }, loteList: [{ id: 'LOT-' + id, cantidadRecibida: 10 }] }]
    });
    fixture.componentRef.setInput('purchases', [purchase('UNO', 'Finca A', 'ROSA'), purchase('DOS', 'Finca B', 'ROSA'),
      purchase('TRES', 'Finca A', 'ROSA'), purchase('CUATRO', 'Finca C', 'CINTA', 'ANULADA')]);
    fixture.detectChanges();

    const view: HTMLElement = fixture.nativeElement;
    expect(view.querySelector('table tbody')?.textContent).toContain('Finca A, Finca B');
    expect(view.querySelector('#component-filter-supplier')?.textContent).not.toContain('Finca C');
    component.componentFilterDraft.proveedorId = 'Finca B';
    component.applyComponentFilter();
    expect(component.filteredComponents().map(item => item.id)).toEqual(['ROSA']);
    component.clearComponentFilter();
    expect(component.filteredComponents()).toHaveLength(2);
  });

  it('muestra los criterios de saldos y lotes con un solo clic en Consultar registros', () => {
    const view: HTMLElement = fixture.nativeElement;
    for (const [section, selector] of [['Saldos', '#component-filter-id'], ['Lotes y caducidad', '#lot-filter-code']]) {
      const tabs = Array.from(view.querySelectorAll<HTMLButtonElement>('nav button'));
      tabs.find(button => button.textContent?.trim() === section)!.click();
      fixture.detectChanges();
      const query = view.querySelector<HTMLDetailsElement>('details.record-query')!;
      expect(query.open).toBe(false);
      query.querySelector('summary')!.click();
      expect(query.open).toBe(true);
      expect(query.querySelector(selector)).not.toBeNull();
      expect(query.querySelector('details')).toBeNull();
    }
  });

  it('solicita vida útil al crear un perecible y carga el plazo al editar sus caducidades', () => {
    const create = jest.spyOn(component.createComponent, 'emit');
    const update = jest.spyOn(component.updateShelfLife, 'emit');
    component.newComp = { id: 'ROSA', nombre: 'Rosa', tipo: 'FLOR', unidad: 'TALLO', perecible: 'S', stockMinimo: 1, diasVidaUtil: null };
    component.emitComponent();
    expect(create).not.toHaveBeenCalled();

    component.newComp.diasVidaUtil = 6;
    component.emitComponent();
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ diasVidaUtil: 6 }));
    component.newComp.perecible = 'N';
    component.emitComponent();
    expect(create.mock.lastCall?.[0]).not.toHaveProperty('diasVidaUtil');

    component.components[0] = { ...component.components[0], perecible: 'S', diasVidaUtil: 6 };
    expect(component.perishableComponents.map(row => row.id)).toEqual(['ROSA']);
    component.selectExpiryComponent('ROSA');
    expect(component.expiryDays).toBe(6);
    component.expiryDays = 9;
    component.emitShelfLife();
    expect(update).toHaveBeenCalledWith({ id: 'ROSA', diasVidaUtil: 9 });
  });

  it('relaciona el filtro de detalle de compra con los lotes recibidos', () => {
    const purchase: Purchase = {
      id: 'COMPRA-001',
      proveedorId: 'PROV-001',
      fecha: '2025-01-01',
      numeroDocumento: null,
      observacion: null,
      estado: 'REGISTRADA',
      proveedor: { id: 'PROV-001', razonSocial: 'Proveedor de prueba' },
      detalleCompraList: [{
        componenteId: 'CINTA',
        cantidad: 10,
        precioUnitario: 1,
        componente: { nombre: 'Cinta' },
        loteList: [{ id: 'LOT-CINTA', cantidadRecibida: 10 }]
      }]
    };
    component.purchases = [purchase];
    component.lotFilterDraft.detalleCompra = component.purchaseDetailOptions()[0].key;
    component.applyLotFilter();

    expect(component.filteredLots().map(item => item.id)).toEqual(['LOT-CINTA']);
  });
});
