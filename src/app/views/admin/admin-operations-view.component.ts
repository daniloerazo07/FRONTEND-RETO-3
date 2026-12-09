import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ComponentStock,
  Invoice,
  OrderDelivery,
  Purchase,
  Vendor
} from '../../models/domain.model';
import { formatCalendarDate, formatDateTime, formatMoney, todayIso } from '../../models/format.util';
import { AdminTableComponent } from './admin-table.component';
import { AdminFormSave, CloseOnSaveDirective } from './close-on-save.directive';

@Component({
  selector: 'app-admin-operations-view',
  standalone: true,
  imports: [FormsModule, TitleCasePipe, AdminTableComponent, CloseOnSaveDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (section === 'proveedores') {
      <details class="record-query mb-3" [appCloseOnSave]="vendorFormSaved">
        <summary>Nuevo proveedor</summary>
        <div class="record-query__content">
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
      </details>

      <details class="record-query mb-3">
        <summary>Consultar registros de proveedor</summary>
        <div class="record-query__content">
          <div class="row g-3">
            <div class="col-md-6 col-xl-3">
              <label class="form-label small" for="vendor-filter-id">Proveedor</label>
              <select id="vendor-filter-id" class="form-select" [(ngModel)]="vendorFilterDraft.proveedorId">
                <option value="">Todos los proveedores</option>
                @for (vendor of vendors; track vendor.id) {
                  <option [value]="vendor.id">{{ vendor.razonSocial }} · {{ vendor.id }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-xl-3">
              <label class="form-label small" for="vendor-filter-component">Componente</label>
              <select id="vendor-filter-component" class="form-select" [(ngModel)]="vendorFilterDraft.componenteId">
                <option value="">Todos los componentes</option>
                @for (component of components; track component.id) {
                  <option [value]="component.id">{{ component.nombre }} · {{ component.id }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-xl-3">
              <label class="form-label small" for="vendor-filter-tenure">Antigüedad comercial</label>
              <select id="vendor-filter-tenure" class="form-select" [(ngModel)]="vendorFilterDraft.antiguedad">
                <option value="TODOS">Todas las antigüedades</option>
                <option value="MAS_TRES">3 años o más</option>
                <option value="UNO_TRES">De 1 a menos de 3 años</option>
                <option value="MENOS_UNO">Menos de 1 año</option>
                <option value="SIN_COMPRAS">Sin compras registradas</option>
              </select>
            </div>
            <div class="col-md-6 col-xl-3">
              <label class="form-label small" for="vendor-filter-state">Estado</label>
              <select id="vendor-filter-state" class="form-select" [(ngModel)]="vendorFilterDraft.estado">
                <option value="">Todos los estados</option>
                <option value="A">Activo</option>
                <option value="I">Inactivo</option>
              </select>
            </div>
            <div class="col-12">
              <p class="form-text">La antigüedad se calcula desde la primera compra registrada.</p>
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="btn btn-violetta" (click)="applyVendorFilter()">Buscar registros</button>
                <button type="button" class="btn btn-outline-secondary" (click)="clearVendorFilter()">Limpiar filtros</button>
              </div>
            </div>
          </div>
          <p class="record-query__result" aria-live="polite">{{ resultSummary(filteredVendors().length) }}</p>
        </div>
      </details>

      <app-admin-table heading="Registro de proveedores">
        <table class="table">
          <thead>
            <tr><th scope="col">Proveedor</th><th scope="col">Antigüedad comercial</th><th scope="col">Estado</th>
              <th scope="col" class="text-end">Acción</th></tr>
          </thead>
          <tbody>
            @for (v of filteredVendors(); track v.id) {
              <tr>
                <th scope="row">
                  <div>{{ v.razonSocial }}</div>
                  <div class="small text-muted fw-normal">{{ v.id }}</div>
                </th>
                <td>{{ vendorTenureLabel(v) }}</td>
                <td>
                  <span class="badge rounded-pill" [class.text-bg-success]="v.estado === 'A'"
                    [class.text-bg-secondary]="v.estado !== 'A'">{{ v.estado === 'A' ? 'Activo' : 'Inactivo' }}</span>
                </td>
                <td class="text-end">
                  @if (v.estado === 'A') {
                    <button type="button" class="btn btn-sm btn-outline-secondary text-nowrap"
                      [attr.aria-expanded]="openVendorId === v.id"
                      [attr.aria-label]="(openVendorId === v.id ? 'Cerrar insumos de ' : 'Gestionar insumos de ') + v.razonSocial"
                      [attr.aria-controls]="openVendorId === v.id ? 'vendor-panel-' + v.id : null"
                      [disabled]="busy" (click)="toggleVendor(v)">
                      {{ openVendorId === v.id ? 'Cerrar' : 'Gestionar insumos' }}
                    </button>
                  } @else { <span class="text-muted">—</span> }
                </td>
              </tr>
              @if (v.estado === 'A' && openVendorId === v.id) {
                <tr>
                  <td colspan="4" class="admin-table-detail">
                    <div class="admin-table-panel" [id]="'vendor-panel-' + v.id">
                      <fieldset [disabled]="busy">
                        <legend class="h6 fw-semibold mb-3">Insumos asociados de {{ v.razonSocial }}</legend>
                        <div class="d-flex flex-wrap gap-3 mb-3">
                          @for (comp of activeComponents; track comp.id) {
                            <label class="form-check-label small">
                              <input type="checkbox" class="form-check-input me-1" [checked]="vendorCompDraft.has(comp.id)"
                                (change)="toggleVendorComponent(comp.id)">
                              {{ comp.nombre }}
                            </label>
                          } @empty {
                            <span class="small text-muted">No hay insumos activos.</span>
                          }
                        </div>
                        <div class="d-flex flex-wrap gap-2">
                          <button type="button" class="btn btn-sm btn-leaf" (click)="submitVendorComponents(v.id)">
                            Guardar insumos asociados
                          </button>
                          @if (isAdmin) {
                            <button type="button" class="btn btn-sm btn-outline-danger" (click)="deactivateVendor.emit(v.id)">
                              Dar de baja
                            </button>
                          }
                        </div>
                      </fieldset>
                    </div>
                  </td>
                </tr>
              }
            } @empty {
              <tr><td colspan="4" class="admin-table-empty">No hay proveedores que coincidan con estos filtros.</td></tr>
            }
          </tbody>
        </table>
      </app-admin-table>
    }

    @if (section === 'compras') {
      <details class="record-query mb-3" [appCloseOnSave]="purchaseFormSaved">
        <summary>Registrar recepción / compra</summary>
        <div class="record-query__content">
          <div class="row g-2 mb-3">
            <div class="col-md-4">
              <label class="form-label small" for="pur-vendor">Proveedor</label>
              <select id="pur-vendor" class="form-select form-select-sm" [ngModel]="newPurchase.proveedorId"
                (ngModelChange)="changePurchaseVendor($event)" [disabled]="busy">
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

          @if (newPurchase.proveedorId && !allowedVendorComponents().length) {
            <p class="small text-muted">Asocia componentes activos en Proveedores antes de registrar una compra.</p>
          }
          @for (line of purchaseLines; track line; let index = $index) {
            <fieldset class="border rounded p-3 mb-3" [disabled]="busy">
              <legend class="float-none w-auto fs-6 px-1 mb-1">Componente {{ index + 1 }}</legend>
              <div class="row g-2">
                <div class="col-md-4">
                  <label class="form-label small" [for]="'pur-comp-' + index">Insumo</label>
                  <select [id]="'pur-comp-' + index" class="form-select form-select-sm" [ngModel]="line.componenteId"
                    (ngModelChange)="setPurchaseComponent(line, $event)">
                    <option value="">Selecciona</option>
                    @for (c of allowedVendorComponents(line); track c.id) {
                      <option [value]="c.id">{{ c.nombre }} ({{ unitLabel(c.unidad) }})</option>
                    }
                  </select>
                </div>
                <div class="col-md-3">
                  <label class="form-label small" [for]="'pur-lot-' + index">Lote (opcional)</label>
                  <input [id]="'pur-lot-' + index" class="form-control form-control-sm" [(ngModel)]="line.loteId" maxlength="20">
                </div>
                <div class="col-md-2">
                  <label class="form-label small" [for]="'pur-qty-' + index">Cantidad</label>
                  <input [id]="'pur-qty-' + index" type="number" [min]="purchaseQuantityStep(line)" [step]="purchaseQuantityStep(line)"
                    class="form-control form-control-sm" [(ngModel)]="line.cantidad">
                </div>
                <div class="col-md-3">
                  <label class="form-label small" [for]="'pur-price-' + index">Costo unitario (USD)</label>
                  <input [id]="'pur-price-' + index" type="number" min="0" step="0.01"
                    class="form-control form-control-sm" [(ngModel)]="line.precioUnitario">
                </div>
              </div>
              <div class="d-flex align-items-center justify-content-between gap-2">
                @if (line.componenteId) {
                  <p class="form-text mb-0" [class.text-danger]="!purchaseQuantityValid(line)">
                    {{ purchaseQuantityHelp(line) }}
                  </p>
                }
                @if (purchaseLines.length > 1) {
                  <button type="button" class="btn btn-sm btn-outline-danger ms-auto mt-2" (click)="removePurchaseLine(index)">Quitar</button>
                }
              </div>
            </fieldset>
          }

          <div class="d-flex flex-wrap gap-2">
            <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="busy || !canAddPurchaseLine()"
              (click)="addPurchaseLine()">+ Agregar componente</button>
            <button type="button" class="btn btn-sm btn-violetta" [disabled]="busy || !purchaseValid()" (click)="submitPurchase()">
              Registrar compra
            </button>
          </div>
        </div>
      </details>

      <details class="record-query mb-3">
        <summary>Consultar registros de compra</summary>
        <div class="record-query__content">
          <div class="row g-3">
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="purchase-filter-vendor">Proveedor</label>
              <select id="purchase-filter-vendor" class="form-select" [(ngModel)]="purchaseFilterDraft.proveedorId">
                <option value="">Todos los proveedores</option>
                @for (vendor of vendors; track vendor.id) {
                  <option [value]="vendor.id">{{ vendor.razonSocial }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="purchase-filter-component">Componente</label>
              <select id="purchase-filter-component" class="form-select" [(ngModel)]="purchaseFilterDraft.componenteId">
                <option value="">Todos los componentes</option>
                @for (component of components; track component.id) {
                  <option [value]="component.id">{{ component.nombre }} · {{ unitLabel(component.unidad) }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="purchase-filter-state">Estado</label>
              <select id="purchase-filter-state" class="form-select" [(ngModel)]="purchaseFilterDraft.estado">
                <option value="">Todos los estados</option>
                <option value="REGISTRADA">Registrada</option>
                <option value="ANULADA">Anulada</option>
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="purchase-filter-from">Desde</label>
              <input id="purchase-filter-from" type="date" class="form-control" [(ngModel)]="purchaseFilterDraft.desde">
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="purchase-filter-to">Hasta</label>
              <input id="purchase-filter-to" type="date" class="form-control" [(ngModel)]="purchaseFilterDraft.hasta">
            </div>
            <div class="col-12">
              @if (!purchaseDateRangeValid()) {
                <p class="small text-danger mb-2">La fecha inicial debe ser anterior o igual a la fecha final.</p>
              }
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="btn btn-violetta" [disabled]="!purchaseDateRangeValid()"
                  (click)="applyPurchaseFilter()">Buscar registros</button>
                <button type="button" class="btn btn-outline-secondary" (click)="clearPurchaseFilter()">Limpiar filtros</button>
              </div>
            </div>
          </div>
          <p class="record-query__result" aria-live="polite">{{ resultSummary(filteredPurchases().length) }}</p>
        </div>
      </details>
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
      <details class="record-query mb-3">
        <summary>Consultar registros de entrega</summary>
        <div class="record-query__content">
          <div class="row g-3">
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="delivery-filter-order">Pedido</label>
              <select id="delivery-filter-order" class="form-select" [(ngModel)]="deliveryFilterDraft.pedidoId">
                <option value="">Todos los pedidos</option>
                @for (orderId of deliveryOrderIds(); track orderId) {
                  <option [value]="orderId">{{ orderId }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="delivery-filter-type">Modalidad</label>
              <select id="delivery-filter-type" class="form-select" [(ngModel)]="deliveryFilterDraft.tipo">
                <option value="">Todas las modalidades</option>
                <option value="DOMICILIO">Entrega a domicilio</option>
                <option value="RETIRO">Retiro</option>
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="delivery-filter-province">Provincia</label>
              <select id="delivery-filter-province" class="form-select" [(ngModel)]="deliveryFilterDraft.provincia"
                (ngModelChange)="deliveryFilterDraft.ciudad = ''">
                <option value="">Todas las provincias</option>
                @for (province of deliveryProvinces(); track province) {
                  <option [value]="province">{{ province }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="delivery-filter-city">Ciudad</label>
              <select id="delivery-filter-city" class="form-select" [(ngModel)]="deliveryFilterDraft.ciudad">
                <option value="">Todas las ciudades</option>
                @for (city of deliveryCities(deliveryFilterDraft.provincia); track city) {
                  <option [value]="city">{{ city }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="delivery-filter-from">Fecha prevista desde</label>
              <input id="delivery-filter-from" type="date" class="form-control" [(ngModel)]="deliveryFilterDraft.desde">
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="delivery-filter-to">Fecha prevista hasta</label>
              <input id="delivery-filter-to" type="date" class="form-control" [(ngModel)]="deliveryFilterDraft.hasta">
            </div>
            <div class="col-12">
              @if (!deliveryDateRangeValid()) {
                <p class="small text-danger mb-2">La fecha inicial debe ser anterior o igual a la fecha final.</p>
              }
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="btn btn-violetta" [disabled]="!deliveryDateRangeValid()"
                  (click)="applyDeliveryFilter()">Buscar registros</button>
                <button type="button" class="btn btn-outline-secondary" (click)="clearDeliveryFilter()">Limpiar filtros</button>
              </div>
            </div>
          </div>
          <p class="record-query__result" aria-live="polite">{{ resultSummary(filteredDeliveries().length) }}</p>
        </div>
      </details>
      <app-admin-table heading="Agenda de entregas">
        <table class="table">
          <thead>
            <tr><th scope="col">Pedido</th><th scope="col">Fecha prevista</th><th scope="col">Modalidad</th>
              <th scope="col">Franja</th><th scope="col">Destinatario</th><th scope="col">Ciudad</th><th scope="col">Fecha real</th></tr>
          </thead>
          <tbody>
            @for (d of filteredDeliveries(); track d.pedidoId) {
              <tr>
                <th scope="row" class="text-violetta">{{ d.pedidoId }}</th>
                <td class="text-nowrap"><time [attr.datetime]="d.fechaProgramada">{{ calendar(d.fechaProgramada) }}</time></td>
                <td>{{ d.tipo === 'DOMICILIO' ? 'Domicilio' : 'Retiro' }}</td>
                <td>{{ d.franja ? (d.franja | titlecase) : '—' }}</td>
                <td>{{ d.nombreDestinatario || '—' }}</td>
                <td>{{ d.ciudad || '—' }}</td>
                <td class="text-nowrap">
                  @if (d.fechaReal; as delivered) { <time [attr.datetime]="delivered">{{ date(delivered) }}</time> } @else { — }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="admin-table-empty">No hay entregas que coincidan con el filtro.</td></tr>
            }
          </tbody>
        </table>
      </app-admin-table>
    }

    @if (section === 'facturas') {
      <details class="record-query mb-3">
        <summary>Consultar registros de factura</summary>
        <div class="record-query__content">
          <div class="row g-3">
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="invoice-filter-order">Pedido</label>
              <select id="invoice-filter-order" class="form-select" [(ngModel)]="invoiceFilterDraft.pedidoId">
                <option value="">Todos los pedidos</option>
                @for (orderId of invoiceOrderIds(); track orderId) {
                  <option [value]="orderId">{{ orderId }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="invoice-filter-state">Estado</label>
              <select id="invoice-filter-state" class="form-select" [(ngModel)]="invoiceFilterDraft.estado">
                <option value="">Todos los estados</option>
                <option value="EMITIDA">Emitida</option>
                <option value="ANULADA">Anulada</option>
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="invoice-filter-from">Emitido desde</label>
              <input id="invoice-filter-from" type="date" class="form-control" [(ngModel)]="invoiceFilterDraft.desde">
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="invoice-filter-to">Emitido hasta</label>
              <input id="invoice-filter-to" type="date" class="form-control" [(ngModel)]="invoiceFilterDraft.hasta">
            </div>
            <div class="col-md-6 col-lg-6">
              <label class="form-label small" for="invoice-filter-customer">Cliente o identificación</label>
              <input id="invoice-filter-customer" class="form-control" maxlength="150"
                placeholder="Nombre o número de identificación" [(ngModel)]="invoiceFilterDraft.cliente">
            </div>
            <div class="col-12">
              @if (!invoiceDateRangeValid()) {
                <p class="small text-danger mb-2">La fecha inicial debe ser anterior o igual a la fecha final.</p>
              }
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="btn btn-violetta" [disabled]="!invoiceDateRangeValid()"
                  (click)="applyInvoiceFilter()">Buscar registros</button>
                <button type="button" class="btn btn-outline-secondary" (click)="clearInvoiceFilter()">Limpiar filtros</button>
              </div>
            </div>
          </div>
          <p class="record-query__result" aria-live="polite">{{ resultSummary(filteredInvoices().length) }}</p>
        </div>
      </details>
      <app-admin-table heading="Registro de facturas">
        <table class="table">
          <thead>
            <tr><th scope="col">Factura</th><th scope="col">Pedido</th><th scope="col">Emisión</th>
              <th scope="col" class="text-end">Importe</th><th scope="col">Estado</th><th scope="col" class="text-end">Acción</th></tr>
          </thead>
          <tbody>
            @for (inv of filteredInvoices(); track inv.id) {
              <tr>
                <th scope="row" class="text-violetta">{{ inv.id }}</th>
                <td>{{ inv.pedidoId }}</td>
                <td class="text-nowrap"><time [attr.datetime]="inv.fecha">{{ date(inv.fecha) }}</time></td>
                <td class="text-end text-nowrap fw-semibold admin-table-number">{{ money(inv.total) }}</td>
                <td>
                  <span class="badge rounded-pill" [class.text-bg-success]="inv.estado === 'EMITIDA'"
                    [class.text-bg-secondary]="inv.estado === 'ANULADA'">{{ inv.estado === 'EMITIDA' ? 'Emitida' : 'Anulada' }}</span>
                </td>
                <td class="text-end">
                  @if (inv.estado === 'EMITIDA') {
                    <button type="button" class="btn btn-sm btn-outline-danger" [disabled]="busy" (click)="annulInvoice.emit(inv.id)">
                      Anular
                    </button>
                  } @else { — }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="admin-table-empty">No hay facturas que coincidan con el filtro.</td></tr>
            }
          </tbody>
        </table>
      </app-admin-table>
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
  @Input() set formSaved(saved: AdminFormSave | null) {
    if (saved?.form !== 'vendor') return;
    this.vendorFormSaved = saved;
    this.newVendor = { id: '', razonSocial: '', contacto: '', telefono: '' };
  }
  @Input() set createdPurchaseId(id: string) {
    if (!id) return;
    this.purchaseFormSaved = id;
    this.newPurchase = { proveedorId: this.newPurchase.proveedorId, fecha: todayIso(), numeroDocumento: '' };
    this.purchaseLines = [this.emptyPurchaseLine()];
  }
  @Input() set savedVendor(result: { id: string } | null) {
    if (result?.id === this.openVendorId) this.openVendorId = '';
  }

  @Output() createVendor = new EventEmitter<Record<string, unknown>>();
  @Output() saveVendorComponents = new EventEmitter<{ id: string; componentes: string[] }>();
  @Output() deactivateVendor = new EventEmitter<string>();
  @Output() createPurchase = new EventEmitter<Record<string, unknown>>();
  @Output() revisePurchase = new EventEmitter<{ id: string; body: Record<string, unknown> }>();
  @Output() annulInvoice = new EventEmitter<string>();

  maxDate = todayIso();
  vendorFormSaved: AdminFormSave | null = null;
  purchaseFormSaved = '';
  newVendor = { id: '', razonSocial: '', contacto: '', telefono: '' };
  newPurchase = { proveedorId: '', fecha: todayIso(), numeroDocumento: '' };
  purchaseLines: PurchaseLine[] = [this.emptyPurchaseLine()];
  openVendorId = '';
  vendorCompDraft = new Set<string>();
  vendorFilterDraft = { proveedorId: '', componenteId: '', antiguedad: 'TODOS', estado: '' };
  vendorFilter = { ...this.vendorFilterDraft };
  purchaseFilterDraft = { proveedorId: '', componenteId: '', estado: '', desde: '', hasta: '' };
  purchaseFilter = { proveedorId: '', componenteId: '', estado: '', desde: '', hasta: '' };
  deliveryFilterDraft = { pedidoId: '', tipo: '', provincia: '', ciudad: '', desde: '', hasta: '' };
  deliveryFilter = { pedidoId: '', tipo: '', provincia: '', ciudad: '', desde: '', hasta: '' };
  invoiceFilterDraft = { pedidoId: '', estado: '', desde: '', hasta: '', cliente: '' };
  invoiceFilter = { pedidoId: '', estado: '', desde: '', hasta: '', cliente: '' };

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
    const filter = this.vendorFilter;
    return this.vendors.filter(vendor => {
      if (filter.proveedorId && vendor.id !== filter.proveedorId) return false;
      if (filter.componenteId && !vendor.proveedorComponenteList.some(link =>
        link.estado === 'A' && link.componenteId === filter.componenteId)) return false;
      if (filter.estado && vendor.estado !== filter.estado) return false;
      if (filter.antiguedad === 'TODOS') return true;
      const years = this.vendorAgeYears(vendor);
      if (filter.antiguedad === 'SIN_COMPRAS') return years === null;
      if (years === null) return false;
      if (filter.antiguedad === 'MAS_TRES') return years >= 3;
      if (filter.antiguedad === 'UNO_TRES') return years >= 1 && years < 3;
      return years < 1;
    }).sort((a, b) => Number(a.estado === 'I') - Number(b.estado === 'I'));
  }

  filteredPurchases(): Purchase[] {
    const filter = this.purchaseFilter;
    return this.purchases.filter(purchase =>
      (!filter.proveedorId || purchase.proveedorId === filter.proveedorId) &&
      (!filter.estado || purchase.estado === filter.estado) &&
      (!filter.desde || purchase.fecha.slice(0, 10) >= filter.desde) &&
      (!filter.hasta || purchase.fecha.slice(0, 10) <= filter.hasta) &&
      (!filter.componenteId || purchase.detalleCompraList.some(line => line.componenteId === filter.componenteId))
    );
  }

  filteredDeliveries(): OrderDelivery[] {
    const filter = this.deliveryFilter;
    return this.deliveries.filter(delivery =>
      (!filter.pedidoId || delivery.pedidoId === filter.pedidoId) &&
      (!filter.tipo || delivery.tipo === filter.tipo) &&
      (!filter.provincia || delivery.provincia === filter.provincia) &&
      (!filter.ciudad || delivery.ciudad === filter.ciudad) &&
      (!filter.desde || delivery.fechaProgramada.slice(0, 10) >= filter.desde) &&
      (!filter.hasta || delivery.fechaProgramada.slice(0, 10) <= filter.hasta)
    );
  }

  filteredInvoices(): Invoice[] {
    const filter = this.invoiceFilter;
    const customer = this.normalize(filter.cliente);
    return this.invoices.filter(invoice =>
      (!filter.pedidoId || invoice.pedidoId === filter.pedidoId) &&
      (!filter.estado || invoice.estado === filter.estado) &&
      (!filter.desde || invoice.fecha.slice(0, 10) >= filter.desde) &&
      (!filter.hasta || invoice.fecha.slice(0, 10) <= filter.hasta) &&
      (!customer || this.normalize(`${invoice.nombreRazonSocial} ${invoice.identificacion}`).includes(customer))
    );
  }

  applyVendorFilter(): void { this.vendorFilter = { ...this.vendorFilterDraft }; }
  clearVendorFilter(): void {
    this.vendorFilterDraft = { proveedorId: '', componenteId: '', antiguedad: 'TODOS', estado: '' };
    this.vendorFilter = { ...this.vendorFilterDraft };
  }
  applyPurchaseFilter(): void {
    if (this.purchaseDateRangeValid()) this.purchaseFilter = { ...this.purchaseFilterDraft };
  }
  clearPurchaseFilter(): void {
    this.purchaseFilterDraft = { proveedorId: '', componenteId: '', estado: '', desde: '', hasta: '' };
    this.purchaseFilter = { ...this.purchaseFilterDraft };
  }
  applyDeliveryFilter(): void {
    if (this.deliveryDateRangeValid()) this.deliveryFilter = { ...this.deliveryFilterDraft };
  }
  clearDeliveryFilter(): void {
    this.deliveryFilterDraft = { pedidoId: '', tipo: '', provincia: '', ciudad: '', desde: '', hasta: '' };
    this.deliveryFilter = { ...this.deliveryFilterDraft };
  }
  applyInvoiceFilter(): void {
    if (this.invoiceDateRangeValid()) this.invoiceFilter = { ...this.invoiceFilterDraft };
  }
  clearInvoiceFilter(): void {
    this.invoiceFilterDraft = { pedidoId: '', estado: '', desde: '', hasta: '', cliente: '' };
    this.invoiceFilter = { ...this.invoiceFilterDraft };
  }

  deliveryOrderIds(): string[] {
    return [...new Set(this.deliveries.map(delivery => delivery.pedidoId).filter((id): id is string => !!id))]
      .sort((a, b) => a.localeCompare(b));
  }

  deliveryProvinces(): string[] {
    return [...new Set(this.deliveries.map(delivery => delivery.provincia).filter((value): value is string => !!value))]
      .sort((a, b) => a.localeCompare(b, 'es'));
  }

  deliveryCities(province: string): string[] {
    return [...new Set(this.deliveries
      .filter(delivery => !province || delivery.provincia === province)
      .map(delivery => delivery.ciudad)
      .filter((value): value is string => !!value))]
      .sort((a, b) => a.localeCompare(b, 'es'));
  }

  invoiceOrderIds(): string[] {
    return [...new Set(this.invoices.map(invoice => invoice.pedidoId))].sort((a, b) => a.localeCompare(b));
  }

  purchaseDateRangeValid(): boolean {
    return !this.purchaseFilterDraft.desde || !this.purchaseFilterDraft.hasta ||
      this.purchaseFilterDraft.desde <= this.purchaseFilterDraft.hasta;
  }

  deliveryDateRangeValid(): boolean {
    return !this.deliveryFilterDraft.desde || !this.deliveryFilterDraft.hasta ||
      this.deliveryFilterDraft.desde <= this.deliveryFilterDraft.hasta;
  }

  invoiceDateRangeValid(): boolean {
    return !this.invoiceFilterDraft.desde || !this.invoiceFilterDraft.hasta ||
      this.invoiceFilterDraft.desde <= this.invoiceFilterDraft.hasta;
  }

  resultSummary(count: number): string {
    return `${count} ${count === 1 ? 'registro encontrado' : 'registros encontrados'}`;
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

  allowedVendorComponents(line?: PurchaseLine): ComponentStock[] {
    const vendor = this.vendors.find(v => v.id === this.newPurchase.proveedorId);
    if (!vendor) return [];
    const allowed = new Set(vendor.proveedorComponenteList.filter(l => l.estado === 'A').map(l => l.componenteId));
    const chosen = new Set(this.purchaseLines.filter(row => row !== line).map(row => row.componenteId));
    return this.activeComponents.filter(c => allowed.has(c.id) && (!line || !chosen.has(c.id)));
  }

  private selectedPurchaseComponent(line: PurchaseLine): ComponentStock | undefined {
    return this.components.find(component => component.id === line.componenteId);
  }

  unitLabel(unit: string): string {
    const labels: Record<string, string> = {
      TALLO: 'tallos', UNIDAD: 'unidades', METRO: 'metros', PAQUETE: 'paquetes'
    };
    return labels[unit] ?? unit.toLowerCase();
  }

  purchaseQuantityStep(line: PurchaseLine): number {
    return this.selectedPurchaseComponent(line)?.unidad === 'METRO' ? 0.01 : 1;
  }

  purchaseQuantityHelp(line: PurchaseLine): string {
    const component = this.selectedPurchaseComponent(line);
    if (!component) return 'Selecciona un insumo para ver cómo se cuenta.';
    return component.unidad === 'METRO'
      ? 'Ingresa una cantidad en metros mayor que cero con hasta dos decimales.'
      : `Ingresa un número entero de ${this.unitLabel(component.unidad)} mayor que cero.`;
  }

  purchaseQuantityValid(line: PurchaseLine): boolean {
    const quantity = line.cantidad;
    return quantity !== null && this.purchaseDecimalValid(quantity) && quantity > 0
      && (this.purchaseQuantityStep(line) === 0.01 || Number.isInteger(quantity));
  }

  setPurchaseComponent(line: PurchaseLine, id: string): void {
    line.componenteId = id;
    if (this.purchaseQuantityStep(line) === 1 && line.cantidad !== null && !Number.isInteger(line.cantidad)) {
      line.cantidad = Math.max(1, Math.round(line.cantidad));
    }
  }

  changePurchaseVendor(id: string): void {
    if (id === this.newPurchase.proveedorId) return;
    this.newPurchase.proveedorId = id;
    this.purchaseLines = [this.emptyPurchaseLine()];
  }

  canAddPurchaseLine(): boolean {
    return this.purchaseLines.length < Math.min(30, this.allowedVendorComponents().length);
  }

  addPurchaseLine(): void {
    if (this.canAddPurchaseLine()) this.purchaseLines.push(this.emptyPurchaseLine());
  }

  removePurchaseLine(index: number): void {
    if (this.purchaseLines.length > 1) this.purchaseLines.splice(index, 1);
  }

  purchaseValid(): boolean {
    const ids = new Set(this.allowedVendorComponents().map(component => component.id));
    const components = this.purchaseLines.map(line => line.componenteId);
    const lotCodes = this.purchaseLines.map(line => line.loteId.trim().toUpperCase()).filter(Boolean);
    return !!this.newPurchase.fecha && this.newPurchase.fecha <= this.maxDate
      && new Set(components).size === components.length
      && new Set(lotCodes).size === lotCodes.length && lotCodes.every(code => /^[A-Z0-9][A-Z0-9-]{0,19}$/.test(code))
      && this.purchaseLines.every(line => ids.has(line.componenteId) && this.purchaseQuantityValid(line)
        && this.purchaseDecimalValid(line.precioUnitario));
  }

  private emptyPurchaseLine(): PurchaseLine {
    return { componenteId: '', loteId: '', cantidad: 1, precioUnitario: 1 };
  }

  private purchaseDecimalValid(value: number | null): boolean {
    return value !== null && Number.isFinite(value) && value >= 0 && value <= 99999999.99
      && Math.abs(value * 100 - Math.round(value * 100)) < 1e-5;
  }

  toggleVendor(vendor: Vendor): void {
    if (this.openVendorId === vendor.id) {
      this.openVendorId = '';
      return;
    }
    this.openVendorId = vendor.id;
    const allowed = new Set(this.activeComponents.map(component => component.id));
    this.vendorCompDraft = new Set(vendor.proveedorComponenteList
      .filter(link => link.estado === 'A' && allowed.has(link.componenteId)).map(link => link.componenteId));
  }

  toggleVendorComponent(id: string): void {
    if (this.vendorCompDraft.has(id)) this.vendorCompDraft.delete(id);
    else this.vendorCompDraft.add(id);
  }

  submitVendorComponents(id: string): void {
    if (!this.busy && this.openVendorId === id) {
      this.saveVendorComponents.emit({ id, componentes: [...this.vendorCompDraft] });
    }
  }

  emitCreateVendor(): void {
    this.createVendor.emit({ ...this.newVendor });
  }

  submitPurchase(): void {
    if (this.busy || !this.purchaseValid()) return;
    this.createPurchase.emit({
      proveedorId: this.newPurchase.proveedorId,
      fecha: this.newPurchase.fecha,
      numeroDocumento: this.newPurchase.numeroDocumento.trim() || undefined,
      detalles: this.purchaseLines.map(line => ({
        componenteId: line.componenteId,
        precioUnitario: line.precioUnitario,
        lotes: [{
          cantidad: line.cantidad,
          ...(line.loteId.trim() ? { id: line.loteId.trim().toUpperCase() } : {})
        }]
      }))
    });
  }
}

interface PurchaseLine {
  componenteId: string;
  loteId: string;
  cantidad: number | null;
  precioUnitario: number | null;
}
