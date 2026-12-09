import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import {
  Address,
  AddressInput,
  DestinationsMap,
  Invoice,
  Order,
  PagedResponse,
  ShippingRates
} from './domain.model';

export interface CheckoutInput {
  metodoPago: 'TARJETA';
  totalCotizado: number;
  observacion?: string;
  entrega: {
    tipo: 'DOMICILIO';
    direccionId: number;
    fechaProgramada: string;
    franja: string;
    nombreDestinatario: string;
    telefonoDestinatario: string;
  };
  dedicatorias: { productoId: string; mensaje: string }[];
}

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly api = inject(ApiService);

  getDestinations(): Promise<DestinationsMap> {
    return this.api.get<{ data: DestinationsMap }>('/destinos').then(res => res.data);
  }

  getShippingRates(): Promise<ShippingRates> {
    return this.api.get<{ data: ShippingRates }>('/destinos/tarifas').then(res => res.data);
  }

  listAddresses(): Promise<Address[]> {
    return this.api.get<{ data: Address[] }>('/direcciones').then(res => res.data);
  }

  createAddress(input: AddressInput): Promise<Address> {
    return this.api.post<{ data: Address }>('/direcciones', input).then(res => res.data);
  }

  updateAddress(id: number, input: AddressInput): Promise<Address> {
    return this.api.put<{ data: Address }>(`/direcciones/${id}`, input).then(res => res.data);
  }

  deleteAddress(id: number): Promise<void> {
    return this.api.delete<void>(`/direcciones/${id}`);
  }

  checkout(input: CheckoutInput, idempotencyKey: string): Promise<Order> {
    return this.api.post<{ data: Order }>('/pedidos', input, idempotencyKey).then(res => res.data);
  }

  listMyOrders(page = 1, limit = 6): Promise<PagedResponse<Order>> {
    return this.api.get<PagedResponse<Order>>(`/pedidos/mis-pedidos?limit=${limit}&page=${page}`);
  }

  confirmReceipt(orderId: string): Promise<Order> {
    return this.api.patch<{ data: Order }>(`/pedidos/${encodeURIComponent(orderId)}/recibir`, {}).then(res => res.data);
  }

  cancelOrder(orderId: string, body: { motivo?: string; referenciaReversion?: string } = {}): Promise<Order> {
    return this.api.patch<{ data: Order }>(`/pedidos/${encodeURIComponent(orderId)}/cancelar`, body).then(res => res.data);
  }

  retryCardPayment(orderId: string): Promise<Order> {
    return this.api.post<{ data: Order }>(`/pedidos/${encodeURIComponent(orderId)}/pagos`, { metodo: 'TARJETA' }).then(res => res.data);
  }

  getOrderInvoice(orderId: string): Promise<Invoice> {
    return this.api.get<{ data: Invoice }>(`/pedidos/${encodeURIComponent(orderId)}/factura`).then(res => res.data);
  }
}
