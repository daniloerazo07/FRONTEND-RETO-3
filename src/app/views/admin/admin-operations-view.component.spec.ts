import { TestBed } from '@angular/core/testing';
import { ComponentStock, Vendor } from '../../models/domain.model';
import { AdminOperationsViewComponent } from './admin-operations-view.component';

describe('AdminOperationsViewComponent record filters', () => {
  it('cierra el formulario de proveedor solo con su confirmación de guardado', () => {
    const fixture = TestBed.createComponent(AdminOperationsViewComponent);
    fixture.detectChanges();
    const form: HTMLDetailsElement = fixture.nativeElement.querySelector('details');
    form.open = true;
    fixture.componentRef.setInput('formSaved', { form: 'city' });
    fixture.detectChanges();
    expect(form.open).toBe(true);
    fixture.componentRef.setInput('formSaved', { form: 'vendor' });
    fixture.detectChanges();
    expect(form.open).toBe(false);
  });
  it('encuentra proveedores con el insumo activo y cierra su panel después del guardado', () => {
    const component = new AdminOperationsViewComponent();
    component.components = [{ id: 'ROSA', estado: 'A' }, { id: 'CINTA', estado: 'A' }] as ComponentStock[];
    const vendor = { id: 'V1', estado: 'A', proveedorComponenteList: [{ componenteId: 'ROSA', estado: 'A' }] } as Vendor;
    component.vendors = [vendor, {
      id: 'V2', estado: 'A', proveedorComponenteList: [{ componenteId: 'ROSA', estado: 'I' }]
    } as Vendor];

    component.vendorFilterDraft.componenteId = 'ROSA';
    component.applyVendorFilter();
    expect(component.filteredVendors()).toEqual([vendor]);
    component.toggleVendor(vendor);
    component.toggleVendorComponent('CINTA');
    const save = jest.spyOn(component.saveVendorComponents, 'emit');
    component.submitVendorComponents(vendor.id);
    expect(save).toHaveBeenCalledWith({ id: vendor.id, componentes: ['ROSA', 'CINTA'] });
    expect(component.openVendorId).toBe(vendor.id);
    component.savedVendor = { id: vendor.id };
    expect(component.openVendorId).toBe('');
  });

  it('ordena al final los proveedores inactivos, incluso al filtrar por componente', () => {
    const component = new AdminOperationsViewComponent();
    const links = [{ componenteId: 'ROSA', estado: 'A' }];
    component.vendors = [
      { id: '1', estado: 'I', proveedorComponenteList: links },
      { id: '2', estado: 'A', proveedorComponenteList: links },
      { id: '3', estado: 'I', proveedorComponenteList: links },
      { id: '4', estado: 'A', proveedorComponenteList: [] }
    ] as Vendor[];

    expect(component.filteredVendors().map(vendor => vendor.id)).toEqual(['2', '4', '1', '3']);
    component.vendorFilterDraft.componenteId = 'ROSA';
    component.applyVendorFilter();
    expect(component.filteredVendors().map(vendor => vendor.id)).toEqual(['2', '1', '3']);
  });

  it('registra dos componentes y sus lotes en una sola recepción', () => {
    const component = new AdminOperationsViewComponent();
    component.components = [
      { id: 'ROSA', estado: 'A', unidad: 'TALLO' },
      { id: 'CINTA', estado: 'A', unidad: 'METRO' }
    ] as ComponentStock[];
    component.vendors = [{
      id: 'PROV-001', estado: 'A',
      proveedorComponenteList: [{ componenteId: 'ROSA', estado: 'A' }, { componenteId: 'CINTA', estado: 'A' }]
    }] as Vendor[];
    component.changePurchaseVendor('PROV-001');
    component.setPurchaseComponent(component.purchaseLines[0], 'ROSA');
    component.purchaseLines[0].cantidad = 4;
    component.addPurchaseLine();
    const second = component.purchaseLines[1];
    expect(component.allowedVendorComponents(second).map(item => item.id)).toEqual(['CINTA']);
    component.setPurchaseComponent(second, 'CINTA');
    second.cantidad = 2.5;
    second.loteId = 'cinta-01';
    const emit = jest.spyOn(component.createPurchase, 'emit');
    component.submitPurchase();
    expect(emit).toHaveBeenCalledWith(expect.objectContaining({
      proveedorId: 'PROV-001',
      detalles: [
        { componenteId: 'ROSA', precioUnitario: 1, lotes: [{ cantidad: 4 }] },
        { componenteId: 'CINTA', precioUnitario: 1, lotes: [{ cantidad: 2.5, id: 'CINTA-01' }] }
      ]
    }));
    component.createdPurchaseId = 'COM-01';
    expect(component.purchaseLines).toHaveLength(1);
    expect(component.purchaseLines[0].componenteId).toBe('');
  });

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
