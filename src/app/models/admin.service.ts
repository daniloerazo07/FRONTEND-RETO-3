import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import {
  Address,
  AdminSummary,
  BusinessSettings,
  ComponentStock,
  InventoryMovement,
  Invoice,
  Lot,
  ManualOrderInput,
  Order,
  OrderCustomer,
  OrderDelivery,
  PagedResponse,
  PaymentRecord,
  Product,
  ProductionOrder,
  Purchase,
  RecipeLine,
  RestockOffer,
  Role,
  RoleCode,
  ShippingRateUpdate,
  StockAlerts,
  StockReservation,
  TableMetadata,
  TableSection,
  User,
  Vendor
} from './domain.model';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly api = inject(ApiService);

  getSummary(): Promise<AdminSummary> {
    return this.api.get<{ data: AdminSummary }>('/admin/resumen').then(res => res.data);
  }

  getBusinessSettings(): Promise<BusinessSettings> {
    return this.api.get<{ data: BusinessSettings }>('/admin/configuracion-comercial').then(res => res.data);
  }

  updateBusinessSettings(settings: BusinessSettings): Promise<BusinessSettings> {
    return this.api.put<{ data: BusinessSettings }>('/admin/configuracion-comercial', settings).then(res => res.data);
  }

  updateShippingRate(update: ShippingRateUpdate): Promise<ShippingRateUpdate> {
    return this.api.put<{ data: ShippingRateUpdate }>('/admin/tarifas-envio', update).then(response => response.data);
  }

  getAdminProducts(): Promise<Product[]> {
    return this.api.allPages<Product>('/admin/productos');
  }

  createProduct(body: Record<string, unknown>): Promise<Product> {
    return this.api.post<{ data: Product }>('/productos', body).then(res => res.data);
  }

  updateProduct(id: string, body: Record<string, unknown>): Promise<Product> {
    return this.api.put<{ data: Product }>(`/productos/${encodeURIComponent(id)}`, body).then(res => res.data);
  }

  updateRecipe(id: string, receta: RecipeLine[]): Promise<Product> {
    return this.api.put<{ data: Product }>(`/productos/${encodeURIComponent(id)}/receta`, { receta }).then(res => res.data);
  }

  deactivateProduct(id: string): Promise<void> {
    return this.api.delete<void>(`/productos/${encodeURIComponent(id)}`);
  }

  getRestockOffers(): Promise<RestockOffer[]> {
    return this.api.get<{ data: RestockOffer[] }>('/productos/reabastecidos').then(res => res.data);
  }

  respondToRestock(id: string, aceptar: boolean): Promise<void> {
    return this.api.patch<void>(`/productos/${encodeURIComponent(id)}/reactivacion`, { aceptar });
  }

  listOrders(page = 1, limit = 12): Promise<PagedResponse<Order>> {
    return this.api.get<PagedResponse<Order>>(`/pedidos?limit=${limit}&page=${page}`);
  }

  listOrderCustomers(): Promise<OrderCustomer[]> {
    return this.api.allPages<OrderCustomer>('/pedidos/clientes');
  }

  listOrderAddresses(customerId: string): Promise<Address[]> {
    return this.api.get<{ data: Address[] }>(`/pedidos/clientes/${encodeURIComponent(customerId)}/direcciones`).then(res => res.data);
  }

  registerOrder(input: ManualOrderInput, key: string): Promise<Order> {
    return this.api.post<{ data: Order }>('/pedidos/registro', input, key).then(res => res.data);
  }

  getProductionOrder(id: string): Promise<ProductionOrder> {
    return this.api.get<{ data: ProductionOrder }>(`/pedidos/${encodeURIComponent(id)}/produccion`).then(res => res.data);
  }

  advanceOrderState(id: string, body: { estado: string; efectivoRecibido?: boolean }): Promise<Order> {
    return this.api.patch<{ data: Order }>(`/pedidos/${encodeURIComponent(id)}/estado`, body).then(res => res.data);
  }

  confirmPayment(orderId: string, paymentId: number): Promise<Order> {
    return this.api.patch<{ data: Order }>(`/pedidos/${encodeURIComponent(orderId)}/pagos/${paymentId}/confirmar`, {}).then(res => res.data);
  }

  rejectPayment(orderId: string, paymentId: number, motivo: string): Promise<Order> {
    return this.api.patch<{ data: Order }>(`/pedidos/${encodeURIComponent(orderId)}/pagos/${paymentId}/rechazar`, { motivo }).then(res => res.data);
  }

  emitInvoice(orderId: string, body: { identificacion: string; nombreRazonSocial: string; direccion: string }): Promise<Invoice> {
    return this.api.post<{ data: Invoice }>(`/pedidos/${encodeURIComponent(orderId)}/factura`, body).then(res => res.data);
  }

  getComponents(): Promise<ComponentStock[]> {
    return this.api.get<{ data: ComponentStock[] }>('/componentes').then(res => res.data);
  }

  createComponent(body: Record<string, unknown>): Promise<ComponentStock> {
    return this.api.post<{ data: ComponentStock }>('/componentes', body).then(res => res.data);
  }

  updateComponent(id: string, body: Record<string, unknown>): Promise<ComponentStock> {
    return this.api.put<{ data: ComponentStock }>(`/componentes/${encodeURIComponent(id)}`, body).then(res => res.data);
  }

  updateShelfLife(id: string, diasVidaUtil: number): Promise<unknown> {
    return this.api.patch(`/componentes/${encodeURIComponent(id)}/vida-util`, { diasVidaUtil });
  }

  processExpirations(): Promise<unknown> {
    return this.api.post('/inventario/caducidades', {});
  }

  getLots(): Promise<Lot[]> {
    return this.api.allPages<Lot>('/inventario/lotes');
  }

  getMovements(): Promise<InventoryMovement[]> {
    return this.api.allPages<InventoryMovement>('/inventario/movimientos');
  }

  getReservations(): Promise<StockReservation[]> {
    return this.api.allPages<StockReservation>('/inventario/reservas');
  }

  getStockAlerts(): Promise<StockAlerts> {
    return this.api.get<{ data: StockAlerts }>('/inventario/alertas').then(res => res.data);
  }

  noteLot(id: string, observacion: string): Promise<unknown> {
    return this.api.patch(`/inventario/lotes/${encodeURIComponent(id)}/observacion`, { observacion });
  }

  noteMovement(id: number, observacion: string): Promise<unknown> {
    return this.api.patch(`/inventario/movimientos/${id}/observacion`, { observacion });
  }

  adjustInventory(body: { loteId: string; tipo: string; cantidad: number; motivo: string }): Promise<unknown> {
    return this.api.post('/inventario/ajustes', body);
  }

  getVendors(): Promise<Vendor[]> {
    return this.api.get<{ data: Vendor[] }>('/proveedores').then(res => res.data);
  }

  createVendor(body: Record<string, unknown>): Promise<Vendor> {
    return this.api.post<{ data: Vendor }>('/proveedores', body).then(res => res.data);
  }

  updateVendor(id: string, body: Record<string, unknown>): Promise<Vendor> {
    return this.api.put<{ data: Vendor }>(`/proveedores/${encodeURIComponent(id)}`, body).then(res => res.data);
  }

  updateVendorComponents(id: string, componentes: string[]): Promise<unknown> {
    return this.api.put(`/proveedores/${encodeURIComponent(id)}/componentes`, { componentes });
  }

  deactivateVendor(id: string): Promise<void> {
    return this.api.delete<void>(`/proveedores/${encodeURIComponent(id)}`);
  }

  listPurchases(): Promise<Purchase[]> {
    return this.api.allPages<Purchase>('/compras');
  }

  createPurchase(body: Record<string, unknown>): Promise<Purchase> {
    return this.api.post<{ data: Purchase }>('/compras', body).then(res => res.data);
  }

  revisePurchase(id: string, body: Record<string, unknown>): Promise<Purchase> {
    return this.api.patch<{ data: Purchase }>(`/compras/${encodeURIComponent(id)}`, body).then(res => res.data);
  }

  listDeliveries(): Promise<OrderDelivery[]> {
    return this.api.allPages<OrderDelivery>('/entregas');
  }

  listInvoices(): Promise<Invoice[]> {
    return this.api.allPages<Invoice>('/facturas');
  }

  listPayments(): Promise<PaymentRecord[]> {
    return this.api.allPages<PaymentRecord>('/pagos');
  }

  annulInvoice(id: string): Promise<Invoice> {
    return this.api.patch<{ data: Invoice }>(`/facturas/${encodeURIComponent(id)}/anular`, {}).then(res => res.data);
  }

  listUsers(): Promise<User[]> {
    return this.api.allPages<User>('/admin/usuarios');
  }

  listRoles(): Promise<Role[]> {
    return this.api.get<{ data: Role[] }>('/admin/roles').then(res => res.data);
  }

  createUser(body: Record<string, unknown>): Promise<User> {
    return this.api.post<{ data: User }>('/admin/usuarios', body).then(res => res.data);
  }

  updateUserRoles(id: string, roles: RoleCode[]): Promise<User> {
    return this.api.put<{ data: User }>(`/admin/usuarios/${encodeURIComponent(id)}/roles`, { roles }).then(res => res.data);
  }

  updateUserState(id: string, estado: string): Promise<User> {
    return this.api.patch<{ data: User }>(`/admin/usuarios/${encodeURIComponent(id)}/estado`, { estado }).then(res => res.data);
  }

  createCity(provincia: string, ciudad: string): Promise<unknown> {
    return this.api.post('/admin/ciudades', { provincia, ciudad });
  }

  createProvince(provincia: string): Promise<unknown> {
    return this.api.post('/admin/provincias', { provincia });
  }

  createOccasion(body: { nombre: string; detalle: string }): Promise<unknown> {
    return this.api.post('/admin/ocasiones', body);
  }

  listTables(): Promise<TableSection[]> {
    return this.api.get<{ data: TableSection[] }>('/admin/tablas').then(res => res.data);
  }

  getTableMeta(table: string): Promise<TableMetadata> {
    return this.api.get<{ data: TableMetadata }>(`/admin/tablas/${encodeURIComponent(table)}/meta`).then(res => res.data);
  }

  listTableRows(table: string, query: string): Promise<PagedResponse<Record<string, unknown>>> {
    return this.api.get<PagedResponse<Record<string, unknown>>>(`/admin/tablas/${encodeURIComponent(table)}?${query}`);
  }
}
