import { AdminOperationsViewComponent } from './admin-operations-view.component';

describe('AdminOperationsViewComponent record filters', () => {
  it('filters purchases by selected vendor and component', () => {
    const component = new AdminOperationsViewComponent();
    component.purchases = [{
      id: 'COMPRA-001',
      proveedorId: 'PROV-001',
      fecha: '2025-03-10',
      numeroDocumento: null,
      observacion: null,
      estado: 'REGISTRADA',
      proveedor: { id: 'PROV-001', razonSocial: 'Proveedor A' },
      detalleCompraList: [{
        componenteId: 'CINTA',
        cantidad: 10,
        precioUnitario: 1,
        componente: { nombre: 'Cinta' },
        loteList: [{ id: 'LOT-001', cantidadRecibida: 10 }]
      }]
    }, {
      id: 'COMPRA-002',
      proveedorId: 'PROV-002',
      fecha: '2025-03-11',
      numeroDocumento: null,
      observacion: null,
      estado: 'REGISTRADA',
      proveedor: { id: 'PROV-002', razonSocial: 'Proveedor B' },
      detalleCompraList: [{
        componenteId: 'ROSA',
        cantidad: 10,
        precioUnitario: 1,
        componente: { nombre: 'Rosa' },
        loteList: [{ id: 'LOT-002', cantidadRecibida: 10 }]
      }]
    }];
    component.purchaseFilterDraft.proveedorId = 'PROV-001';
    component.purchaseFilterDraft.componenteId = 'CINTA';

    expect(component.filteredPurchases()).toHaveLength(2);
    component.applyPurchaseFilter();

    expect(component.filteredPurchases().map(purchase => purchase.id)).toEqual(['COMPRA-001']);
  });

  it('rejects invalid date ranges and filters deliveries by province and city', () => {
    const component = new AdminOperationsViewComponent();
    component.deliveries = [{
      pedidoId: 'PED-001',
      tipo: 'DOMICILIO',
      fechaProgramada: '2025-03-10',
      franja: null,
      nombreDestinatario: 'Cliente',
      telefonoDestinatario: null,
      provincia: 'Pichincha',
      ciudad: 'Quito',
      callePrincipal: null,
      fechaReal: null
    }, {
      pedidoId: 'PED-002',
      tipo: 'DOMICILIO',
      fechaProgramada: '2025-03-11',
      franja: null,
      nombreDestinatario: 'Cliente',
      telefonoDestinatario: null,
      provincia: 'Guayas',
      ciudad: 'Guayaquil',
      callePrincipal: null,
      fechaReal: null
    }];
    component.deliveryFilterDraft.provincia = 'Pichincha';
    component.deliveryFilterDraft.ciudad = 'Quito';
    component.deliveryFilterDraft.desde = '2025-03-12';
    component.deliveryFilterDraft.hasta = '2025-03-10';

    expect(component.deliveryDateRangeValid()).toBe(false);
    component.applyDeliveryFilter();
    expect(component.filteredDeliveries()).toHaveLength(2);

    component.deliveryFilterDraft.desde = '2025-03-10';
    component.applyDeliveryFilter();
    expect(component.filteredDeliveries().map(delivery => delivery.pedidoId)).toEqual(['PED-001']);
  });
});
