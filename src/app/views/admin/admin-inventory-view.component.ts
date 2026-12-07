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
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <h3 class="h5 mb-0">Saldos y control de inventario</h3>
      <button type="button" class="btn btn-sm btn-violetta" [disabled]="busy" (click)="processExpirations.emit()">
        Procesar caducidades
      </button>
    </div>

    @if (isAdmin) {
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
    <div class="table-responsive mb-4">
      <table class="table table-sm table-striped table-bordered bg-white">
        <thead class="table-light">
          <tr><th>Componente</th><th>Unidad</th><th>Físico</th><th>Utilizable</th><th>Reservado</th><th>Disponible</th><th>Mínimo</th></tr>
        </thead>
        <tbody>
          @for (c of components; track c.id) {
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
        </tbody>
      </table>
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

    <div class="card mb-4 shadow-sm">
      <div class="card-header bg-white"><strong>Registrar ajuste de inventario</strong></div>
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label small" for="adj-lot">Lote</label>
            <select id="adj-lot" class="form-select form-select-sm" [(ngModel)]="adjust.loteId">
              <option value="">Selecciona lote</option>
              @for (lot of lots; track lot.id) {
                <option [value]="lot.id">{{ lot.id }} · {{ lot.componenteId }} ({{ lot.saldo }})</option>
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
            <input id="adj-qty" type="number" min="0.01" step="0.01" class="form-control form-control-sm" [(ngModel)]="adjust.cantidad">
          </div>
          <div class="col-md-4">
            <label class="form-label small" for="adj-reason">Motivo</label>
            <input id="adj-reason" class="form-control form-control-sm" [(ngModel)]="adjust.motivo" maxlength="300">
          </div>
        </div>
        <button type="button" class="btn btn-sm btn-leaf mt-2" [disabled]="busy || !adjust.loteId || !adjust.motivo"
          (click)="emitAdjustment()">
          Registrar ajuste
        </button>
      </div>
    </div>

    <h4 class="h6">Lotes y caducidad</h4>
    <div class="table-responsive mb-4">
      <table class="table table-sm table-bordered bg-white align-middle">
        <thead class="table-light">
          <tr><th>Lote</th><th>Componente</th><th>Saldo</th><th>Ingreso</th><th>Vence</th><th>Observación</th></tr>
        </thead>
        <tbody>
          @for (lot of lots; track lot.id) {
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
        </tbody>
      </table>
    </div>

    <h4 class="h6">Movimientos recientes del inventario</h4>
    <div class="table-responsive mb-4">
      <table class="table table-sm table-bordered bg-white align-middle">
        <thead class="table-light">
          <tr><th>Fecha</th><th>Lote</th><th>Tipo</th><th>Cantidad</th><th>Pedido</th><th>Motivo</th><th>Observación</th></tr>
        </thead>
        <tbody>
          @for (mov of movements.slice(0, 30); track mov.id) {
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
        </tbody>
      </table>
    </div>

    <h4 class="h6">Reservas de inventario</h4>
    <div class="table-responsive mb-4">
      <table class="table table-sm table-bordered bg-white">
        <thead class="table-light"><tr><th>Pedido</th><th>Componente</th><th>Cantidad</th><th>Estado</th></tr></thead>
        <tbody>
          @for (r of reservations.slice(0, 30); track $index) {
            <tr><td>{{ r.pedidoId }}</td><td>{{ r.componenteId }}</td><td>{{ r.cantidad }}</td><td>{{ r.estado }}</td></tr>
          }
        </tbody>
      </table>
    </div>


  `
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

  adjust = { loteId: '', tipo: '', cantidad: 1, motivo: '' };
  newComp = { id: '', nombre: '', tipo: '', unidad: '', perecible: '', stockMinimo: 10 };
  lotNotes: Record<string, string | undefined> = {};
  moveNotes: Record<number, string | undefined> = {};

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

  emitAdjustment(): void {
    this.submitAdjustment.emit({ ...this.adjust, cantidad: Number(this.adjust.cantidad) });
  }

  emitComponent(): void {
    this.createComponent.emit({ ...this.newComp, stockMinimo: Number(this.newComp.stockMinimo) });
  }
}
