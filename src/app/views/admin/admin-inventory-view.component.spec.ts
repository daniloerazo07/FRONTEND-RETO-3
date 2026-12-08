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
