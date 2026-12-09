import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../models/auth.service';
import { CustomerService } from '../../models/customer.service';
import { Address, DestinationsMap, Invoice, Order } from '../../models/domain.model';
import { NotificationService } from '../../models/notification.service';
import { OrderCardViewComponent } from '../../views/order-card/order-card-view.component';

@Component({
  selector: 'app-account-page',
  standalone: true,
  imports: [ReactiveFormsModule, OrderCardViewComponent],
  template: `
    <div class="container py-5">
      <div class="mb-4">
        <p class="eyebrow mb-1">Portal del cliente</p>
        <h1 class="h2 mb-1">Mi cuenta</h1>
        @if (auth.user(); as user) {
          <p class="text-muted mb-0">{{ user.nombre }} {{ user.apellido }} · {{ user.correo }}</p>
        }
      </div>

      <div class="row g-4">
        <div class="col-lg-5">
          <section class="card shadow-sm">
            <div class="card-body p-4">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h2 class="h5 mb-0">Mis direcciones</h2>
                <button type="button" class="btn btn-sm btn-violetta" (click)="startAddressCreate()">
                  + Nueva dirección
                </button>
              </div>

              @if (addressFeedback()) {
                <div class="alert alert-info py-2 small">{{ addressFeedback() }}</div>
              }

              @if (editingAddressOpen()) {
                <form class="p-3 mb-3 border rounded bg-light" [formGroup]="addressForm" (ngSubmit)="saveAddress()">
                  <h3 class="h6 mb-2">{{ editingAddressId() ? 'Editar dirección' : 'Agregar dirección' }}</h3>
                  <div class="mb-2">
                    <label class="form-label small" for="acc-alias">Alias</label>
                    <input id="acc-alias" class="form-control form-control-sm" formControlName="alias" maxlength="30">
                  </div>
                  <div class="row g-2 mb-2">
                    <div class="col-6">
                      <label class="form-label small" for="acc-prov">Provincia</label>
                      <select id="acc-prov" class="form-select form-select-sm" formControlName="provincia" (change)="onProvinceChange()">
                        <option value="">Selecciona</option>
                        @for (prov of provinces(); track prov) {
                          <option [value]="prov">{{ prov }}</option>
                        }
                      </select>
                    </div>
                    <div class="col-6">
                      <label class="form-label small" for="acc-city">Ciudad</label>
                      <select id="acc-city" class="form-select form-select-sm" formControlName="ciudad">
                        <option value="">Selecciona</option>
                        @for (city of cities(); track city) {
                          <option [value]="city">{{ city }}</option>
                        }
                      </select>
                    </div>
                  </div>
                  <div class="mb-2">
                    <label class="form-label small" for="acc-calle1">Calle principal</label>
                    <input id="acc-calle1" class="form-control form-control-sm" formControlName="callePrincipal" maxlength="120">
                  </div>
                  <div class="mb-2">
                    <label class="form-label small" for="acc-ref">Referencia</label>
                    <input id="acc-ref" class="form-control form-control-sm" formControlName="referencia" maxlength="250">
                  </div>
                  <div class="form-check mb-2">
                    <input id="acc-main" type="checkbox" class="form-check-input" formControlName="principal">
                    <label class="form-check-label small" for="acc-main">Dirección principal</label>
                  </div>
                  <div class="d-flex gap-2">
                    <button type="submit" class="btn btn-sm btn-leaf" [disabled]="busyAddress()">Guardar</button>
                    <button type="button" class="btn btn-sm btn-outline-secondary" (click)="editingAddressOpen.set(false)">
                      Cancelar
                    </button>
                  </div>
                </form>
              }

              @if (!addresses().length) {
                <p class="small text-muted mb-0">Aún no tienes direcciones guardadas.</p>
              } @else {
                <div class="d-grid gap-2">
                  @for (addr of addresses(); track addr.id) {
                    <article class="p-3 border rounded bg-white">
                      <div class="d-flex justify-content-between align-items-start gap-2">
                        <div>
                          <strong class="d-block">
                            {{ addr.alias || addr.callePrincipal }}
                            @if (addr.principal === 'S') {
                              <span class="badge text-bg-primary ms-1">Principal</span>
                            }
                          </strong>
                          <small class="text-muted">{{ addr.callePrincipal }}, {{ addr.ciudad }}, {{ addr.provincia }}</small>
                        </div>
                        <div class="btn-group btn-group-sm">
                          <button type="button" class="btn btn-outline-secondary" (click)="editAddress(addr)">Editar</button>
                          <button type="button" class="btn btn-outline-danger" (click)="deleteAddress(addr)">Eliminar</button>
                        </div>
                      </div>
                    </article>
                  }
                </div>
              }
            </div>
          </section>
        </div>

        <div class="col-lg-7">
          <section class="card shadow-sm">
            <div class="card-body p-4">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h2 class="h5 mb-0">Mis pedidos</h2>
                <button type="button" class="btn btn-sm btn-outline-secondary" (click)="loadOrders(orderPage())">
                  Actualizar
                </button>
              </div>

              @if (ordersFeedback()) {
                <div class="alert alert-info py-2 small">{{ ordersFeedback() }}</div>
              }

              @if (!orders().length) {
                <p class="small text-muted mb-0">Aún no has realizado pedidos.</p>
              } @else {
                @for (order of orders(); track order.id) {
                  <app-order-card-view
                    [order]="order"
                    [busy]="busyOrder()"
                    [expanded]="focusedOrderId() === order.id"
                    [invoice]="invoices()[order.id] ?? null"
                    [errorMessage]="orderErrors()[order.id] ?? ''"
                    (retryPayment)="onRetryPayment($event)"
                    (confirmReceipt)="onConfirmReceipt($event)"
                    (cancelOrder)="onCancelOrder($event.orderId)"
                    (loadInvoice)="onLoadInvoice($event)"
                  />
                }

                <div class="d-flex justify-content-between align-items-center mt-3">
                  <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="orderPage() <= 1"
                    (click)="loadOrders(orderPage() - 1)">
                    Anterior
                  </button>
                  <span class="small text-muted">Página {{ orderPage() }} de {{ totalOrderPages() }}</span>
                  <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="orderPage() >= totalOrderPages()"
                    (click)="loadOrders(orderPage() + 1)">
                    Siguiente
                  </button>
                </div>
              }
            </div>
          </section>
        </div>
      </div>
    </div>
  `
})
export class AccountPageComponent implements OnInit {
  private readonly notifications = inject(NotificationService);
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly customer = inject(CustomerService);

  readonly addresses = signal<Address[]>([]);
  readonly destinations = signal<DestinationsMap>({});
  readonly provinces = signal<string[]>([]);
  readonly cities = signal<string[]>([]);
  readonly editingAddressOpen = signal(false);
  readonly editingAddressId = signal<number | null>(null);
  readonly busyAddress = signal(false);
  readonly addressFeedback = signal('');

  readonly orders = signal<Order[]>([]);
  readonly orderPage = signal(1);
  readonly totalOrderPages = signal(1);
  readonly focusedOrderId = signal('');
  readonly busyOrder = signal(false);
  readonly ordersFeedback = signal('');
  readonly invoices = signal<Record<string, Invoice | undefined>>({});
  readonly orderErrors = signal<Record<string, string | undefined>>({});

  readonly addressForm = this.fb.nonNullable.group({
    alias: ['', Validators.maxLength(30)],
    provincia: ['', Validators.required],
    ciudad: ['', Validators.required],
    callePrincipal: ['', [Validators.required, Validators.maxLength(120)]],
    referencia: ['', Validators.maxLength(250)],
    principal: [false]
  });

  ngOnInit(): void {
    void this.loadDestinations();
    void this.loadAddresses();
    void this.loadOrders(1);
  }

  startAddressCreate(): void {
    this.editingAddressId.set(null);
    this.addressForm.reset({ principal: false });
    this.cities.set([]);
    this.editingAddressOpen.set(true);
    this.addressFeedback.set('');
  }

  editAddress(addr: Address): void {
    this.editingAddressId.set(addr.id);
    this.onProvinceChange(addr.provincia);
    this.addressForm.patchValue({
      alias: addr.alias ?? '',
      provincia: addr.provincia,
      ciudad: addr.ciudad,
      callePrincipal: addr.callePrincipal,
      referencia: addr.referencia ?? '',
      principal: addr.principal === 'S'
    });
    this.editingAddressOpen.set(true);
  }

  onProvinceChange(selected?: string): void {
    const province = selected ?? this.addressForm.controls.provincia.value;
    this.cities.set(this.destinations()[province] ?? []);
    if (!selected) {
      this.addressForm.controls.ciudad.setValue('');
    }
  }

  async saveAddress(): Promise<void> {
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      return;
    }
    this.busyAddress.set(true);
    const raw = this.addressForm.getRawValue();
    const payload = { ...raw, principal: raw.principal ? ('S' as const) : ('N' as const) };
    try {
      const id = this.editingAddressId();
      if (id) {
        await this.customer.updateAddress(id, payload);
      } else {
        await this.customer.createAddress(payload);
      }
      this.editingAddressOpen.set(false);
      this.addressFeedback.set('');
      this.notifications.saved('Dirección guardada correctamente.');
      await this.loadAddresses();
    } catch (error) {
      this.addressFeedback.set(error instanceof Error ? error.message : 'No se pudo guardar.');
    } finally {
      this.busyAddress.set(false);
    }
  }

  async deleteAddress(addr: Address): Promise<void> {
    const label = addr.alias || addr.callePrincipal;
    if (!window.confirm(`¿Eliminar la dirección ${label}?`)) return;
    try {
      await this.customer.deleteAddress(addr.id);
      this.addressFeedback.set('');
      this.notifications.saved('Dirección eliminada correctamente.');
      await this.loadAddresses();
    } catch (error) {
      this.addressFeedback.set(error instanceof Error ? error.message : 'No se pudo eliminar.');
    }
  }

  async loadOrders(page: number): Promise<void> {
    try {
      const res = await this.customer.listMyOrders(page);
      this.orders.set(res.data);
      this.orderPage.set(res.page);
      this.totalOrderPages.set(res.totalPages || 1);
    } catch (error) {
      this.ordersFeedback.set(error instanceof Error ? error.message : 'Error al cargar pedidos.');
    }
  }

  async onRetryPayment(orderId: string): Promise<void> {
    await this.runOrderAction(orderId, () => this.customer.retryCardPayment(orderId));
  }

  async onConfirmReceipt(orderId: string): Promise<void> {
    await this.runOrderAction(orderId, () => this.customer.confirmReceipt(orderId));
  }

  async onCancelOrder(orderId: string): Promise<void> {
    await this.runOrderAction(orderId, () => this.customer.cancelOrder(orderId));
  }

  async onLoadInvoice(orderId: string): Promise<void> {
    try {
      const invoice = await this.customer.getOrderInvoice(orderId);
      this.invoices.update(curr => ({ ...curr, [orderId]: invoice }));
    } catch (error) {
      this.orderErrors.update(curr => ({
        ...curr,
        [orderId]: error instanceof Error ? error.message : 'No se pudo cargar el comprobante.'
      }));
    }
  }

  private async runOrderAction(orderId: string, action: () => Promise<unknown>): Promise<void> {
    this.busyOrder.set(true);
    this.orderErrors.update(curr => ({ ...curr, [orderId]: '' }));
    try {
      await action();
      this.focusedOrderId.set(orderId);
      this.ordersFeedback.set('');
      this.notifications.saved('Pedido actualizado correctamente.');
      await this.loadOrders(this.orderPage());
    } catch (error) {
      this.orderErrors.update(curr => ({
        ...curr,
        [orderId]: error instanceof Error ? error.message : 'No se pudo actualizar el pedido.'
      }));
    } finally {
      this.busyOrder.set(false);
    }
  }

  private async loadDestinations(): Promise<void> {
    try {
      const map = await this.customer.getDestinations();
      this.destinations.set(map);
      this.provinces.set(Object.keys(map).sort((a, b) => a.localeCompare(b, 'es')));
    } catch {
      // Mantiene lista vacía si falla.
    }
  }

  private async loadAddresses(): Promise<void> {
    try {
      this.addresses.set(await this.customer.listAddresses());
    } catch (error) {
      this.addressFeedback.set(error instanceof Error ? error.message : 'Error al cargar direcciones.');
    }
  }
}
