import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PaymentRecord } from '../../models/domain.model';
import { formatDateTime, formatMoney, orderStateLabel } from '../../models/format.util';
import { AdminTableComponent } from './admin-table.component';

const paymentDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Guayaquil', dateStyle: 'short' });
const emptyFilter = { busqueda: '', estado: '', desde: '', hasta: '' };

@Component({
  selector: 'app-admin-payments-view',
  standalone: true,
  imports: [FormsModule, AdminTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let rows = filteredPayments();
    <details class="record-query mb-3">
      <summary>Consultar registros de pago</summary>
      <form class="record-query__content" (ngSubmit)="applyFilter()">
        <div class="row g-3">
          <div class="col-md-8 col-lg-9">
            <label class="form-label small" for="payment-search">Pago, pedido, cliente o referencia</label>
            <input id="payment-search" name="busqueda" class="form-control" maxlength="100"
              placeholder="Ej. número de pedido" [(ngModel)]="draft.busqueda">
          </div>
          <div class="col-md-4 col-lg-3">
            <label class="form-label small" for="payment-status">Estado</label>
            <select id="payment-status" name="estado" class="form-select" [(ngModel)]="draft.estado">
              <option value="">Todos los estados</option>
              @for (state of states; track state) { <option [value]="state">{{ label(state) }}</option> }
            </select>
          </div>
          <div class="col-sm-6 col-lg-3">
            <label class="form-label small" for="payment-from">Fecha desde</label>
            <input id="payment-from" name="desde" type="date" class="form-control" [(ngModel)]="draft.desde"
              aria-describedby="payment-date-help">
          </div>
          <div class="col-sm-6 col-lg-3">
            <label class="form-label small" for="payment-to">Fecha hasta</label>
            <input id="payment-to" name="hasta" type="date" class="form-control" [(ngModel)]="draft.hasta"
              aria-describedby="payment-date-help">
          </div>
          <div class="col-lg-6 align-self-end">
            <div class="d-flex flex-wrap gap-2">
              <button type="submit" class="btn btn-violetta" [disabled]="!validDateRange()">Buscar registros</button>
              <button type="button" class="btn btn-outline-secondary" (click)="clearFilter()">Limpiar filtros</button>
            </div>
          </div>
        </div>
        <p id="payment-date-help" class="form-text mb-0">Se usa la fecha de confirmación cuando está disponible y la de registro en los demás casos.</p>
        @if (!validDateRange()) {
          <p class="small text-danger mb-0" role="alert">La fecha final debe ser igual o posterior a la inicial.</p>
        }
        <p class="record-query__result" aria-live="polite">
          {{ rows.length }} {{ rows.length === 1 ? 'pago encontrado' : 'pagos encontrados' }}
        </p>
      </form>
    </details>

    <app-admin-table heading="Historial de pagos">
      @if (rows.length) {
        <table class="table">
          <thead>
            <tr>
              <th scope="col">Pago</th>
              <th scope="col">Pedido y cliente</th>
              <th scope="col">Método</th>
              <th scope="col">Registro</th>
              <th scope="col">Confirmación</th>
              <th scope="col">Estado</th>
              <th scope="col" class="text-end">Monto</th>
            </tr>
          </thead>
          <tbody>
            @for (payment of rows; track payment.id) {
              <tr>
                <th scope="row" class="text-violetta">#{{ payment.id }}</th>
                <td>
                  <div class="fw-semibold">{{ payment.pedidoId }}</div>
                  <div class="small text-muted">{{ payment.cliente }}</div>
                </td>
                <td>
                  <span class="text-nowrap">{{ label(payment.metodo) }}</span>
                  @if (payment.referencia) { <div class="small text-muted">{{ payment.referencia }}</div> }
                </td>
                <td class="text-nowrap"><time [attr.datetime]="payment.fecha">{{ date(payment.fecha) }}</time></td>
                <td class="text-nowrap">
                  @if (payment.fechaConfirmacion; as confirmed) {
                    <time [attr.datetime]="confirmed">{{ date(confirmed) }}</time>
                  } @else { <span class="text-muted">—</span> }
                </td>
                <td>
                  <span class="badge rounded-pill" [class]="stateClass(payment.estado)">{{ label(payment.estado) }}</span>
                  @if (payment.observacion) { <div class="small text-muted mt-1">{{ payment.observacion }}</div> }
                </td>
                <td class="text-end text-nowrap fw-semibold admin-table-number">{{ money(payment.monto) }}</td>
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <p class="text-muted text-center p-4 mb-0" role="status">
          {{ payments.length ? 'No hay pagos que coincidan con los filtros.' : 'Aún no hay pagos registrados.' }}
        </p>
      }
    </app-admin-table>
  `
})
export class AdminPaymentsViewComponent {
  @Input() payments: PaymentRecord[] = [];

  readonly states = ['CONFIRMADO', 'PENDIENTE', 'RECHAZADO', 'CANCELADO'];
  readonly label = orderStateLabel;
  readonly date = formatDateTime;
  readonly money = formatMoney;
  draft = { ...emptyFilter };
  private filter = { ...emptyFilter };

  filteredPayments(): PaymentRecord[] {
    const { busqueda, estado, desde, hasta } = this.filter;
    return this.payments.filter(payment => {
      if (estado && payment.estado !== estado) return false;
      if (busqueda && ![String(payment.id), payment.pedidoId, payment.cliente, payment.referencia ?? '']
        .some(value => this.normalize(value).includes(busqueda))) return false;
      if (!desde && !hasta) return true;
      const date = paymentDate.format(new Date(payment.fechaConfirmacion ?? payment.fecha));
      return (!desde || date >= desde) && (!hasta || date <= hasta);
    });
  }

  validDateRange(): boolean {
    return !this.draft.desde || !this.draft.hasta || this.draft.desde <= this.draft.hasta;
  }

  applyFilter(): void {
    if (this.validDateRange()) this.filter = { ...this.draft, busqueda: this.normalize(this.draft.busqueda) };
  }

  clearFilter(): void {
    this.draft = { ...emptyFilter };
    this.applyFilter();
  }

  stateClass(state: string): string {
    const classes: Record<string, string> = {
      CONFIRMADO: 'text-bg-success', PENDIENTE: 'text-bg-warning', RECHAZADO: 'text-bg-danger'
    };
    return classes[state] ?? 'text-bg-secondary';
  }

  private normalize(value: string): string {
    return value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  }
}
