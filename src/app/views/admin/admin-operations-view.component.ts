import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ComponentStock,
  Invoice,
  OrderDelivery,
  Purchase,
  Vendor
} from '../../models/domain.model';
import { formatCalendarDate, formatDateTime, formatMoney, todayIso } from '../../models/format.util';

@Component({
  selector: 'app-admin-operations-view',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (section === 'proveedores') {
      <div class="card mb-4 shadow-sm">
        <div class="card-header bg-white"><strong>Nuevo proveedor</strong></div>
        <div class="card-body">
          <div class="row g-2">
            <div class="col-md-3"><input class="form-control form-control-sm" [(ngModel)]="newVendor.id" placeholder="RUC (13 dígitos)" maxlength="13"></div>
            <div class="col-md-4"><input class="form-control form-control-sm" [(ngModel)]="newVendor.razonSocial" placeholder="Razón social" maxlength="150"></div>
            <div class="col-md-3"><input class="form-control form-control-sm" [(ngModel)]="newVendor.contacto" placeholder="Contacto" maxlength="100"></div>
            <div class="col-md-2"><input class="form-control form-control-sm" [(ngModel)]="newVendor.telefono" placeholder="Teléfono" maxlength="15"></div>
          </div>
          <button type="button" class="btn btn-sm btn-leaf mt-2" [disabled]="busy || !newVendor.id || !newVendor.razonSocial"
            (click)="emitCreateVendor()">
            Crear proveedor
          </button>
        </div>
      </div>

      <div class="card mb-3 shadow-sm">
        <div class="card-body">
          <div class="row g-2 align-items-end">
            <div class="col-md-7">
              <label class="form-label small" for="vendor-search">Buscar proveedor por nombre</label>
              <input id="vendor-search" class="form-control form-control-sm" [(ngModel)]="vendorSearch"
                placeholder="Escribe la razón social">
            </div>
            <div class="col-md-5">
              <label class="form-label small" for="vendor-age-filter">Antigüedad</label>
              <select id="vendor-age-filter" class="form-select form-select-sm" [(ngModel)]="vendorAgeFilter">
                <option value="TODOS">Todas las antigüedades</option>
                <option value="MAS_TRES">Más de 3 años</option>
                <option value="UNO_TRES">De 1 a 3 años</option>
                <option value="MENOS_UNO">Menos de 1 año</option>
                <option value="SIN_COMPRAS">Sin compras registradas</option>
              </select>
            </div>
          </div>
          <div class="form-text">La antigüedad se calcula desde la primera compra registrada.</div>
        </div>
      </div>

      @if (!filteredVendors().length) {
        <div class="alert alert-light border">No hay proveedores que coincidan con estos filtros.</div>
      }

      @for (v of filteredVendors(); track v.id) {
        <div class="card mb-2 shadow-sm">
          <div class="card-body">
            <div class="d-flex flex-wrap justify-content-between align-items-center mb-2">
              <strong>{{ v.razonSocial }} · {{ v.id }} ({{ v.estado === 'A' ? 'Activo' : 'Inactivo' }})</strong>
              <div class="small text-muted">{{ vendorTenureLabel(v) }}</div>
              @if (isAdmin && v.estado === 'A') {
                <button type="button" class="btn btn-sm btn-outline-danger" [disabled]="busy" (click)="deactivateVendor.emit(v.id)">
                  Dar de baja
                </button>
              }
            </div>
            @if (v.estado === 'A') {
              <div class="d-flex flex-wrap gap-3 mb-2">
                @for (comp of activeComponents; track comp.id) {
                  <label class="form-check-label small">
                    <input
                      type="checkbox"
                      class="form-check-input me-1"
                      [checked]="hasVendorComp(v, comp.id)"
                      (change)="toggleVendorComp(v, comp.id)"
                    >
                    {{ comp.nombre }}
                  </label>
                }
              </div>
              <button type="button" class="btn btn-sm btn-outline-primary" [disabled]="busy"
                (click)="saveVendorComponents.emit({ id: v.id, componentes: getVendorComps(v) })">
                Guardar insumos asociados
              </button>
            }
          </div>
        </div>
      }
    }

    @if (section === 'compras') {
      <div class="card mb-4 shadow-sm">
        <div class="card-header bg-white"><strong>Registrar recepción / compra</strong></div>
        <div class="card-body">
          <div class="row g-2 mb-3">
            <div class="col-md-4">
              <label class="form-label small" for="pur-vendor">Proveedor</label>
              <select id="pur-vendor" class="form-select form-select-sm" [(ngModel)]="newPurchase.proveedorId">
                <option value="">Selecciona proveedor</option>
                @for (v of activeVendors; track v.id) {
                  <option [value]="v.id">{{ v.razonSocial }}</option>
                }
              </select>
            </div>
            <div class="col-md-4">
              <label class="form-label small" for="pur-date">Fecha de recepción</label>
              <input id="pur-date" type="date" class="form-control form-control-sm" [(ngModel)]="newPurchase.fecha" [max]="maxDate">
            </div>
            <div class="col-md-4">
              <label class="form-label small" for="pur-doc">Documento (opcional)</label>
              <input id="pur-doc" class="form-control form-control-sm" [(ngModel)]="newPurchase.numeroDocumento" maxlength="30">
            </div>
          </div>

          <div class="row g-2 align-items-end mb-2">
            <div class="col-md-4">
              <label class="form-label small" for="pur-comp">Componente</label>
              <select id="pur-comp" class="form-select form-select-sm" [ngModel]="purchaseLine.componenteId"
                (ngModelChange)="setPurchaseComponent($event)">
                <option value="">Selecciona</option>
                @for (c of allowedVendorComponents(); track c.id) {
                  <option [value]="c.id">{{ c.nombre }} ({{ unitLabel(c.unidad) }})</option>
                }
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label small" for="pur-lot">Código de lote (opcional)</label>
              <input id="pur-lot" class="form-control form-control-sm" [(ngModel)]="purchaseLine.loteId" maxlength="20">
            </div>
            <div class="col-md-2">
              <label class="form-label small" for="pur-qty">Cantidad</label>
              <input id="pur-qty" type="number" [min]="purchaseQuantityMin()" [step]="purchaseQuantityStep()"
                class="form-control form-control-sm" [(ngModel)]="purchaseLine.cantidad">
            </div>
            <div class="col-md-3">
              <label class="form-label small" for="pur-price">Costo unitario (USD)</label>
              <input id="pur-price" type="number" min="0" step="0.01" class="form-control form-control-sm" [(ngModel)]="purchaseLine.precioUnitario">
            </div>
          </div>
          <div class="form-text mb-1">{{ purchaseQuantityHelp() }}</div>
          @if (purchaseLine.componenteId && !purchaseQuantityValid()) {
            <div class="small text-danger mb-2">{{ purchaseQuantityError() }}</div>
          }

          <button type="button" class="btn btn-sm btn-leaf"
            [disabled]="busy || !newPurchase.proveedorId || !purchaseLine.componenteId || !purchaseQuantityValid()"
            (click)="submitPurchase()">
            Registrar compra
          </button>
        </div>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <h3 class="h6 mb-0">Consultar compras</h3>
        <button type="button" class="btn btn-sm btn-outline-secondary" (click)="showPurchaseFilter = !showPurchaseFilter">
          {{ showPurchaseFilter ? 'Cerrar consulta' : 'Consultar registros' }}
        </button>
      </div>
      @if (showPurchaseFilter) {
        <div class="card card-body p-3 mb-3">
          <label class="form-label small" for="purchase-query">Filtrar por compra, proveedor, documento o componente</label>
          <div class="input-group input-group-sm">
            <input id="purchase-query" class="form-control" [(ngModel)]="purchaseQuery" (keyup.enter)="applyPurchaseFilter()">
            <button type="button" class="btn btn-violetta" (click)="applyPurchaseFilter()">Buscar</button>
            <button type="button" class="btn btn-outline-secondary" (click)="clearPurchaseFilter()">Limpiar</button>
          </div>
        </div>
      }
      @if (!filteredPurchases().length) {
        <div class="alert alert-light border">No hay compras que coincidan con el filtro.</div>
      }
      @for (p of filteredPurchases(); track p.id) {
        <div class="card mb-2 shadow-sm">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <strong>{{ p.id }} · {{ p.proveedor.razonSocial }} · {{ calendar(p.fecha) }}</strong>
              <span class="badge" [class.text-bg-success]="p.estado === 'REGISTRADA'" [class.text-bg-danger]="p.estado === 'ANULADA'">
                {{ p.estado }}
              </span>
            </div>
            <table class="table table-sm table-bordered mb-2">
              <thead><tr><th>Componente</th><th>Cantidad</th><th>Costo</th><th>Lotes</th></tr></thead>
              <tbody>
                @for (d of p.detalleCompraList; track d.componenteId) {
                  <tr>
                    <td>{{ d.componente.nombre }}</td>
                    <td>{{ d.cantidad }}</td>
                    <td>{{ money(d.precioUnitario) }}</td>
                    <td>{{ formatLots(d.loteList) }}</td>
                  </tr>
                }
              </tbody>
            </table>
            @if (p.estado === 'REGISTRADA') {
              <button type="button" class="btn btn-sm btn-outline-danger" [disabled]="busy"
                (click)="revisePurchase.emit({ id: p.id, body: { estado: 'ANULADA' } })">
                Anular compra
              </button>
            }
          </div>
        </div>
      }
    }

    @if (section === 'entregas') {
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <h3 class="h6 mb-0">Consultar entregas</h3>
        <button type="button" class="btn btn-sm btn-outline-secondary" (click)="showDeliveryFilter = !showDeliveryFilter">
          {{ showDeliveryFilter ? 'Cerrar consulta' : 'Consultar registros' }}
        </button>
      </div>
      @if (showDeliveryFilter) {
        <div class="card card-body p-3 mb-3">
          <label class="form-label small" for="delivery-query">Filtrar por pedido, destinatario, ciudad, fecha o modalidad</label>
          <div class="input-group input-group-sm">
            <input id="delivery-query" class="form-control" [(ngModel)]="deliveryQuery" (keyup.enter)="applyDeliveryFilter()">
            <button type="button" class="btn btn-violetta" (click)="applyDeliveryFilter()">Buscar</button>
            <button type="button" class="btn btn-outline-secondary" (click)="clearDeliveryFilter()">Limpiar</button>
          </div>
        </div>
      }
      <div class="table-responsive">
        <table class="table table-sm table-bordered bg-white">
          <thead class="table-light">
            <tr><th>Pedido</th><th>Fecha prevista</th><th>Modalidad</th><th>Franja</th><th>Destinatario</th><th>Ciudad</th><th>Fecha real</th></tr>
          </thead>
          <tbody>
            @for (d of filteredDeliveries(); track d.pedidoId) {
              <tr>
                <td>{{ d.pedidoId }}</td>
                <td>{{ calendar(d.fechaProgramada) }}</td>
                <td>{{ d.tipo }}</td>
                <td>{{ d.franja || '—' }}</td>
                <td>{{ d.nombreDestinatario || '—' }}</td>
                <td>{{ d.ciudad || '—' }}</td>
                <td>{{ date(d.fechaReal) }}</td>
              </tr>
            }
            @if (!filteredDeliveries().length) {
              <tr><td colspan="7" class="text-center text-muted">No hay entregas que coincidan con el filtro.</td></tr>
            }
          </tbody>
        </table>
      </div>
    }

    @if (section === 'facturas') {
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <h3 class="h6 mb-0">Consultar comprobantes</h3>
        <button type="button" class="btn btn-sm btn-outline-secondary" (click)="showInvoiceFilter = !showInvoiceFilter">
          {{ showInvoiceFilter ? 'Cerrar consulta' : 'Consultar registros' }}
        </button>
      </div>
      @if (showInvoiceFilter) {
        <div class="card card-body p-3 mb-3">
          <label class="form-label small" for="invoice-query">Filtrar por comprobante, pedido, cliente o estado</label>
          <div class="input-group input-group-sm">
            <input id="invoice-query" class="form-control" [(ngModel)]="invoiceQuery" (keyup.enter)="applyInvoiceFilter()">
            <button type="button" class="btn btn-violetta" (click)="applyInvoiceFilter()">Buscar</button>
            <button type="button" class="btn btn-outline-secondary" (click)="clearInvoiceFilter()">Limpiar</button>
          </div>
        </div>
      }
      <div class="table-responsive">
        <table class="table table-sm table-bordered bg-white align-middle">
          <thead class="table-light">
            <tr><th>Comprobante</th><th>Pedido</th><th>Emisión</th><th>Importe</th><th>Estado</th><th>Acción</th></tr>
          </thead>
          <tbody>
            @for (inv of filteredInvoices(); track inv.id) {
              <tr>
                <td>{{ inv.id }}</td>
                <td>{{ inv.pedidoId }}</td>
                <td>{{ date(inv.fecha) }}</td>
                <td>{{ money(inv.total) }}</td>
                <td>{{ inv.estado }}</td>
                <td>
                  @if (inv.estado === 'EMITIDA') {
                    <button type="button" class="btn btn-sm btn-outline-danger" [disabled]="busy" (click)="annulInvoice.emit(inv.id)">
                      Anular
                    </button>
                  } @else { — }
                </td>
              </tr>
            }
            @if (!filteredInvoices().length) {
              <tr><td colspan="6" class="text-center text-muted">No hay comprobantes que coincidan con el filtro.</td></tr>
            }
          </tbody>
        </table>
      </div>
    }
  `
})
export class AdminOperationsViewComponent {
  @Input() section: 'proveedores' | 'compras' | 'entregas' | 'facturas' = 'proveedores';
  @Input() vendors: Vendor[] = [];
  @Input() components: ComponentStock[] = [];
  @Input() purchases: Purchase[] = [];
  @Input() deliveries: OrderDelivery[] = [];
  @Input() invoices: Invoice[] = [];
  @Input() isAdmin = false;
  @Input() busy = false;

  @Output() createVendor = new EventEmitter<Record<string, unknown>>();
  @Output() saveVendorComponents = new EventEmitter<{ id: string; componentes: string[] }>();
  @Output() deactivateVendor = new EventEmitter<string>();
  @Output() createPurchase = new EventEmitter<Record<string, unknown>>();
  @Output() revisePurchase = new EventEmitter<{ id: string; body: Record<string, unknown> }>();
  @Output() annulInvoice = new EventEmitter<string>();

  maxDate = todayIso();
  newVendor = { id: '', razonSocial: '', contacto: '', telefono: '' };
  newPurchase = { proveedorId: '', fecha: todayIso(), numeroDocumento: '' };
  purchaseLine = { componenteId: '', loteId: '', cantidad: 1, precioUnitario: 1 };
  vendorCompDraft: Record<string, Set<string>> = {};
  vendorSearch = '';
  vendorAgeFilter = 'TODOS';
  showPurchaseFilter = false;
  showDeliveryFilter = false;
  showInvoiceFilter = false;
  purchaseQuery = '';
  purchaseFilter = '';
  deliveryQuery = '';
  deliveryFilter = '';
  invoiceQuery = '';
  invoiceFilter = '';

  money = formatMoney;
  date = formatDateTime;
  calendar = formatCalendarDate;

  get activeComponents(): ComponentStock[] {
    return this.components.filter(c => c.estado === 'A');
  }

  get activeVendors(): Vendor[] {
    return this.vendors.filter(v => v.estado === 'A');
  }

  formatLots(list: { id: string }[]): string {
    return list.map(l => l.id).join(', ');
  }

  filteredVendors(): Vendor[] {
    const query = this.vendorSearch.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
    return this.vendors.filter(vendor => {
      const name = vendor.razonSocial.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
      if (query && !name.includes(query)) return false;
      if (this.vendorAgeFilter === 'TODOS') return true;
      const years = this.vendorAgeYears(vendor);
      if (this.vendorAgeFilter === 'SIN_COMPRAS') return years === null;
      if (years === null) return false;
      if (this.vendorAgeFilter === 'MAS_TRES') return years >= 3;
      if (this.vendorAgeFilter === 'UNO_TRES') return years >= 1 && years < 3;
      return years < 1;
    });
  }

  filteredPurchases(): Purchase[] {
    return this.purchases.filter(purchase => this.matches(this.purchaseFilter, [
      purchase.id, purchase.proveedor.razonSocial, purchase.fecha, purchase.numeroDocumento,
      purchase.observacion, purchase.estado,
      ...purchase.detalleCompraList.flatMap(line => [
        line.componenteId, line.componente.nombre, ...line.loteList.map(lot => lot.id)
      ])
    ]));
  }

  filteredDeliveries(): OrderDelivery[] {
    return this.deliveries.filter(delivery => this.matches(this.deliveryFilter, [
      delivery.pedidoId, delivery.fechaProgramada, delivery.tipo, delivery.franja,
      delivery.nombreDestinatario, delivery.telefonoDestinatario, delivery.provincia,
      delivery.ciudad, delivery.callePrincipal, delivery.fechaReal
    ]));
  }

  filteredInvoices(): Invoice[] {
    return this.invoices.filter(invoice => this.matches(this.invoiceFilter, [
      invoice.id, invoice.pedidoId, invoice.fecha, invoice.identificacion,
      invoice.nombreRazonSocial, invoice.direccion, invoice.total, invoice.estado
    ]));
  }

  applyPurchaseFilter(): void { this.purchaseFilter = this.purchaseQuery; }
  clearPurchaseFilter(): void { this.purchaseQuery = ''; this.purchaseFilter = ''; }
  applyDeliveryFilter(): void { this.deliveryFilter = this.deliveryQuery; }
  clearDeliveryFilter(): void { this.deliveryQuery = ''; this.deliveryFilter = ''; }
  applyInvoiceFilter(): void { this.invoiceFilter = this.invoiceQuery; }
  clearInvoiceFilter(): void { this.invoiceQuery = ''; this.invoiceFilter = ''; }

  private matches(query: string, values: unknown[]): boolean {
    const normalizedQuery = this.normalize(query);
    return !normalizedQuery || values.some(value => this.normalize(String(value ?? '')).includes(normalizedQuery));
  }

  private normalize(value: string): string {
    return value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
  }

  vendorTenureLabel(vendor: Vendor): string {
    return vendor.antiguedadDesde
      ? `Proveedor desde ${this.calendar(vendor.antiguedadDesde)}`
      : 'Sin compras registradas';
  }

  private vendorAgeYears(vendor: Vendor): number | null {
    if (!vendor.antiguedadDesde) return null;
    const start = new Date(vendor.antiguedadDesde);
    if (Number.isNaN(start.getTime())) return null;
    return Math.max(0, (Date.now() - start.getTime()) / (365.2425 * 24 * 60 * 60 * 1000));
  }

  allowedVendorComponents(): ComponentStock[] {
    const vendor = this.vendors.find(v => v.id === this.newPurchase.proveedorId);
    if (!vendor) return [];
    const allowed = new Set(vendor.proveedorComponenteList.filter(l => l.estado === 'A').map(l => l.componenteId));
    return this.activeComponents.filter(c => allowed.has(c.id));
  }

  private selectedPurchaseComponent(): ComponentStock | undefined {
    return this.components.find(component => component.id === this.purchaseLine.componenteId);
  }

  unitLabel(unit: string): string {
    const labels: Record<string, string> = {
      TALLO: 'tallos', UNIDAD: 'unidades', METRO: 'metros', PAQUETE: 'paquetes'
    };
    return labels[unit] ?? unit.toLowerCase();
  }

  purchaseQuantityStep(): number {
    return this.selectedPurchaseComponent()?.unidad === 'METRO' ? 0.01 : 1;
  }

  purchaseQuantityMin(): number {
    return this.selectedPurchaseComponent()?.unidad === 'METRO' ? 0.01 : 1;
  }

  purchaseQuantityHelp(): string {
    const component = this.selectedPurchaseComponent();
    if (!component) return 'Selecciona un insumo para ver cómo se cuenta.';
    return component.unidad === 'METRO'
      ? 'Metros: permite decimales.'
      : `${this.unitLabel(component.unidad)}: ingresa un número entero.`;
  }

  purchaseQuantityValid(): boolean {
    const component = this.selectedPurchaseComponent();
    const quantity = Number(this.purchaseLine.cantidad);
    return !!component && Number.isFinite(quantity) && quantity > 0
      && (component.unidad === 'METRO' || Number.isInteger(quantity));
  }

  purchaseQuantityError(): string {
    const component = this.selectedPurchaseComponent();
    if (!component) return 'Selecciona un insumo válido.';
    return component.unidad === 'METRO'
      ? 'Ingresa una cantidad de metros mayor que cero.'
      : `La cantidad debe ser un número entero de ${this.unitLabel(component.unidad)}.`;
  }

  setPurchaseComponent(id: string): void {
    this.purchaseLine.componenteId = id;
    const component = this.selectedPurchaseComponent();
    if (component && component.unidad !== 'METRO' && !Number.isInteger(Number(this.purchaseLine.cantidad))) {
      this.purchaseLine.cantidad = Math.max(1, Math.round(Number(this.purchaseLine.cantidad) || 1));
    }
  }

  hasVendorComp(vendor: Vendor, compId: string): boolean {
    if (!this.vendorCompDraft[vendor.id]) {
      this.vendorCompDraft[vendor.id] = new Set(
        vendor.proveedorComponenteList.filter(l => l.estado === 'A').map(l => l.componenteId)
      );
    }
    return this.vendorCompDraft[vendor.id].has(compId);
  }

  toggleVendorComp(vendor: Vendor, compId: string): void {
    this.hasVendorComp(vendor, compId);
    const set = this.vendorCompDraft[vendor.id];
    if (set.has(compId)) set.delete(compId);
    else set.add(compId);
  }

  getVendorComps(vendor: Vendor): string[] {
    this.hasVendorComp(vendor, '');
    return [...this.vendorCompDraft[vendor.id]];
  }

  emitCreateVendor(): void {
    this.createVendor.emit({ ...this.newVendor });
  }

  submitPurchase(): void {
    this.createPurchase.emit({
      proveedorId: this.newPurchase.proveedorId,
      fecha: this.newPurchase.fecha,
      numeroDocumento: this.newPurchase.numeroDocumento.trim() || undefined,
      detalles: [
        {
          componenteId: this.purchaseLine.componenteId,
          precioUnitario: Number(this.purchaseLine.precioUnitario),
          lotes: [
            {
              cantidad: Number(this.purchaseLine.cantidad),
              ...(this.purchaseLine.loteId.trim() ? { id: this.purchaseLine.loteId.trim().toUpperCase() } : {})
            }
          ]
        }
      ]
    });
  }
}
