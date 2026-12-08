import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ComponentStock,
  InventoryMovement,
  Lot,
  OptionsConfig,
  StockAlerts,
  StockReservation
} from '../../models/domain.model';
import { formatCalendarDate, formatDateTime } from '../../models/format.util';

@Component({
  selector: 'app-admin-inventory-view',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="inventory-nav" role="tablist" aria-label="Secciones de inventario">
      <div class="d-flex flex-nowrap gap-2 overflow-auto">
        <button type="button" role="tab" class="btn btn-sm" [class.btn-violetta]="activeSection === 'saldos'"
          [class.btn-outline-secondary]="activeSection !== 'saldos'" [attr.aria-selected]="activeSection === 'saldos'"
          (click)="activeSection = 'saldos'">Saldos</button>
        @if (isAdmin) {
          <button type="button" role="tab" class="btn btn-sm" [class.btn-violetta]="activeSection === 'nuevo'"
            [class.btn-outline-secondary]="activeSection !== 'nuevo'" [attr.aria-selected]="activeSection === 'nuevo'"
            (click)="activeSection = 'nuevo'">Nuevo componente</button>
        }
        <button type="button" role="tab" class="btn btn-sm" [class.btn-violetta]="activeSection === 'ajustes'"
          [class.btn-outline-secondary]="activeSection !== 'ajustes'" [attr.aria-selected]="activeSection === 'ajustes'"
          (click)="activeSection = 'ajustes'">Ajustes</button>
        <button type="button" role="tab" class="btn btn-sm" [class.btn-violetta]="activeSection === 'lotes'"
          [class.btn-outline-secondary]="activeSection !== 'lotes'" [attr.aria-selected]="activeSection === 'lotes'"
          (click)="activeSection = 'lotes'">Lotes y caducidad</button>
        <button type="button" role="tab" class="btn btn-sm" [class.btn-violetta]="activeSection === 'kardex'"
          [class.btn-outline-secondary]="activeSection !== 'kardex'" [attr.aria-selected]="activeSection === 'kardex'"
          (click)="activeSection = 'kardex'">Movimientos (Kardex)</button>
        <button type="button" role="tab" class="btn btn-sm" [class.btn-violetta]="activeSection === 'reservas'"
          [class.btn-outline-secondary]="activeSection !== 'reservas'" [attr.aria-selected]="activeSection === 'reservas'"
          (click)="activeSection = 'reservas'">Reservas</button>
      </div>
    </nav>

    @if (activeSection === 'nuevo' && isAdmin) {
      <div class="card shadow-sm">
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
              <div class="form-text">Sí: calcula la caducidad según la especie. No: no vence.</div>
            </div>
            <div class="col-md-6 col-lg-2">
              <label class="form-label small" for="new-comp-min">Aviso de stock bajo</label>
              <input id="new-comp-min" type="number" min="0" step="1" class="form-control form-control-sm" [(ngModel)]="newComp.stockMinimo">
              <div class="form-text">Genera una alerta al llegar a esta cantidad.</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-leaf mt-2"
            [disabled]="busy || !newComp.id.trim() || !newComp.nombre.trim() || !newComp.tipo || !newComp.unidad || !newComp.perecible"
            (click)="emitComponent()">
            Crear componente
          </button>
        </div>
      </div>
    }

    @if (activeSection === 'saldos') {
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <h3 class="h5 mb-0">Saldos de inventario</h3>
        <button type="button" class="btn btn-sm btn-outline-secondary" (click)="showComponentFilter = !showComponentFilter">
          {{ showComponentFilter ? 'Cerrar consulta' : 'Consultar registros' }}
        </button>
      </div>
      @if (showComponentFilter) {
        <div class="card card-body p-3 mb-3">
          <label class="form-label small" for="component-query">Filtrar por código, componente o unidad</label>
          <div class="input-group input-group-sm">
            <input id="component-query" class="form-control" [(ngModel)]="componentQuery" (keyup.enter)="applyComponentFilter()">
            <button type="button" class="btn btn-violetta" (click)="applyComponentFilter()">Buscar</button>
            <button type="button" class="btn btn-outline-secondary" (click)="clearComponentFilter()">Limpiar</button>
          </div>
        </div>
      }
      <div class="table-responsive mb-4">
      <table class="table table-sm table-striped table-bordered bg-white">
        <thead class="table-light">
          <tr><th>Componente</th><th>Unidad</th><th>Físico</th><th>Utilizable</th><th>Reservado</th><th>Disponible</th><th>Mínimo</th></tr>
        </thead>
        <tbody>
          @for (c of filteredComponents(); track c.id) {
            <tr>
              <td>{{ c.nombre }} <span class="text-muted small">({{ c.id }})</span></td>
              <td>{{ c.unidad }}</td>
              <td>{{ c.stock.fisico }}</td>
              <td>{{ c.stock.utilizable }}</td>
              <td>{{ c.stock.reservado }}</td>
              <td class="fw-bold">{{ c.stock.disponible }}</td>
              <td>{{ c.stockMinimo }}</td>
            </tr>
          }
          @if (!filteredComponents().length) {
            <tr><td colspan="7" class="text-center text-muted">No hay saldos que coincidan con el filtro.</td></tr>
          }
        </tbody>
      </table>
      </div>
    }

    @if (activeSection === 'lotes') {
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h3 class="h5 mb-0">Lotes y caducidad</h3>
        <button type="button" class="btn btn-sm btn-violetta" [disabled]="busy" (click)="processExpirations.emit()">
          Procesar caducidades
        </button>
      </div>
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
    <div class="card mb-4 shadow-sm">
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
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
      <h4 class="h6 mb-0">Consultar lotes</h4>
      <button type="button" class="btn btn-sm btn-outline-secondary" (click)="showLotFilter = !showLotFilter">
        {{ showLotFilter ? 'Cerrar consulta' : 'Consultar registros' }}
      </button>
    </div>
    @if (showLotFilter) {
      <div class="card card-body p-3 mb-3">
        <label class="form-label small" for="lot-query">Filtrar por lote, componente u observación</label>
        <div class="input-group input-group-sm">
          <input id="lot-query" class="form-control" [(ngModel)]="lotQuery" (keyup.enter)="applyLotFilter()">
          <button type="button" class="btn btn-violetta" (click)="applyLotFilter()">Buscar</button>
          <button type="button" class="btn btn-outline-secondary" (click)="clearLotFilter()">Limpiar</button>
        </div>
      </div>
    }
    <h4 class="h6">Lotes y caducidad</h4>
    <div class="table-responsive mb-4">
      <table class="table table-sm table-bordered bg-white align-middle">
        <thead class="table-light">
          <tr><th>Lote</th><th>Componente</th><th>Saldo</th><th>Ingreso</th><th>Vence</th><th>Observación</th></tr>
        </thead>
        <tbody>
          @for (lot of filteredLots(); track lot.id) {
            <tr>
              <td>{{ lot.id }}</td>
              <td>{{ lot.componenteId }}</td>
              <td>{{ lot.saldo }}</td>
              <td>{{ calendar(lot.fechaIngreso) }}</td>
              <td>{{ lot.fechaCaducidad ? calendar(lot.fechaCaducidad) : 'Sin vencimiento' }}</td>
              <td>
                <div class="input-group input-group-sm">
                  <input class="form-control" [ngModel]="lotNotes[lot.id] ?? lot.observacion ?? ''"
                    (ngModelChange)="lotNotes[lot.id] = $event" maxlength="300">
                  <button type="button" class="btn btn-outline-primary" [disabled]="busy"
                    (click)="noteLot.emit({ id: lot.id, observacion: lotNotes[lot.id] ?? lot.observacion ?? '' })">
                    Guardar
                  </button>
                </div>
              </td>
            </tr>
          }
          @if (!filteredLots().length) {
            <tr><td colspan="6" class="text-center text-muted">No hay lotes que coincidan con el filtro.</td></tr>
          }
        </tbody>
      </table>
    </div>
    }

    @if (activeSection === 'kardex') {
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
      <h4 class="h6 mb-0">Movimientos del inventario (Kardex)</h4>
      <button type="button" class="btn btn-sm btn-outline-secondary" (click)="showMovementFilter = !showMovementFilter">
        {{ showMovementFilter ? 'Cerrar consulta' : 'Consultar registros' }}
      </button>
    </div>
    @if (showMovementFilter) {
      <div class="card card-body p-3 mb-3">
        <label class="form-label small" for="movement-query">Filtrar por movimiento, lote, tipo, pedido o motivo</label>
        <div class="input-group input-group-sm">
          <input id="movement-query" class="form-control" [(ngModel)]="movementQuery" (keyup.enter)="applyMovementFilter()">
          <button type="button" class="btn btn-violetta" (click)="applyMovementFilter()">Buscar</button>
          <button type="button" class="btn btn-outline-secondary" (click)="clearMovementFilter()">Limpiar</button>
        </div>
      </div>
    }
    <div class="table-responsive mb-4">
      <table class="table table-sm table-bordered bg-white align-middle">
        <thead class="table-light">
          <tr><th>Fecha</th><th>Lote</th><th>Tipo</th><th>Cantidad</th><th>Pedido</th><th>Motivo</th><th>Observación</th></tr>
        </thead>
        <tbody>
          @for (mov of filteredMovements(); track mov.id) {
            <tr>
              <td class="small">{{ date(mov.fecha) }}</td>
              <td>{{ mov.loteId }}</td>
              <td>{{ mov.tipo }}</td>
              <td>{{ mov.cantidad }}</td>
              <td>{{ mov.pedidoId || '—' }}</td>
              <td class="small">{{ mov.motivo || '—' }}</td>
              <td>
                <div class="input-group input-group-sm">
                  <input class="form-control" [ngModel]="moveNotes[mov.id] ?? mov.referencia ?? ''"
                    (ngModelChange)="moveNotes[mov.id] = $event" maxlength="50">
                  <button type="button" class="btn btn-outline-primary" [disabled]="busy"
                    (click)="noteMovement.emit({ id: mov.id, observacion: moveNotes[mov.id] ?? mov.referencia ?? '' })">
                    Guardar
                  </button>
                </div>
              </td>
            </tr>
          }
          @if (!filteredMovements().length) {
            <tr><td colspan="7" class="text-center text-muted">No hay movimientos que coincidan con el filtro.</td></tr>
          }
        </tbody>
      </table>
    </div>
    }

    @if (activeSection === 'reservas') {
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
      <h4 class="h6 mb-0">Reservas de inventario</h4>
      <button type="button" class="btn btn-sm btn-outline-secondary" (click)="showReservationFilter = !showReservationFilter">
        {{ showReservationFilter ? 'Cerrar consulta' : 'Consultar registros' }}
      </button>
    </div>
    @if (showReservationFilter) {
      <div class="card card-body p-3 mb-3">
        <label class="form-label small" for="reservation-query">Filtrar por pedido, componente o estado</label>
        <div class="input-group input-group-sm">
          <input id="reservation-query" class="form-control" [(ngModel)]="reservationQuery" (keyup.enter)="applyReservationFilter()">
          <button type="button" class="btn btn-violetta" (click)="applyReservationFilter()">Buscar</button>
          <button type="button" class="btn btn-outline-secondary" (click)="clearReservationFilter()">Limpiar</button>
        </div>
      </div>
    }
    <div class="table-responsive mb-4">
      <table class="table table-sm table-bordered bg-white">
        <thead class="table-light"><tr><th>Pedido</th><th>Componente</th><th>Cantidad</th><th>Estado</th></tr></thead>
        <tbody>
          @for (r of filteredReservations(); track $index) {
            <tr><td>{{ r.pedidoId }}</td><td>{{ r.componenteId }}</td><td>{{ r.cantidad }}</td><td>{{ r.estado }}</td></tr>
          }
          @if (!filteredReservations().length) {
            <tr><td colspan="4" class="text-center text-muted">No hay reservas que coincidan con el filtro.</td></tr>
          }
        </tbody>
      </table>
    </div>
    }

  `,
  styles: [`
    .inventory-nav {
      position: sticky;
      top: 4.5rem;
      z-index: 1010;
      background: #fff;
      padding: .5rem;
      margin-bottom: 1rem;
      border: 1px solid #dee2e6;
      border-radius: .5rem;
    }
  `]
})
export class AdminInventoryViewComponent implements OnChanges {
  @Input() components: ComponentStock[] = [];
  @Input() lots: Lot[] = [];
  @Input() movements: InventoryMovement[] = [];
  @Input() reservations: StockReservation[] = [];
  @Input() alerts: StockAlerts | null = null;
  @Input() config: OptionsConfig | null = null;
  @Input() isAdmin = false;
  @Input() busy = false;

  @Output() processExpirations = new EventEmitter<void>();
  @Output() submitAdjustment = new EventEmitter<{ loteId: string; tipo: string; cantidad: number; motivo: string }>();
  @Output() noteLot = new EventEmitter<{ id: string; observacion: string }>();
  @Output() noteMovement = new EventEmitter<{ id: number; observacion: string }>();
  @Output() createComponent = new EventEmitter<Record<string, unknown>>();

  activeSection: 'saldos' | 'nuevo' | 'ajustes' | 'lotes' | 'kardex' | 'reservas' = 'saldos';
  adjust = { loteId: '', tipo: '', cantidad: 1, motivo: '' };
  newComp = { id: '', nombre: '', tipo: '', unidad: '', perecible: '', stockMinimo: 10 };
  lotNotes: Record<string, string | undefined> = {};
  moveNotes: Record<number, string | undefined> = {};
  showComponentFilter = false;
  showLotFilter = false;
  showMovementFilter = false;
  showReservationFilter = false;
  componentQuery = '';
  componentFilter = '';
  lotQuery = '';
  lotFilter = '';
  movementQuery = '';
  movementFilter = '';
  reservationQuery = '';
  reservationFilter = '';

  date = formatDateTime;
  calendar = formatCalendarDate;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['config'] || !this.config) return;
    this.adjust.tipo ||= this.config.ajustes[0] ?? '';
    this.newComp.tipo ||= this.config.tiposComponente[0] ?? '';
    this.newComp.unidad ||= this.config.unidades[0] ?? '';
    this.newComp.perecible ||= this.config.perecible[0]?.[0] ?? '';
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
    return this.components.filter(component => this.matches(this.componentFilter,
      [component.id, component.nombre, component.unidad, component.estado]));
  }

  filteredLots(): Lot[] {
    return this.lots.filter(lot => this.matches(this.lotFilter, [
      lot.id, lot.componenteId, this.componentName(lot.componenteId), lot.saldo,
      lot.fechaIngreso, lot.fechaCaducidad, lot.observacion
    ]));
  }

  filteredMovements(): InventoryMovement[] {
    return this.movements.filter(movement => this.matches(this.movementFilter, [
      movement.id, movement.loteId, movement.tipo, movement.cantidad,
      movement.pedidoId, movement.motivo, movement.referencia, movement.fecha
    ]));
  }

  filteredReservations(): StockReservation[] {
    return this.reservations.filter(reservation => this.matches(this.reservationFilter, [
      reservation.pedidoId, reservation.componenteId, this.componentName(reservation.componenteId),
      reservation.cantidad, reservation.estado
    ]));
  }

  applyComponentFilter(): void { this.componentFilter = this.componentQuery; }
  clearComponentFilter(): void { this.componentQuery = ''; this.componentFilter = ''; }
  applyLotFilter(): void { this.lotFilter = this.lotQuery; }
  clearLotFilter(): void { this.lotQuery = ''; this.lotFilter = ''; }
  applyMovementFilter(): void { this.movementFilter = this.movementQuery; }
  clearMovementFilter(): void { this.movementQuery = ''; this.movementFilter = ''; }
  applyReservationFilter(): void { this.reservationFilter = this.reservationQuery; }
  clearReservationFilter(): void { this.reservationQuery = ''; this.reservationFilter = ''; }

  componentName(componentId: string): string {
    return this.components.find(component => component.id === componentId)?.nombre ?? '';
  }

  private matches(query: string, values: unknown[]): boolean {
    const normalizedQuery = this.normalize(query);
    return !normalizedQuery || values.some(value => this.normalize(String(value ?? '')).includes(normalizedQuery));
  }

  private normalize(value: string): string {
    return value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
  }

  emitAdjustment(): void {
    if (!this.adjust.loteId || !this.adjust.tipo || !this.adjust.motivo.trim() || !this.adjustmentQuantityValid()) return;
    this.submitAdjustment.emit({ ...this.adjust, cantidad: Number(this.adjust.cantidad) });
  }

  emitComponent(): void {
    this.createComponent.emit({ ...this.newComp, stockMinimo: Number(this.newComp.stockMinimo) });
  }
}
