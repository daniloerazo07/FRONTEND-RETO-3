import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PaymentRecord } from '../../models/domain.model';
import { formatDateTime, formatMoney, orderStateLabel } from '../../models/format.util';

const paymentDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Guayaquil', dateStyle: 'short' });
const emptyFilter = { busqueda: '', metodo: '', estado: '', desde: '', hasta: '' };

@Component({
  selector: 'app-admin-payments-view',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let rows = filteredPayments();
    <details class="record-query mb-3">
      <summary>Consultar registros de pago</summary>
      <form class="record-query__content" (ngSubmit)="applyFilter()">
        <div class="row g-3">
          <div class="col-lg-6">
            <label class="form-label small" for="payment-search">Pago, pedido, cliente o referencia</label>
            <input id="payment-search" name="busqueda" class="form-control" maxlength="100"
              placeholder="Ej. número de pedido" [(ngModel)]="draft.busqueda">
          </div>
          <div class="col-sm-6 col-lg-3">
            <label class="form-label small" for="payment-method">Método</label>
            <select id="payment-method" name="metodo" class="form-select" [(ngModel)]="draft.metodo">
              <option value="">Todos los métodos</option>
              @for (method of methods; track method) { <option [value]="method">{{ label(method) }}</option> }
            </select>
          </div>
          <div class="col-sm-6 col-lg-3">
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

    <section class="payment-history card shadow-sm" aria-labelledby="payment-history-title">
      <div class="card-header bg-white">
        <h2 id="payment-history-title" class="h6 mb-0 fw-bold">Historial de pagos</h2>
      </div>
      @if (rows.length) {
        <div class="table-responsive" role="region" aria-labelledby="payment-history-title" tabindex="0">
          <table class="table table-hover align-middle mb-0">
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
                    {{ label(payment.metodo) }}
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
                  <td class="text-end text-nowrap fw-semibold payment-amount">{{ money(payment.monto) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <p class="text-muted text-center p-4 mb-0" role="status">
          {{ payments.length ? 'No hay pagos que coincidan con los filtros.' : 'Aún no hay pagos registrados.' }}
        </p>
      }
    </section>
  `,
  styles: [`
    .payment-history {
      border-radius: .75rem;
      overflow: hidden;
    }

    .payment-history .card-header {
      padding: .85rem 1rem;
    }

    .payment-history thead th {
      background: var(--violetta-50);
      color: var(--violetta-700);
      font-size: .8rem;
      white-space: nowrap;
    }

    .payment-history :is(td, th) {
      padding: .7rem .85rem;
      overflow-wrap: anywhere;
    }

    .payment-history time,
    .payment-amount {
      font-variant-numeric: tabular-nums;
    }
  `]
})
export class AdminPaymentsViewComponent {
  @Input() payments: PaymentRecord[] = [];

  readonly methods = ['TARJETA', 'TRANSFERENCIA', 'EFECTIVO'];
  readonly states = ['CONFIRMADO', 'PENDIENTE', 'RECHAZADO', 'CANCELADO'];
  readonly label = orderStateLabel;
  readonly date = formatDateTime;
  readonly money = formatMoney;
  draft = { ...emptyFilter };
  private filter = { ...emptyFilter };

  filteredPayments(): PaymentRecord[] {
    const { busqueda, estado, metodo, desde, hasta } = this.filter;
    return this.payments.filter(payment => {
      if ((estado && payment.estado !== estado) || (metodo && payment.metodo !== metodo)) return false;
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
