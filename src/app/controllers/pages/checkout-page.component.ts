import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../models/auth.service';
import { CartService } from '../../models/cart.service';
import { CatalogService } from '../../models/catalog.service';
import { CustomerService } from '../../models/customer.service';
import { Address, DestinationsMap } from '../../models/domain.model';
import { formatMoney, todayIso } from '../../models/format.util';
import { cardExpiryValidator, cardNumberValidator } from '../../models/payment-validation.util';

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, RouterLink],
  template: `
    <div class="container py-5">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <p class="eyebrow mb-1">Último paso</p>
          <h1 class="h2 mb-0">Finalizar pedido</h1>
        </div>
        <a class="btn btn-outline-secondary btn-sm" routerLink="/">Volver al catálogo</a>
      </div>

      @if (confirmedOrderId()) {
        <div class="alert alert-success shadow-sm">
          <h2 class="h5">Pago simulado confirmado</h2>
          <p class="mb-2">Tu pedido <strong>#{{ confirmedOrderId() }}</strong> fue registrado correctamente.</p>
          <a class="btn btn-leaf btn-sm" routerLink="/mi-cuenta">Ver estado en Mis pedidos</a>
        </div>
      }

      @if (!cart.cart().items.length && !confirmedOrderId()) {
        <div class="alert alert-info">
          Tu carrito está vacío. <a routerLink="/">Explora el catálogo</a> para agregar un arreglo antes de pagar.
        </div>
      } @else if (cart.cart().items.length) {
        <div class="row g-4">
          <div class="col-lg-7">
            <div class="card shadow-sm">
              <div class="card-body p-4">
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <h2 class="h5 mb-0">Datos de entrega</h2>
                  <button type="button" class="btn btn-sm btn-outline-primary" (click)="toggleNewAddress()">
                    {{ showAddressForm() ? 'Ocultar formulario' : '+ Agregar dirección' }}
                  </button>
                </div>

                @if (showAddressForm()) {
                  <form class="p-3 mb-4 border rounded bg-light" [formGroup]="addressForm" (ngSubmit)="saveNewAddress()">
                    <h3 class="h6 mb-3">Nueva dirección de entrega</h3>
                    @if (addressError()) {
                      <div class="alert alert-danger py-2 small">{{ addressError() }}</div>
                    }
                    <div class="row g-2">
                      <div class="col-md-4">
                        <label class="form-label small" for="addr-alias">Alias</label>
                        <input id="addr-alias" class="form-control form-control-sm" formControlName="alias" maxlength="30" placeholder="Casa, oficina…">
                      </div>
                      <div class="col-md-4">
                        <label class="form-label small" for="addr-prov">Provincia</label>
                        <select id="addr-prov" class="form-select form-select-sm" formControlName="provincia" (change)="onProvinceChange()">
                          <option value="">Selecciona provincia</option>
                          @for (prov of provinces(); track prov) {
                            <option [value]="prov">{{ prov }}</option>
                          }
                        </select>
                      </div>
                      <div class="col-md-4">
                        <label class="form-label small" for="addr-city">Ciudad</label>
                        <select id="addr-city" class="form-select form-select-sm" formControlName="ciudad">
                          <option value="">Selecciona ciudad</option>
                          @for (city of cities(); track city) {
                            <option [value]="city">{{ city }}</option>
                          }
                        </select>
                      </div>
                      <div class="col-md-6">
                        <label class="form-label small" for="addr-calle1">Calle principal</label>
                        <input id="addr-calle1" class="form-control form-control-sm" formControlName="callePrincipal" maxlength="120">
                      </div>
                      <div class="col-md-6">
                        <label class="form-label small" for="addr-calle2">Calle secundaria (opcional)</label>
                        <input id="addr-calle2" class="form-control form-control-sm" formControlName="calleSecundaria" maxlength="120">
                      </div>
                      <div class="col-md-4">
                        <label class="form-label small" for="addr-sector">Sector (opcional)</label>
                        <input id="addr-sector" class="form-control form-control-sm" formControlName="sector" maxlength="80">
                      </div>
                      <div class="col-md-3">
                        <label class="form-label small" for="addr-num">Número</label>
                        <input id="addr-num" class="form-control form-control-sm" formControlName="numeroDomicilio" maxlength="20">
                      </div>
                      <div class="col-md-5">
                        <label class="form-label small" for="addr-ref">Referencia</label>
                        <input id="addr-ref" class="form-control form-control-sm" formControlName="referencia" maxlength="250">
                      </div>
                    </div>
                    <div class="form-check mt-2">
                      <input id="addr-main" type="checkbox" class="form-check-input" formControlName="principal">
                      <label class="form-check-label small" for="addr-main">Usar como dirección principal</label>
                    </div>
                    <button type="submit" class="btn btn-leaf btn-sm mt-3" [disabled]="savingAddress()">
                      {{ savingAddress() ? 'Guardando…' : 'Guardar dirección' }}
                    </button>
                  </form>
                }

                @if (errorMessage()) {
                  <div class="alert alert-danger small" role="alert">{{ errorMessage() }}</div>
                }

                <form [formGroup]="checkoutForm" (ngSubmit)="submitOrder()">
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label" for="chk-fecha">Fecha de entrega</label>
                      <input id="chk-fecha" type="date" class="form-control" formControlName="fechaProgramada" [min]="minDate">
                    </div>
                    <div class="col-md-6">
                      <label class="form-label" for="chk-franja">Horario</label>
                      <select id="chk-franja" class="form-select" formControlName="franja">
                        @for (slot of slots(); track slot) {
                          <option [value]="slot">{{ slotLabel(slot) }}</option>
                        }
                      </select>
                    </div>
                    <div class="col-12">
                      <label class="form-label" for="chk-dir">Dirección guardada</label>
                      <select id="chk-dir" class="form-select" formControlName="direccionId">
                        <option value="">Selecciona una dirección</option>
                        @for (addr of addresses(); track addr.id) {
                          <option [value]="addr.id">
                            {{ addr.alias || addr.callePrincipal }} · {{ addr.ciudad }}
                          </option>
                        }
                      </select>
                    </div>
                    <div class="col-md-7">
                      <label class="form-label" for="chk-dest">Destinatario</label>
                      <input id="chk-dest" class="form-control" formControlName="nombreDestinatario" maxlength="100">
                    </div>
                    <div class="col-md-5">
                      <label class="form-label" for="chk-tel">Teléfono del destinatario</label>
                      <input id="chk-tel" type="tel" class="form-control" formControlName="telefonoDestinatario" maxlength="15">
                    </div>
                    <div class="col-12">
                      <label class="form-label" for="chk-obs">Observaciones (opcional)</label>
                      <textarea id="chk-obs" class="form-control" rows="2" formControlName="observacion" maxlength="500"></textarea>
                    </div>
                  </div>

                  <hr class="my-4">
                  <h3 class="h6 mb-3">Dedicatorias (opcional)</h3>
                  @for (item of cart.cart().items; track item.producto.id) {
                    <div class="mb-2">
                      <label class="form-label small" [for]="'msg-' + item.producto.id">
                        Para {{ item.producto.nombre }}
                      </label>
                      <input
                        [id]="'msg-' + item.producto.id"
                        class="form-control form-control-sm"
                        maxlength="250"
                        [ngModel]="dedications[item.producto.id] || ''"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="dedications[item.producto.id] = $event"
                      >
                    </div>
                  }

                  <p class="small text-muted mt-3 mb-3">Pago simulado con tarjeta para la demostración académica.</p>
                  <h3 class="h6 mb-2">Datos de tarjeta de demostración</h3>
                  <div class="alert alert-info py-2 small" role="note">
                    Usa datos ficticios. No escribas una tarjeta real: estos campos solo se validan en el navegador y nunca se envían ni se guardan.
                  </div>
                  <div class="row g-3 mb-3">
                    <div class="col-12">
                      <label class="form-label" for="card-number">Número de tarjeta</label>
                      <input id="card-number" class="form-control" type="text" inputmode="numeric" autocomplete="off" maxlength="23"
                        placeholder="4242 4242 4242 4242" formControlName="cardNumber">
                      @if (checkoutForm.controls.cardNumber.touched && checkoutForm.controls.cardNumber.invalid) {
                        <small class="text-danger">Ingresa un número ficticio válido de 13 a 19 dígitos.</small>
                      }
                    </div>
                    <div class="col-md-6">
                      <label class="form-label" for="card-holder">Titular</label>
                      <input id="card-holder" class="form-control" type="text" autocomplete="off" maxlength="80" formControlName="cardHolder">
                      @if (checkoutForm.controls.cardHolder.touched && checkoutForm.controls.cardHolder.invalid) {
                        <small class="text-danger">Ingresa el nombre del titular.</small>
                      }
                    </div>
                    <div class="col-md-3">
                      <label class="form-label" for="card-expiry">Expiración MM/AA</label>
                      <input id="card-expiry" class="form-control" type="text" inputmode="numeric" autocomplete="off" maxlength="5"
                        placeholder="12/30" formControlName="cardExpiry">
                      @if (checkoutForm.controls.cardExpiry.touched && checkoutForm.controls.cardExpiry.invalid) {
                        <small class="text-danger">Usa un mes vigente en formato MM/AA.</small>
                      }
                    </div>
                    <div class="col-md-3">
                      <label class="form-label" for="card-cvv">CVV ficticio</label>
                      <input id="card-cvv" class="form-control" type="password" inputmode="numeric" autocomplete="off" maxlength="4" formControlName="cardCvv">
                      @if (checkoutForm.controls.cardCvv.touched && checkoutForm.controls.cardCvv.invalid) {
                        <small class="text-danger">Usa 3 o 4 dígitos de demostración.</small>
                      }
                    </div>
                  </div>
                  <p class="small text-muted mt-3 mb-3">El pago es simulado; el servidor no procesa ni almacena datos de tarjeta.</p>
                  <button type="submit" class="btn btn-violetta btn-lg w-100" [disabled]="submitting()">
                    {{ submitting() ? 'Procesando pago simulado…' : 'Pagar ' + money(cart.cart().total) }}
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div class="col-lg-5">
            <div class="card shadow-sm">
              <div class="card-body p-4">
                <h2 class="h5 mb-3">Resumen del carrito</h2>
                <ul class="list-group list-group-flush mb-3">
                  @for (item of cart.cart().items; track item.producto.id) {
                    <li class="list-group-item px-0 d-flex justify-content-between">
                      <span>{{ item.cantidad }} × {{ item.producto.nombre }}</span>
                      <strong>{{ money(item.totalLinea) }}</strong>
                    </li>
                  }
                </ul>
                <div class="d-flex justify-content-between small mb-1">
                  <span>Subtotal</span><strong>{{ money(cart.cart().subtotal) }}</strong>
                </div>
                <div class="d-flex justify-content-between small mb-2">
                  <span>Envío</span><strong>{{ money(cart.cart().envio) }}</strong>
                </div>
                <div class="d-flex justify-content-between fs-5 border-top pt-2">
                  <strong>Total</strong><strong class="text-violetta">{{ money(cart.cart().total) }}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class CheckoutPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  private readonly catalog = inject(CatalogService);
  private readonly customer = inject(CustomerService);

  readonly minDate = todayIso();
  readonly addresses = signal<Address[]>([]);
  readonly slots = signal<string[]>([]);
  readonly destinations = signal<DestinationsMap>({});
  readonly provinces = signal<string[]>([]);
  readonly cities = signal<string[]>([]);
  readonly showAddressForm = signal(false);
  readonly savingAddress = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly addressError = signal('');
  readonly confirmedOrderId = signal('');

  dedications: Record<string, string> = {};
  private idempotencyKey = '';
  money = formatMoney;

  readonly checkoutForm = this.fb.nonNullable.group({
    fechaProgramada: [todayIso(), Validators.required],
    franja: ['MANANA', Validators.required],
    direccionId: ['', Validators.required],
    nombreDestinatario: ['', [Validators.required, Validators.maxLength(100)]],
    telefonoDestinatario: ['', [Validators.required, Validators.maxLength(15)]],
    observacion: ['', Validators.maxLength(500)],
    cardNumber: ['', [Validators.required, cardNumberValidator]],
    cardHolder: ['', [Validators.required, Validators.maxLength(80), Validators.pattern(/^[\p{L} .'-]+$/u)]],
    cardExpiry: ['', [Validators.required, cardExpiryValidator]],
    cardCvv: ['', [Validators.required, Validators.pattern(/^\d{3,4}$/)]]
  });

  readonly addressForm = this.fb.nonNullable.group({
    alias: ['', Validators.maxLength(30)],
    provincia: ['', Validators.required],
    ciudad: ['', Validators.required],
    callePrincipal: ['', [Validators.required, Validators.maxLength(120)]],
    calleSecundaria: ['', Validators.maxLength(120)],
    sector: ['', Validators.maxLength(80)],
    numeroDomicilio: ['', Validators.maxLength(20)],
    referencia: ['', Validators.maxLength(250)],
    principal: [false]
  });

  ngOnInit(): void {
    const user = this.auth.user();
    if (user) {
      this.checkoutForm.patchValue({
        nombreDestinatario: `${user.nombre} ${user.apellido}`,
        telefonoDestinatario: user.telefono ?? ''
      });
    }
    void this.loadInitialData();
  }

  slotLabel(slot: string): string {
    return ({ MANANA: 'Mañana', TARDE: 'Tarde', NOCHE: 'Noche' } as Record<string, string>)[slot] ?? slot;
  }

  toggleNewAddress(): void {
    this.showAddressForm.update(v => !v);
    this.addressError.set('');
  }

  onProvinceChange(): void {
    const province = this.addressForm.controls.provincia.value;
    const list = this.destinations()[province] ?? [];
    this.cities.set(list);
    this.addressForm.controls.ciudad.setValue('');
  }

  async saveNewAddress(): Promise<void> {
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      this.addressError.set('Completa los campos obligatorios de la dirección.');
      return;
    }
    this.savingAddress.set(true);
    this.addressError.set('');
    try {
      const raw = this.addressForm.getRawValue();
      const created = await this.customer.createAddress({
        ...raw,
        principal: raw.principal ? 'S' : 'N'
      });
      await this.loadAddresses(created.id);
      this.addressForm.reset({ principal: false });
      this.showAddressForm.set(false);
    } catch (error) {
      this.addressError.set(error instanceof Error ? error.message : 'No se pudo guardar la dirección.');
    } finally {
      this.savingAddress.set(false);
    }
  }

  async submitOrder(): Promise<void> {
    if (this.checkoutForm.invalid) {
      this.checkoutForm.markAllAsTouched();
      this.errorMessage.set('Revisa los datos de entrega y los campos de tarjeta ficticia.');
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set('');
    this.idempotencyKey ||= crypto.randomUUID();
    const raw = this.checkoutForm.getRawValue();
    const dedicatorias = this.cart.cart().items
      .map(item => ({
        productoId: item.producto.id,
        mensaje: (this.dedications[item.producto.id] ?? '').trim()
      }))
      .filter(entry => entry.mensaje.length > 0);

    try {
      const order = await this.customer.checkout(
        {
          metodoPago: 'TARJETA',
          observacion: raw.observacion.trim() || undefined,
          entrega: {
            tipo: 'DOMICILIO',
            direccionId: Number(raw.direccionId),
            fechaProgramada: raw.fechaProgramada,
            franja: raw.franja,
            nombreDestinatario: raw.nombreDestinatario.trim(),
            telefonoDestinatario: raw.telefonoDestinatario.trim()
          },
          dedicatorias
        },
        this.idempotencyKey
      );
      this.confirmedOrderId.set(order.id);
      this.checkoutForm.patchValue({ cardNumber: '', cardHolder: '', cardExpiry: '', cardCvv: '' });
      this.idempotencyKey = '';
      this.dedications = {};
      this.cart.reset();
      void this.catalog.loadCatalog();
    } catch (error) {
      this.idempotencyKey = '';
      this.errorMessage.set(error instanceof Error ? error.message : 'No se pudo completar el pedido.');
    } finally {
      this.submitting.set(false);
    }
  }

  private async loadInitialData(): Promise<void> {
    try {
      const [options, destinations] = await Promise.all([
        this.catalog.loadOptions(),
        this.customer.getDestinations()
      ]);
      this.slots.set(options.franjas);
      if (options.franjas.length) {
        this.checkoutForm.controls.franja.setValue(options.franjas[0]);
      }
      this.destinations.set(destinations);
      this.provinces.set(Object.keys(destinations).sort((a, b) => a.localeCompare(b, 'es')));
      await this.loadAddresses();
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Error al cargar datos de entrega.');
    }
  }

  private async loadAddresses(preferredId?: number): Promise<void> {
    const rows = await this.customer.listAddresses();
    this.addresses.set(rows);
    const chosen =
      rows.find(r => r.id === preferredId) ??
      rows.find(r => r.principal === 'S') ??
      rows[0];
    if (chosen) {
      this.checkoutForm.controls.direccionId.setValue(String(chosen.id));
    }
  }
}
