import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ComponentStock,
  InventoryMovement,
  Lot,
  OptionsConfig,
  Purchase,
  StockAlerts,
  StockReservation
} from '../../models/domain.model';
import { formatCalendarDate, formatDateTime } from '../../models/format.util';
import { AdminTableComponent } from './admin-table.component';
import { AdminFormSave, CloseOnSaveDirective } from './close-on-save.directive';

@Component({
  selector: 'app-admin-inventory-view',
  standalone: true,
  imports: [FormsModule, AdminTableComponent, CloseOnSaveDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="inventory-nav" aria-label="Secciones de inventario">
      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-sm" [class.btn-violetta]="activeSection === 'saldos'"
          [class.btn-outline-secondary]="activeSection !== 'saldos'" [attr.aria-pressed]="activeSection === 'saldos'"
          (click)="activeSection = 'saldos'">Saldos</button>
        @if (isAdmin) {
          <button type="button" class="btn btn-sm" [class.btn-violetta]="activeSection === 'nuevo'"
            [class.btn-outline-secondary]="activeSection !== 'nuevo'" [attr.aria-pressed]="activeSection === 'nuevo'"
            (click)="activeSection = 'nuevo'">Nuevo componente</button>
        }
        <button type="button" class="btn btn-sm" [class.btn-violetta]="activeSection === 'ajustes'"
          [class.btn-outline-secondary]="activeSection !== 'ajustes'" [attr.aria-pressed]="activeSection === 'ajustes'"
          (click)="activeSection = 'ajustes'">Ajustes</button>
        <button type="button" class="btn btn-sm" [class.btn-violetta]="activeSection === 'lotes'"
          [class.btn-outline-secondary]="activeSection !== 'lotes'" [attr.aria-pressed]="activeSection === 'lotes'"
          (click)="activeSection = 'lotes'">Lotes y caducidad</button>
        <button type="button" class="btn btn-sm" [class.btn-violetta]="activeSection === 'kardex'"
          [class.btn-outline-secondary]="activeSection !== 'kardex'" [attr.aria-pressed]="activeSection === 'kardex'"
          (click)="activeSection = 'kardex'">Movimientos (Kardex)</button>
        <button type="button" class="btn btn-sm" [class.btn-violetta]="activeSection === 'reservas'"
          [class.btn-outline-secondary]="activeSection !== 'reservas'" [attr.aria-pressed]="activeSection === 'reservas'"
          (click)="activeSection = 'reservas'">Reservas</button>
      </div>
    </nav>

    @if (activeSection === 'nuevo' && isAdmin) {
      <div class="admin-panel-card card shadow-sm">
        <div class="card-header bg-white"><strong>Nuevo componente / insumo</strong></div>
        <div class="card-body">
          <p class="small text-muted">Registra una flor u otro material que se compra, almacena y usa para fabricar arreglos.</p>
          <div class="row g-2">
            <div class="col-md-6 col-lg-2">
              <label class="form-label small" for="new-comp-id">Código interno</label>
              <input id="new-comp-id" class="form-control form-control-sm" [(ngModel)]="newComp.id" placeholder="ROSA-VERDE" maxlength="10">
              <div class="form-text">Identificador único, hasta 10 caracteres.</div>
            </div>
            <div class="col-md-6 col-lg-2">
              <label class="form-label small" for="new-comp-name">Nombre del insumo</label>
              <input id="new-comp-name" class="form-control form-control-sm" [(ngModel)]="newComp.nombre" placeholder="Rosa verde" maxlength="80">
              <div class="form-text">Nombre visible en el inventario y en las recetas.</div>
            </div>
            <div class="col-md-6 col-lg-2">
              <label class="form-label small" for="new-comp-type">Tipo de material</label>
              <select id="new-comp-type" class="form-select form-select-sm" [(ngModel)]="newComp.tipo">
                <option value="">Selecciona tipo</option>
                @for (t of config?.tiposComponente ?? []; track t) { <option [value]="t">{{ typeLabel(t) }}</option> }
              </select>
            </div>
            <div class="col-md-6 col-lg-2">
              <label class="form-label small" for="new-comp-unit">Unidad de inventario</label>
              <select id="new-comp-unit" class="form-select form-select-sm" [(ngModel)]="newComp.unidad">
                <option value="">Selecciona unidad</option>
                @for (u of config?.unidades ?? []; track u) { <option [value]="u">{{ unitLabel(u) }}</option> }
              </select>
              <div class="form-text">Ej.: las rosas se cuentan por tallos.</div>
            </div>
            <div class="col-md-6 col-lg-2">
              <label class="form-label small" for="new-comp-perishable">¿Tiene vencimiento?</label>
              <select id="new-comp-perishable" class="form-select form-select-sm" [(ngModel)]="newComp.perecible">
                <option value="">Selecciona una respuesta</option>
                @for (item of config?.perecible ?? []; track item[0]) { <option [value]="item[0]">{{ item[1] }}</option> }
              </select>
            </div>
            @if (newComp.perecible === 'S') {
              <div class="col-md-6 col-lg-2">
                <label class="form-label small" for="new-comp-shelf-days">Días de vida útil</label>
                <input id="new-comp-shelf-days" type="number" min="1" [max]="maxShelfDays" step="1" required
                  class="form-control form-control-sm" [(ngModel)]="newComp.diasVidaUtil">
                <div class="form-text">Se cuentan desde la fecha de ingreso de cada lote.</div>
              </div>
            }
            <div class="col-md-6 col-lg-2">
              <label class="form-label small" for="new-comp-min">Aviso de stock bajo</label>
              <input id="new-comp-min" type="number" min="0" step="1" class="form-control form-control-sm" [(ngModel)]="newComp.stockMinimo">
              <div class="form-text">Genera una alerta al llegar a esta cantidad.</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-leaf mt-2"
            [disabled]="busy || !canCreateComponent()"
            (click)="emitComponent()">
            Crear componente
          </button>
        </div>
      </div>
    }

    @if (activeSection === 'saldos') {
      <details class="record-query mb-3">
        <summary>Consultar registros de saldos</summary>
        <form class="record-query__content" aria-label="Filtrar saldos" (ngSubmit)="applyComponentFilter()">
          <div class="row g-3">
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="component-filter-id">Componente</label>
              <select id="component-filter-id" name="componente" class="form-select" [(ngModel)]="componentFilterDraft.componenteId">
                <option value="">Todos los componentes</option>
                @for (component of components; track component.id) {
                  <option [value]="component.id">{{ component.id }} · {{ component.nombre }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="component-filter-supplier">Proveedor</label>
              <select id="component-filter-supplier" name="proveedor" class="form-select" [(ngModel)]="componentFilterDraft.proveedorId">
                <option value="">Todos los proveedores</option>
                @for (supplier of componentSupplierOptions; track supplier.id) {
                  <option [value]="supplier.id">{{ supplier.razonSocial }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="component-filter-unit">Unidad de medida</label>
              <select id="component-filter-unit" name="unidad" class="form-select" [(ngModel)]="componentFilterDraft.unidad">
                <option value="">Todas las unidades</option>
                @for (unit of config?.unidades ?? []; track unit) {
                  <option [value]="unit">{{ unitLabel(unit) }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="component-filter-type">Tipo de componente</label>
              <select id="component-filter-type" name="tipo" class="form-select" [(ngModel)]="componentFilterDraft.tipo">
                <option value="">Todos los tipos</option>
                @for (type of config?.tiposComponente ?? []; track type) {
                  <option [value]="type">{{ typeLabel(type) }}</option>
                }
              </select>
            </div>
            <div class="col-md-6 col-lg-3">
              <label class="form-label small" for="component-filter-state">Estado</label>
              <select id="component-filter-state" name="estado" class="form-select" [(ngModel)]="componentFilterDraft.estado">
                <option value="">Todos los estados</option>
                <option value="A">Activo</option>
                <option value="I">Inactivo</option>
              </select>
            </div>
            <div class="col-12 d-flex flex-wrap gap-2">
              <button type="submit" class="btn btn-violetta">Aplicar filtros</button>
              <button type="button" class="btn btn-outline-secondary" (click)="clearComponentFilter()">Limpiar filtros</button>
            </div>
          </div>
          <p class="record-query__result" aria-live="polite">{{ resultSummary(filteredComponents().length) }}</p>
        </form>
      </details>
      <app-admin-table heading="Saldos de inventario" class="mb-4">
        <table class="table">
          <thead>
            <tr><th scope="col">Componente</th><th scope="col">Proveedor</th><th scope="col">Unidad</th><th scope="col" class="text-end">Físico</th>
              <th scope="col" class="text-end">Utilizable</th><th scope="col" class="text-end">Reservado</th>
              <th scope="col" class="text-end">Disponible</th><th scope="col" class="text-end">Mínimo</th></tr>
          </thead>
          <tbody>
            @for (c of filteredComponents(); track c.id) {
              <tr>
                <th scope="row">
                  <div>{{ c.nombre }}</div>
                  <div class="small text-muted fw-normal">{{ c.id }}</div>
                </th>
                <td>{{ componentSuppliers(c.id) }}</td>
                <td>{{ unitLabel(c.unidad) }}</td>
                <td class="text-end admin-table-number">{{ c.stock.fisico }}</td>
                <td class="text-end admin-table-number">{{ c.stock.utilizable }}</td>
                <td class="text-end admin-table-number">{{ c.stock.reservado }}</td>
                <td class="text-end fw-bold text-violetta admin-table-number">{{ c.stock.disponible }}</td>
                <td class="text-end admin-table-number">{{ c.stockMinimo }}</td>
              </tr>
            } @empty {
              <tr><td colspan="8" class="admin-table-empty">No hay saldos que coincidan con el filtro.</td></tr>
            }
          </tbody>
        </table>
      </app-admin-table>
    }

    @if (activeSection === 'lotes') {
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h3 class="h5 mb-0">Lotes y caducidad</h3>
        <button type="button" class="btn btn-sm btn-violetta" [disabled]="busy" (click)="processExpirations.emit()">
          Procesar caducidades
        </button>
      </div>
      @if (isAdmin) {
        <details class="record-query mb-3" [appCloseOnSave]="expiryFormSaved">
          <summary>Editar caducidades</summary>
          <form class="record-query__content" (ngSubmit)="emitShelfLife()">
            <div class="row g-2">
              <div class="col-md-6">
                <label class="form-label small" for="expiry-component">Componente perecible</label>
                <select id="expiry-component" name="componente" class="form-select"
                  [ngModel]="expiryComponentId" (ngModelChange)="selectExpiryComponent($event)">
                  <option value="">Selecciona un componente</option>
                  @for (component of perishableComponents; track component.id) {
                    <option [value]="component.id">{{ component.id }} · {{ component.nombre }}</option>
                  }
                </select>
              </div>
              @if (expiryComponentId) {
                <div class="col-md-6">
                  <label class="form-label small" for="expiry-shelf-days">Días de vida útil</label>
                  <input id="expiry-shelf-days" name="diasVidaUtil" type="number" min="1" [max]="maxShelfDays"
                    step="1" required class="form-control" [(ngModel)]="expiryDays">
                </div>
              }
            </div>
            <p class="form-text">Al guardar, se recalcula el vencimiento de cada lote del componente desde su fecha de ingreso.</p>
            <button type="submit" class="btn btn-sm btn-violetta" [disabled]="busy || !expiryComponentId || !validShelfDays(expiryDays)">
              Guardar caducidades
            </button>
          </form>
        </details>
      }
      @if (alerts) {
      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <div class="p-3 border rounded bg-white h-100">
            <h4 class="h6">Alertas de existencias</h4>
            <p class="small mb-1"><strong>Stock bajo:</strong> {{ joinNames(alerts.bajoMinimo) }}</p>
            <p class="small mb-0"><strong>Déficit reservas:</strong> {{ joinNames(alerts.deficit) }}</p>
          </div>
        </div>
        <div class="col-md-6">
          <div class="p-3 border rounded bg-white h-100">
            <h4 class="h6">Alertas de caducidad</h4>
            <p class="small mb-1"><strong>Lotes vencidos:</strong> {{ joinIds(alerts.vencidos) }}</p>
            <p class="small mb-0"><strong>Vencen en 3 días:</strong> {{ joinIds(alerts.proximos) }}</p>
          </div>
        </div>
      </div>
      }
    }

    @if (activeSection === 'ajustes') {
    <div class="admin-panel-card card mb-4 shadow-sm">
      <div class="card-header bg-white"><strong>Registrar ajuste de inventario</strong></div>
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label small" for="adj-lot">Lote</label>
            <select id="adj-lot" class="form-select form-select-sm" [(ngModel)]="adjust.loteId">
              <option value="">Selecciona lote</option>
              @for (lot of lots; track lot.id) {
                <option [value]="lot.id">{{ lot.id }} · {{ lot.componenteId }} ({{ lot.saldo }} {{ unitLabel(componentUnit(lot.componenteId)) }})</option>
              }
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label small" for="adj-type">Tipo</label>
            <select id="adj-type" class="form-select form-select-sm" [(ngModel)]="adjust.tipo">
              @for (t of config?.ajustes ?? []; track t) {
                <option [value]="t">{{ t }}</option>
              }
            </select>
          </div>
          <div class="col-md-2">
            <label class="form-label small" for="adj-qty">Cantidad</label>
            <input id="adj-qty" type="number" [min]="adjustmentMinimum()" [step]="adjustmentStep()"
              class="form-control form-control-sm" [(ngModel)]="adjust.cantidad">
          </div>
          <div class="col-md-4">
            <label class="form-label small" for="adj-reason">Motivo</label>
            <input id="adj-reason" class="form-control form-control-sm" [(ngModel)]="adjust.motivo" maxlength="300">
          </div>
        </div>
        @if (adjust.loteId && !adjustmentQuantityValid()) {
          <div class="small text-danger mt-2">{{ adjustmentQuantityMessage() }}</div>
        }
        <button type="button" class="btn btn-sm btn-leaf mt-2"
          [disabled]="busy || !adjust.loteId || !adjust.tipo || !adjust.motivo.trim() || !adjustmentQuantityValid()"
          (click)="emitAdjustment()">
          Registrar ajuste
        </button>
      </div>
    </div>
    }

    @if (activeSection === 'lotes') {
    <details class="record-query mb-3">
      <summary>Consultar registros de lote</summary>
      <div class="record-query__content">
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label small" for="lot-filter-code">Código de lote</label>
            <input id="lot-filter-code" class="form-control" maxlength="20" placeholder="Ej.: LOT-001"
              [(ngModel)]="lotFilterDraft.codigo">
          </div>
          <div class="col-md-6">
            <label class="form-label small" for="lot-filter-purchase-detail">Detalle de compra (componente)</label>
            <select id="lot-filter-purchase-detail" class="form-select" [(ngModel)]="lotFilterDraft.detalleCompra">
              <option value="">Todas las compras</option>
              @for (detail of purchaseDetailOptions(); track detail.key) {
                <option [value]="detail.key">{{ detail.label }}</option>
              }
            </select>
            @if (!purchaseDetailOptions().length) {
              <div class="form-text">No hay detalles de compra con lotes asociados.</div>
            }
          </div>
          <div class="col-md-6">
            <label class="form-label small" for="lot-filter-expiry">Caducidad</label>
            <select id="lot-filter-expiry" class="form-select" [(ngModel)]="lotFilterDraft.caducidad">
              <option value="">Todas las fechas</option>
              <option value="VENCIDO">Vencidos</option>
              <option value="PROXIMO">Vencen en los próximos 3 días</option>
              <option value="VIGENTE">Vigentes</option>
              <option value="SIN_CADUCIDAD">Sin fecha de caducidad</option>
            </select>
          </div>
          <div class="col-md-6">
            <label class="form-label small" for="lot-filter-usability">Disponibilidad</label>
            <select id="lot-filter-usability" class="form-select" [(ngModel)]="lotFilterDraft.utilizable">
              <option value="">Todos los lotes</option>
              <option value="SI">Utilizables</option>
              <option value="NO">No utilizables</option>
            </select>
          </div>
          <div class="col-12 d-flex flex-wrap gap-2">
            <button type="button" class="btn btn-violetta" (click)="applyLotFilter()">Buscar registros</button>
            <button type="button" class="btn btn-outline-secondary" (click)="clearLotFilter()">Limpiar filtros</button>
          </div>
        </div>
        <p class="record-query__result" aria-live="polite">{{ resultSummary(filteredLots().length) }}</p>
      </div>
    </details>
    <app-admin-table heading="Registros de lote" class="mb-4">
      <table class="table">
        <thead>
          <tr><th scope="col">Lote</th><th scope="col">Componente</th><th scope="col" class="text-end">Saldo</th>
            <th scope="col">Ingreso</th><th scope="col">Vence</th><th scope="col">Observación</th></tr>
        </thead>
        <tbody>
          @for (lot of filteredLots(); track lot.id) {
            <tr>
              <th scope="row" class="text-violetta">{{ lot.id }}</th>
              <td>{{ lot.componenteId }}</td>
              <td class="text-end admin-table-number">{{ lot.saldo }}</td>
              <td class="text-nowrap"><time [attr.datetime]="lot.fechaIngreso">{{ calendar(lot.fechaIngreso) }}</time></td>
              <td class="text-nowrap">
                @if (lot.fechaCaducidad; as expiry) { <time [attr.datetime]="expiry">{{ calendar(expiry) }}</time> }
                @else { <span class="text-muted">Sin vencimiento</span> }
              </td>
              <td>
                <div class="inventory-note input-group input-group-sm">
                  <input class="form-control" [ngModel]="lotNotes[lot.id] ?? lot.observacion ?? ''" [attr.aria-label]="'Observación del lote ' + lot.id"
                    (ngModelChange)="lotNotes[lot.id] = $event" maxlength="300">
                  <button type="button" class="btn btn-outline-primary" [disabled]="busy"
                    (click)="noteLot.emit({ id: lot.id, observacion: lotNotes[lot.id] ?? lot.observacion ?? '' })">
                    Guardar
                  </button>
                </div>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="admin-table-empty">No hay lotes que coincidan con el filtro.</td></tr>
          }
        </tbody>
      </table>
    </app-admin-table>
    }

    @if (activeSection === 'kardex') {
    <h4 class="h6 mb-3">Movimientos del inventario (Kardex)</h4>
    <details class="record-query mb-3">
      <summary>Consultar registros de movimiento</summary>
      <div class="record-query__content">
        <div class="row g-3">
          <div class="col-md-6 col-lg-3">
            <label class="form-label small" for="movement-filter-type">Tipo de movimiento</label>
            <select id="movement-filter-type" class="form-select" [(ngModel)]="movementFilterDraft.tipo">
              <option value="">Todos los tipos</option>
              @for (type of movementTypes(); track type) {
                <option [value]="type">{{ movementTypeLabel(type) }}</option>
              }
            </select>
          </div>
          <div class="col-md-6 col-lg-3">
            <label class="form-label small" for="movement-filter-lot">Lote</label>
            <select id="movement-filter-lot" class="form-select" [(ngModel)]="movementFilterDraft.loteId">
              <option value="">Todos los lotes</option>
              @for (lot of lots; track lot.id) {
                <option [value]="lot.id">{{ lot.id }} · {{ componentName(lot.componenteId) || lot.componenteId }}</option>
              }
            </select>
          </div>
          <div class="col-md-6 col-lg-3">
            <label class="form-label small" for="movement-filter-order">Pedido asociado</label>
            <select id="movement-filter-order" class="form-select" [(ngModel)]="movementFilterDraft.pedidoId">
              <option value="">Todos los pedidos</option>
              @for (orderId of movementOrderIds(); track orderId) {
                <option [value]="orderId">{{ orderId }}</option>
              }
            </select>
          </div>
          <div class="col-md-6 col-lg-3">
            <label class="form-label small" for="movement-filter-from">Desde</label>
            <input id="movement-filter-from" type="date" class="form-control" [(ngModel)]="movementFilterDraft.desde">
          </div>
          <div class="col-md-6 col-lg-3">
            <label class="form-label small" for="movement-filter-to">Hasta</label>
            <input id="movement-filter-to" type="date" class="form-control" [(ngModel)]="movementFilterDraft.hasta">
          </div>
          <div class="col-12">
            @if (!movementDateRangeValid()) {
              <p class="small text-danger mb-2">La fecha inicial debe ser anterior o igual a la fecha final.</p>
            }
            <div class="d-flex flex-wrap gap-2">
              <button type="button" class="btn btn-violetta" [disabled]="!movementDateRangeValid()"
                (click)="applyMovementFilter()">Buscar registros</button>
              <button type="button" class="btn btn-outline-secondary" (click)="clearMovementFilter()">Limpiar filtros</button>
            </div>
          </div>
        </div>
        <p class="record-query__result" aria-live="polite">{{ resultSummary(filteredMovements().length) }}</p>
      </div>
    </details>
    <app-admin-table heading="Movimientos de inventario" class="mb-4">
      <table class="table">
        <thead>
          <tr><th scope="col">Fecha</th><th scope="col">Lote</th><th scope="col">Tipo</th><th scope="col" class="text-end">Cantidad</th>
            <th scope="col">Pedido</th><th scope="col">Motivo</th><th scope="col">Observación</th></tr>
        </thead>
        <tbody>
          @for (mov of filteredMovements(); track mov.id) {
            <tr>
              <td class="text-nowrap"><time [attr.datetime]="mov.fecha">{{ date(mov.fecha) }}</time></td>
              <th scope="row" class="text-violetta">{{ mov.loteId }}</th>
              <td>{{ movementTypeLabel(mov.tipo) }}</td>
              <td class="text-end admin-table-number">{{ mov.cantidad }}</td>
              <td>{{ mov.pedidoId || '—' }}</td>
              <td class="small">{{ mov.motivo || '—' }}</td>
              <td>
                <div class="inventory-note input-group input-group-sm">
                  <input class="form-control" [ngModel]="moveNotes[mov.id] ?? mov.referencia ?? ''"
                    [attr.aria-label]="'Observación del movimiento ' + mov.id"
                    (ngModelChange)="moveNotes[mov.id] = $event" maxlength="50">
                  <button type="button" class="btn btn-outline-primary" [disabled]="busy"
                    (click)="noteMovement.emit({ id: mov.id, observacion: moveNotes[mov.id] ?? mov.referencia ?? '' })">
                    Guardar
                  </button>
                </div>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="admin-table-empty">No hay movimientos que coincidan con el filtro.</td></tr>
          }
        </tbody>
      </table>
    </app-admin-table>
    }

    @if (activeSection === 'reservas') {
    <h4 class="h6 mb-3">Reservas de inventario</h4>
    <details class="record-query mb-3">
      <summary>Consultar registros de reserva</summary>
      <div class="record-query__content">
        <div class="row g-3">
          <div class="col-md-6 col-lg-4">
            <label class="form-label small" for="reservation-filter-order">Pedido</label>
            <select id="reservation-filter-order" class="form-select" [(ngModel)]="reservationFilterDraft.pedidoId">
              <option value="">Todos los pedidos</option>
              @for (orderId of reservationOrderIds(); track orderId) {
                <option [value]="orderId">{{ orderId }}</option>
              }
            </select>
          </div>
          <div class="col-md-6 col-lg-4">
            <label class="form-label small" for="reservation-filter-component">Componente</label>
            <select id="reservation-filter-component" class="form-select" [(ngModel)]="reservationFilterDraft.componenteId">
              <option value="">Todos los componentes</option>
              @for (component of components; track component.id) {
                <option [value]="component.id">{{ component.id }} · {{ component.nombre }}</option>
              }
            </select>
          </div>
          <div class="col-md-6 col-lg-4">
            <label class="form-label small" for="reservation-filter-state">Estado</label>
            <select id="reservation-filter-state" class="form-select" [(ngModel)]="reservationFilterDraft.estado">
              <option value="">Todos los estados</option>
              @for (state of reservationStates(); track state) {
                <option [value]="state">{{ reservationStateLabel(state) }}</option>
              }
            </select>
          </div>
          <div class="col-12 d-flex flex-wrap gap-2">
            <button type="button" class="btn btn-violetta" (click)="applyReservationFilter()">Buscar registros</button>
            <button type="button" class="btn btn-outline-secondary" (click)="clearReservationFilter()">Limpiar filtros</button>
          </div>
        </div>
        <p class="record-query__result" aria-live="polite">{{ resultSummary(filteredReservations().length) }}</p>
      </div>
    </details>
    <app-admin-table heading="Reservas de inventario" class="mb-4">
      <table class="table">
        <thead>
          <tr><th scope="col">Pedido</th><th scope="col">Componente</th><th scope="col" class="text-end">Cantidad</th>
            <th scope="col">Estado</th></tr>
        </thead>
        <tbody>
          @for (r of filteredReservations(); track r.pedidoId + ':' + r.componenteId) {
            <tr>
              <th scope="row" class="text-violetta">{{ r.pedidoId }}</th>
              <td>{{ r.componenteId }}</td>
              <td class="text-end admin-table-number">{{ r.cantidad }}</td>
              <td><span class="badge rounded-pill" [class.text-bg-success]="r.estado === 'ACTIVA'"
                [class.text-bg-secondary]="r.estado !== 'ACTIVA'">{{ reservationStateLabel(r.estado) }}</span></td>
            </tr>
          } @empty {
            <tr><td colspan="4" class="admin-table-empty">No hay reservas que coincidan con el filtro.</td></tr>
          }
        </tbody>
      </table>
    </app-admin-table>
    }

  `,
  styles: [`
    .inventory-nav {
      background: #fff;
      padding: .625rem;
      margin-bottom: 1rem;
      border: 1px solid #dee2e6;
      border-radius: .5rem;
    }

    .inventory-note {
      min-width: 10rem;
    }
  `]
})
export class AdminInventoryViewComponent implements OnChanges {
  @Input() components: ComponentStock[] = [];
  @Input() lots: Lot[] = [];
  @Input() purchases: Purchase[] = [];
  @Input() movements: InventoryMovement[] = [];
  @Input() reservations: StockReservation[] = [];
  @Input() alerts: StockAlerts | null = null;
  @Input() config: OptionsConfig | null = null;
  @Input() isAdmin = false;
  @Input() busy = false;
  @Input() set formSaved(saved: AdminFormSave | null) {
    switch (saved?.form) {
      case 'component':
        this.newComp = { ...this.newComp, id: '', nombre: '', stockMinimo: 10, diasVidaUtil: null };
        if (this.activeSection === 'nuevo') this.activeSection = 'saldos';
        break;
      case 'adjustment':
        this.adjust = { ...this.adjust, loteId: '', cantidad: 1, motivo: '' };
        if (this.activeSection === 'ajustes') this.activeSection = 'saldos';
        break;
      case 'expiry':
        this.expiryFormSaved = saved;
        this.expiryComponentId = '';
        this.expiryDays = null;
        break;
    }
  }

  @Output() processExpirations = new EventEmitter<void>();
  @Output() submitAdjustment = new EventEmitter<{ loteId: string; tipo: string; cantidad: number; motivo: string }>();
  @Output() noteLot = new EventEmitter<{ id: string; observacion: string }>();
  @Output() noteMovement = new EventEmitter<{ id: number; observacion: string }>();
  @Output() createComponent = new EventEmitter<Record<string, unknown>>();
  @Output() updateShelfLife = new EventEmitter<{ id: string; diasVidaUtil: number }>();

  activeSection: 'saldos' | 'nuevo' | 'ajustes' | 'lotes' | 'kardex' | 'reservas' = 'saldos';
  adjust = { loteId: '', tipo: '', cantidad: 1, motivo: '' };
  newComp = { id: '', nombre: '', tipo: '', unidad: '', perecible: '', stockMinimo: 10, diasVidaUtil: null as number | null };
  readonly maxShelfDays = 99999;
  expiryComponentId = '';
  expiryDays: number | null = null;
  expiryFormSaved: AdminFormSave | null = null;
  lotNotes: Record<string, string | undefined> = {};
  moveNotes: Record<number, string | undefined> = {};
  private readonly suppliersByComponent = new Map<string, Map<string, string>>();
  componentSupplierOptions: Purchase['proveedor'][] = [];
  componentFilterDraft = { componenteId: '', proveedorId: '', unidad: '', tipo: '', estado: '' };
  componentFilter = { ...this.componentFilterDraft };
  lotFilterDraft = { codigo: '', detalleCompra: '', caducidad: '', utilizable: '' };
  lotFilter = { codigo: '', detalleCompra: '', caducidad: '', utilizable: '' };
  movementFilterDraft = { tipo: '', loteId: '', pedidoId: '', desde: '', hasta: '' };
  movementFilter = { tipo: '', loteId: '', pedidoId: '', desde: '', hasta: '' };
  reservationFilterDraft = { pedidoId: '', componenteId: '', estado: '' };
  reservationFilter = { pedidoId: '', componenteId: '', estado: '' };

  date = formatDateTime;
  calendar = formatCalendarDate;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['purchases']) this.indexPurchaseSuppliers();
    if (!changes['config'] || !this.config) return;
    this.adjust.tipo ||= this.config.ajustes[0] ?? '';
    this.newComp.tipo ||= this.config.tiposComponente[0] ?? '';
    this.newComp.unidad ||= this.config.unidades[0] ?? '';
    this.newComp.perecible ||= this.config.perecible[0]?.[0] ?? '';
  }

  private indexPurchaseSuppliers(): void {
    this.suppliersByComponent.clear();
    const suppliers = new Map<string, Purchase['proveedor']>();
    for (const purchase of this.purchases) {
      if (purchase.estado !== 'REGISTRADA') continue;
      for (const detail of purchase.detalleCompraList) {
        if (Number(detail.cantidad) <= 0) continue;
        const componentSuppliers = this.suppliersByComponent.get(detail.componenteId) ?? new Map<string, string>();
        componentSuppliers.set(purchase.proveedorId, purchase.proveedor.razonSocial);
        this.suppliersByComponent.set(detail.componenteId, componentSuppliers);
        suppliers.set(purchase.proveedorId, purchase.proveedor);
      }
    }
    this.componentSupplierOptions = [...suppliers.values()].sort((a, b) => a.razonSocial.localeCompare(b.razonSocial, 'es'));
  }

  componentSuppliers(id: string): string {
    const suppliers = this.suppliersByComponent.get(id);
    return suppliers ? [...suppliers.values()].sort((a, b) => a.localeCompare(b, 'es')).join(', ') : '—';
  }

  joinNames(list: { nombre: string }[]): string {
    return list.length ? list.map(i => i.nombre).join(', ') : 'Ninguno';
  }

  joinIds(list: { id: string }[]): string {
    return list.length ? list.map(i => i.id).join(', ') : 'Ninguno';
  }

  typeLabel(type: string): string {
    const labels: Record<string, string> = {
      FLOR: 'Flor', FOLLAJE: 'Follaje', INSUMO: 'Insumo general',
      ENVOLTURA: 'Envoltura', DECORACION: 'Decoración'
    };
    return labels[type] ?? type;
  }

  unitLabel(unit: string): string {
    const labels: Record<string, string> = {
      TALLO: 'Tallos', UNIDAD: 'Unidades', METRO: 'Metros', PAQUETE: 'Paquetes'
    };
    return labels[unit] ?? unit;
  }

  componentUnit(componentId: string): string {
    return this.components.find(component => component.id === componentId)?.unidad ?? '';
  }

  selectedLotUnit(): string {
    const lot = this.lots.find(item => item.id === this.adjust.loteId);
    return lot ? this.componentUnit(lot.componenteId) : '';
  }

  adjustmentStep(): number {
    return this.selectedLotUnit() === 'METRO' ? 0.01 : 1;
  }

  adjustmentMinimum(): number {
    return this.selectedLotUnit() === 'METRO' ? 0.01 : 1;
  }

  adjustmentQuantityValid(): boolean {
    const quantity = Number(this.adjust.cantidad);
    if (!this.selectedLotUnit() || !Number.isFinite(quantity) || quantity <= 0 || quantity > 99999999.99) return false;
    if (this.selectedLotUnit() !== 'METRO') return Number.isInteger(quantity);
    return Math.abs(quantity * 100 - Math.round(quantity * 100)) < 1e-8;
  }

  adjustmentQuantityMessage(): string {
    const quantity = Number(this.adjust.cantidad);
    if (quantity > 99999999.99) return 'La cantidad supera el máximo permitido.';
    return this.selectedLotUnit() === 'METRO'
      ? 'Los ajustes en metros deben ser mayores que cero y tener hasta dos decimales.'
      : `La cantidad para ${this.unitLabel(this.selectedLotUnit()) || 'esta unidad'} debe ser un número entero mayor que cero.`;
  }

  filteredComponents(): ComponentStock[] {
    const filter = this.componentFilter;
    return this.components.filter(component =>
      (!filter.componenteId || component.id === filter.componenteId) &&
      (!filter.proveedorId || this.suppliersByComponent.get(component.id)?.has(filter.proveedorId)) &&
      (!filter.unidad || component.unidad === filter.unidad) &&
      (!filter.tipo || component.tipo === filter.tipo) &&
      (!filter.estado || component.estado === filter.estado)
    );
  }

  filteredLots(): Lot[] {
    const filter = this.lotFilter;
    const code = filter.codigo.trim().toLocaleLowerCase();
    const selectedDetail = this.purchaseDetailOptions().find(detail => detail.key === filter.detalleCompra);
    return this.lots.filter(lot =>
      (!code || lot.id.toLocaleLowerCase().includes(code)) &&
      (!selectedDetail || selectedDetail.lotIds.includes(lot.id)) &&
      this.matchesExpiryFilter(lot, filter.caducidad) &&
      (!filter.utilizable || lot.utilizable === (filter.utilizable === 'SI'))
    );
  }

  filteredMovements(): InventoryMovement[] {
    const filter = this.movementFilter;
    return this.movements.filter(movement => {
      const movementDate = movement.fecha.slice(0, 10);
      return (!filter.tipo || movement.tipo === filter.tipo) &&
        (!filter.loteId || movement.loteId === filter.loteId) &&
        (!filter.pedidoId || movement.pedidoId === filter.pedidoId) &&
        (!filter.desde || movementDate >= filter.desde) &&
        (!filter.hasta || movementDate <= filter.hasta);
    });
  }

  filteredReservations(): StockReservation[] {
    const filter = this.reservationFilter;
    return this.reservations.filter(reservation =>
      (!filter.pedidoId || reservation.pedidoId === filter.pedidoId) &&
      (!filter.componenteId || reservation.componenteId === filter.componenteId) &&
      (!filter.estado || reservation.estado === filter.estado)
    );
  }

  applyComponentFilter(): void { this.componentFilter = { ...this.componentFilterDraft }; }
  clearComponentFilter(): void {
    this.componentFilterDraft = { componenteId: '', proveedorId: '', unidad: '', tipo: '', estado: '' };
    this.componentFilter = { ...this.componentFilterDraft };
  }
  applyLotFilter(): void { this.lotFilter = { ...this.lotFilterDraft }; }
  clearLotFilter(): void {
    this.lotFilterDraft = { codigo: '', detalleCompra: '', caducidad: '', utilizable: '' };
    this.lotFilter = { ...this.lotFilterDraft };
  }
  applyMovementFilter(): void {
    if (this.movementDateRangeValid()) this.movementFilter = { ...this.movementFilterDraft };
  }
  clearMovementFilter(): void {
    this.movementFilterDraft = { tipo: '', loteId: '', pedidoId: '', desde: '', hasta: '' };
    this.movementFilter = { ...this.movementFilterDraft };
  }
  applyReservationFilter(): void { this.reservationFilter = { ...this.reservationFilterDraft }; }
  clearReservationFilter(): void {
    this.reservationFilterDraft = { pedidoId: '', componenteId: '', estado: '' };
    this.reservationFilter = { ...this.reservationFilterDraft };
  }

  componentName(componentId: string): string {
    return this.components.find(component => component.id === componentId)?.nombre ?? '';
  }

  purchaseDetailOptions(): { key: string; label: string; lotIds: string[] }[] {
    return this.purchases.flatMap(purchase => purchase.detalleCompraList
      .map((detail, index) => ({
        key: `${purchase.id}:${index}`,
        label: `${purchase.id} · ${detail.componente.nombre}`,
        lotIds: detail.loteList.map(lot => lot.id)
      }))
      .filter(detail => detail.lotIds.length > 0));
  }

  movementTypes(): string[] {
    return [...new Set(this.movements.map(movement => movement.tipo))].sort((a, b) => a.localeCompare(b));
  }

  movementOrderIds(): string[] {
    return [...new Set(this.movements.map(movement => movement.pedidoId).filter((id): id is string => !!id))]
      .sort((a, b) => a.localeCompare(b));
  }

  reservationOrderIds(): string[] {
    return [...new Set(this.reservations.map(reservation => reservation.pedidoId))]
      .sort((a, b) => a.localeCompare(b));
  }

  reservationStates(): string[] {
    return [...new Set(this.reservations.map(reservation => reservation.estado))]
      .sort((a, b) => a.localeCompare(b));
  }

  movementTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      COMPRA: 'Compra',
      AJUSTE_POSITIVO: 'Ajuste positivo',
      AJUSTE_NEGATIVO: 'Ajuste negativo',
      DETERIORO: 'Deterioro',
      PRODUCCION: 'Producción',
      CADUCIDAD: 'Caducidad'
    };
    return labels[type] ?? type;
  }

  reservationStateLabel(state: string): string {
    const labels: Record<string, string> = {
      ACTIVA: 'Activa', LIBERADA: 'Liberada', CONSUMIDA: 'Consumida'
    };
    return labels[state] ?? state;
  }

  movementDateRangeValid(): boolean {
    return !this.movementFilterDraft.desde || !this.movementFilterDraft.hasta ||
      this.movementFilterDraft.desde <= this.movementFilterDraft.hasta;
  }

  resultSummary(count: number): string {
    return `${count} ${count === 1 ? 'registro encontrado' : 'registros encontrados'}`;
  }

  private matchesExpiryFilter(lot: Lot, status: string): boolean {
    if (!status) return true;
    if (status === 'SIN_CADUCIDAD') return !lot.fechaCaducidad;
    if (!lot.fechaCaducidad) return false;
    const daysUntil = this.daysUntil(lot.fechaCaducidad);
    if (daysUntil === null) return false;
    if (status === 'VENCIDO') return daysUntil < 0;
    if (status === 'PROXIMO') return daysUntil >= 0 && daysUntil <= 3;
    return status === 'VIGENTE' && daysUntil > 3;
  }

  private daysUntil(date: string): number | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const expiry = Date.UTC(year, month - 1, day);
    const todayDate = new Date();
    const today = Date.UTC(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
    const parsedExpiry = new Date(expiry);
    if (!Number.isFinite(expiry) || parsedExpiry.getUTCFullYear() !== year ||
      parsedExpiry.getUTCMonth() !== month - 1 || parsedExpiry.getUTCDate() !== day) return null;
    return Math.floor((expiry - today) / 86400000);
  }

  emitAdjustment(): void {
    if (!this.adjust.loteId || !this.adjust.tipo || !this.adjust.motivo.trim() || !this.adjustmentQuantityValid()) return;
    this.submitAdjustment.emit({ ...this.adjust, cantidad: Number(this.adjust.cantidad) });
  }

  get perishableComponents(): ComponentStock[] {
    return this.components.filter(component => component.perecible === 'S');
  }

  selectExpiryComponent(id: string): void {
    this.expiryComponentId = id;
    this.expiryDays = this.perishableComponents.find(component => component.id === id)?.diasVidaUtil ?? null;
  }

  validShelfDays(days: number | null): days is number {
    return days !== null && Number.isInteger(days) && days >= 1 && days <= this.maxShelfDays;
  }

  canCreateComponent(): boolean {
    const { id, nombre, tipo, unidad, perecible, diasVidaUtil } = this.newComp;
    return !!(id.trim() && nombre.trim() && tipo && unidad && perecible)
      && (perecible !== 'S' || this.validShelfDays(diasVidaUtil));
  }

  emitComponent(): void {
    if (this.busy || !this.canCreateComponent()) return;
    const { diasVidaUtil, ...component } = this.newComp;
    this.createComponent.emit({
      ...component, stockMinimo: Number(component.stockMinimo),
      ...(component.perecible === 'S' ? { diasVidaUtil } : {})
    });
  }

  emitShelfLife(): void {
    if (this.busy || !this.expiryComponentId || !this.validShelfDays(this.expiryDays)) return;
    this.updateShelfLife.emit({ id: this.expiryComponentId, diasVidaUtil: this.expiryDays });
  }
}
