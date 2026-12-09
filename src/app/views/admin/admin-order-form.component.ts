import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../models/admin.service';
import { Address, ManualOrderInput, Order, OrderCustomer, Product } from '../../models/domain.model';
import { formatMoney, todayIso } from '../../models/format.util';

@Component({
  selector: 'app-admin-order-form',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="admin-panel-card card shadow-sm mb-3">
      <div class="card-header bg-white d-flex justify-content-between align-items-center gap-2">
        <h2 class="h6 fw-bold mb-0">Registrar pedido</h2>
        <button type="button" class="btn btn-sm btn-violetta" [attr.aria-expanded]="open()" [disabled]="saving() || busy"
          (click)="toggle()">{{ open() ? 'Cerrar' : '+ Nuevo pedido' }}</button>
      </div>
      @if (open()) {
        <div class="card-body">
          @if (loadError()) {
            <div class="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2" role="alert">
              <span>{{ loadError() }}</span>
              <button type="button" class="btn btn-sm btn-outline-secondary" (click)="loadOptions()">Reintentar</button>
            </div>
          } @else if (loading()) {
            <p class="text-muted small mb-0" role="status">Cargando clientes y arreglos…</p>
          } @else {
            <form (ngSubmit)="submit()">
              <fieldset [disabled]="saving() || busy">
                <legend class="visually-hidden">Datos del pedido</legend>
                <div class="row g-3 mb-3">
                  <div class="col-md-6">
                    <label class="form-label small" for="manual-customer">Cliente</label>
                    <select id="manual-customer" name="cliente" class="form-select" required [ngModel]="customerId"
                      (ngModelChange)="selectCustomer($event)">
                      <option value="">Selecciona un cliente</option>
                      @for (customer of customers(); track customer.id) {
                        <option [value]="customer.id">{{ customer.nombre }} {{ customer.apellido }} · {{ customer.id }}</option>
                      }
                    </select>
                    @if (!customers().length) { <p class="form-text mb-0">No hay clientes activos registrados.</p> }
                  </div>
                  <div class="col-sm-6 col-md-3">
                    <label class="form-label small" for="manual-delivery">Modalidad</label>
                    <select id="manual-delivery" name="modalidad" class="form-select" [ngModel]="deliveryType"
                      (ngModelChange)="selectDelivery($event)">
                      <option value="RETIRO">Retiro</option><option value="DOMICILIO">Domicilio</option>
                    </select>
                  </div>
                  <div class="col-sm-6 col-md-3">
                    <label class="form-label small" for="manual-date">Fecha programada</label>
                    <input id="manual-date" name="fecha" type="date" [min]="today" class="form-control" required [(ngModel)]="date">
                  </div>
                  @if (deliveryType === 'DOMICILIO') {
                    <div class="col-md-8">
                      <label class="form-label small" for="manual-address">Dirección guardada</label>
                      <select id="manual-address" name="direccion" class="form-select" required [(ngModel)]="addressId">
                        <option [ngValue]="null">Selecciona una dirección</option>
                        @for (address of addresses(); track address.id) {
                          <option [ngValue]="address.id">{{ address.callePrincipal }} · {{ address.ciudad }}, {{ address.provincia }}</option>
                        }
                      </select>
                      @if (addressLoading()) {
                        <p class="form-text mb-0" role="status">Cargando direcciones…</p>
                      } @else if (addressError()) {
                        <p class="form-text text-danger mb-0" role="alert">{{ addressError() }}
                          <button type="button" class="btn btn-sm btn-link py-0" (click)="loadAddresses()">Reintentar</button>
                        </p>
                      } @else if (customerId && !addresses().length) {
                        <p class="form-text mb-0">Este cliente todavía no tiene una dirección activa.</p>
                      }
                    </div>
                    <div class="col-md-4">
                      <label class="form-label small" for="manual-time-slot">Franja</label>
                      <select id="manual-time-slot" name="franja" class="form-select" required [(ngModel)]="timeSlot">
                        <option value="MANANA">Mañana</option><option value="TARDE">Tarde</option><option value="NOCHE">Noche</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label class="form-label small" for="manual-recipient">Destinatario</label>
                      <input id="manual-recipient" name="destinatario" class="form-control" required maxlength="100" [(ngModel)]="recipient">
                    </div>
                    <div class="col-md-6">
                      <label class="form-label small" for="manual-phone">Teléfono del destinatario</label>
                      <input id="manual-phone" name="telefono" class="form-control" type="tel" required maxlength="15" [(ngModel)]="phone">
                    </div>
                  }
                </div>

                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <h3 class="h6 fw-semibold mb-0">Arreglos del pedido</h3>
                  <button type="button" class="btn btn-sm btn-outline-secondary"
                    [disabled]="lines.length >= availableProducts().length" (click)="addLine()">+ Agregar arreglo</button>
                </div>
                @for (line of lines; track $index; let index = $index) {
                  <div class="row g-2 mb-3 align-items-end">
                    <div class="col-md-4">
                      <label class="form-label small" [for]="'manual-product-' + index">Arreglo {{ index + 1 }}</label>
                      <select class="form-select" [id]="'manual-product-' + index" [name]="'producto-' + index" required [(ngModel)]="line.productoId">
                        <option value="">Selecciona un arreglo</option>
                        @for (product of availableProducts(); track product.id) {
                          <option [value]="product.id" [disabled]="selectedInOtherLine(product.id, index)">{{ product.nombre }} · {{ money(product.precio) }}</option>
                        }
                      </select>
                    </div>
                    <div class="col-5 col-md-2">
                      <label class="form-label small" [for]="'manual-quantity-' + index">Cantidad</label>
                      <input type="number" class="form-control" [id]="'manual-quantity-' + index" [name]="'cantidad-' + index"
                        required min="1" [max]="quantityLimit(line.productoId)" step="1" [(ngModel)]="line.cantidad">
                    </div>
                    <div class="col-7 col-md-4">
                      <label class="form-label small" [for]="'manual-message-' + index">Dedicatoria (opcional)</label>
                      <input class="form-control" [id]="'manual-message-' + index" [name]="'mensaje-' + index" maxlength="250" [(ngModel)]="line.mensaje">
                    </div>
                    @if (lines.length > 1) {
                      <div class="col-md-2">
                        <button type="button" class="btn btn-outline-secondary w-100" (click)="lines.splice(index, 1)">Quitar</button>
                      </div>
                    }
                  </div>
                }
                @if (!availableProducts().length) { <p class="form-text">No hay arreglos activos con insumos suficientes.</p> }
                <label class="form-label small" for="manual-note">Observación del pedido (opcional)</label>
                <textarea id="manual-note" name="observacion" class="form-control mb-3" rows="2" maxlength="500" [(ngModel)]="note"></textarea>
                @if (saveError()) { <p class="alert alert-danger py-2" role="alert">{{ saveError() }}</p> }
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 border-top pt-3">
                  <div class="small">
                    <div><strong>Subtotal de arreglos</strong> {{ money(subtotal()) }}</div>
                    <div class="text-muted">Pago simulado con tarjeta</div>
                  </div>
                  <button type="submit" class="btn btn-leaf" [disabled]="!valid()">{{ saving() ? 'Registrando…' : 'Registrar pedido' }}</button>
                </div>
              </fieldset>
            </form>
          }
        </div>
      }
    </section>
  `
})
export class AdminOrderFormComponent {
  private readonly admin = inject(AdminService);
  @Input() busy = false;
  @Output() registered = new EventEmitter<Order>();

  readonly open = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly loadError = signal('');
  readonly saveError = signal('');
  readonly addressLoading = signal(false);
  readonly addressError = signal('');
  readonly addresses = signal<Address[]>([]);
  readonly availableProducts = signal<Product[]>([]);
  readonly customers = signal<OrderCustomer[]>([]);
  readonly today = todayIso();
  readonly money = formatMoney;
  private addressRequest = 0;
  private lastInput = '';
  private requestKey = '';

  customerId = '';
  addressId: number | null = null;
  deliveryType: 'RETIRO' | 'DOMICILIO' = 'RETIRO';
  timeSlot = 'MANANA';
  date = this.today;
  recipient = '';
  phone = '';
  note = '';
  lines: { productoId: string; cantidad: number | null; mensaje: string }[] = [];

  constructor() { this.addLine(); }

  toggle(): void {
    this.open.update(value => !value);
    if (this.open()) void this.loadOptions();
  }

  async loadOptions(): Promise<void> {
    this.loading.set(true);
    this.loadError.set('');
    try {
      const [customers, products] = await Promise.all([this.admin.listOrderCustomers(), this.admin.getAdminProducts()]);
      this.customers.set(customers);
      this.availableProducts.set(products.filter(product => product.estado === 'A' && product.cantidadFabricable > 0));
    } catch (error) {
      this.loadError.set(error instanceof Error ? error.message : 'No se pudieron cargar los datos del pedido.');
    } finally {
      this.loading.set(false);
    }
  }

  selectCustomer(id: string): void {
    this.customerId = id;
    const customer = this.customers().find(row => row.id === id);
    this.recipient = customer ? `${customer.nombre} ${customer.apellido}` : '';
    this.phone = customer?.telefono ?? '';
    this.addressId = null;
    if (this.deliveryType === 'DOMICILIO') void this.loadAddresses();
  }

  selectDelivery(type: 'RETIRO' | 'DOMICILIO'): void {
    this.deliveryType = type;
    if (type === 'DOMICILIO') void this.loadAddresses();
  }

  async loadAddresses(): Promise<void> {
    const version = ++this.addressRequest;
    this.addresses.set([]);
    this.addressError.set('');
    this.addressLoading.set(!!this.customerId);
    if (!this.customerId) return;
    try {
      const addresses = await this.admin.listOrderAddresses(this.customerId);
      if (version !== this.addressRequest) return;
      this.addresses.set(addresses);
      if (!addresses.some(address => address.id === this.addressId)) this.addressId = addresses[0]?.id ?? null;
    } catch (error) {
      if (version === this.addressRequest) this.addressError.set(error instanceof Error ? error.message : 'No se pudieron cargar las direcciones.');
    } finally {
      if (version === this.addressRequest) this.addressLoading.set(false);
    }
  }

  addLine(): void { this.lines.push({ productoId: '', cantidad: 1, mensaje: '' }); }

  selectedInOtherLine(id: string, index: number): boolean {
    return this.lines.some((line, other) => index !== other && line.productoId === id);
  }

  quantityLimit(id: string): number {
    return this.availableProducts().find(product => product.id === id)?.cantidadFabricable ?? 0;
  }

  subtotal(): number {
    return this.lines.reduce((total, line) => total + (line.cantidad ?? 0) *
      (this.availableProducts().find(product => product.id === line.productoId)?.precio ?? 0), 0);
  }

  valid(): boolean {
    const deliveryValid = this.deliveryType === 'RETIRO' || (!this.addressLoading() && this.addresses().some(address => address.id === this.addressId)
      && !!this.recipient.trim() && /^\+?\d{7,14}$/.test(this.phone.trim()) && !!this.timeSlot);
    return !!this.customerId && this.date >= this.today && deliveryValid
      && this.lines.every((line, index) => !this.selectedInOtherLine(line.productoId, index)
        && line.cantidad !== null && Number.isInteger(line.cantidad) && line.cantidad >= 1 && line.cantidad <= this.quantityLimit(line.productoId));
  }

  async submit(): Promise<void> {
    if (this.saving() || this.busy || !this.valid()) return;
    const input: ManualOrderInput = {
      clienteId: this.customerId, observacion: this.note.trim() || undefined,
      items: this.lines.map(line => ({ productoId: line.productoId, cantidad: Number(line.cantidad), mensaje: line.mensaje.trim() || undefined })),
      entrega: { tipo: this.deliveryType, fechaProgramada: this.date, ...(this.deliveryType === 'DOMICILIO' ? {
        direccionId: this.addressId ?? undefined, nombreDestinatario: this.recipient.trim(),
        telefonoDestinatario: this.phone.trim(), franja: this.timeSlot
      } : {}) }
    };
    const fingerprint = JSON.stringify(input);
    if (fingerprint !== this.lastInput) {
      this.lastInput = fingerprint;
      this.requestKey = crypto.randomUUID();
    }
    this.saving.set(true);
    this.saveError.set('');
    try {
      const order = await this.admin.registerOrder(input, this.requestKey);
      this.open.set(false);
      this.lastInput = '';
      this.selectCustomer('');
      this.note = '';
      this.lines = [];
      this.addLine();
      this.registered.emit(order);
    } catch (error) {
      this.saveError.set(error instanceof Error ? error.message : 'No se pudo registrar el pedido.');
      await this.loadOptions();
    } finally {
      this.saving.set(false);
    }
  }
}
