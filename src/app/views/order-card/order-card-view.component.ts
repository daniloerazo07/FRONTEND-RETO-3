import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Invoice, Order, ProductionOrder } from '../../models/domain.model';
import { formatCalendarDate, formatDateTime, formatMoney, orderStateLabel } from '../../models/format.util';

@Component({
  selector: 'app-order-card-view',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="embedded ? '' : 'card mb-3 shadow-sm'">
      @if (!embedded) {
        <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <strong>Pedido #{{ order.id }}</strong>
            <span class="badge ms-2" [class.text-bg-success]="order.estado === 'ENTREGADO'"
              [class.text-bg-danger]="order.estado === 'CANCELADO'"
              [class.text-bg-primary]="order.estado !== 'ENTREGADO' && order.estado !== 'CANCELADO'">
              {{ label(order.estado) }}
            </span>
          </div>
          <div class="d-flex align-items-center gap-2">
            <strong>{{ money(order.total) }}</strong>
            <button type="button" class="btn btn-sm btn-outline-secondary" (click)="expanded = !expanded">
              {{ expanded ? 'Ocultar' : 'Ver detalle' }}
            </button>
          </div>
        </div>
      }

      @if (embedded || expanded) {
        <div [class.card-body]="!embedded">
          <p class="small text-muted mb-2">
            Fecha: {{ date(order.fecha) }}
            @if (operator && order.comprador) {
              · Cliente: {{ order.comprador.nombre }} {{ order.comprador.apellido }}
            }
          </p>
          <p class="small mb-2">
            <strong>{{ order.entrega.tipo === 'RETIRO' ? 'Retiro' : 'Domicilio' }}</strong>
            · Programado: {{ calendar(order.entrega.fechaProgramada) }}
            @if (order.entrega.franja) { ({{ order.entrega.franja }}) }
          </p>
          @if (order.entrega.tipo === 'DOMICILIO') {
            <p class="small mb-2">
              Destinatario: {{ order.entrega.nombreDestinatario }} ·
              {{ order.entrega.callePrincipal }}, {{ order.entrega.ciudad }}, {{ order.entrega.provincia }}
            </p>
          }
          @if (order.entrega.fechaReal) {
            <p class="small text-success mb-2">Entregado el {{ date(order.entrega.fechaReal) }}</p>
          }
          @if (order.ivaPorcentaje !== null && order.ivaPorcentaje !== undefined) {
            <p class="small mb-2">
              Subtotal {{ money(order.subtotal) }} · Envío {{ money(order.costoEnvio) }} ·
              IVA ({{ order.ivaPorcentaje }} %) {{ money(order.iva) }}
            </p>
          }

          <h4 class="h6 mt-3">Arreglos</h4>
          <ul class="list-group list-group-flush mb-3">
            @for (item of order.items; track item.productoId) {
              <li class="list-group-item px-0 py-1 d-flex justify-content-between small">
                <span>
                  {{ item.cantidad }} × {{ item.nombre }}
                  @if (item.mensaje) { <em class="text-muted"> — "{{ item.mensaje }}"</em> }
                </span>
                <strong>{{ money(item.totalLinea) }}</strong>
              </li>
            }
          </ul>

          <div class="row g-3 mb-3">
            <div class="col-md-6">
              <h4 class="h6">Historial</h4>
              <ul class="small ps-3 mb-0">
                @for (event of order.historial; track $index) {
                  <li>{{ label(event.estado) }} · {{ date(event.fecha) }}</li>
                }
              </ul>
            </div>
            <div class="col-md-6">
              <h4 class="h6">Pagos</h4>
              <ul class="small ps-3 mb-0">
                @for (p of order.pagos; track p.id) {
                  <li>
                    {{ label(p.metodo) }} · {{ label(p.estado) }} · {{ money(p.monto) }}
                    @if (p.observacion) { ({{ p.observacion }}) }
                  </li>
                }
              </ul>
            </div>
          </div>

          @if (errorMessage) {
            <div class="alert alert-danger py-2 small">{{ errorMessage }}</div>
          }

          <div class="d-flex flex-wrap gap-2">
            @if (!operator && order.estado === 'PENDIENTE_PAGO') {
              <button type="button" class="btn btn-sm btn-violetta" [disabled]="busy"
                (click)="retryPayment.emit(order.id)">
                Pagar ahora
              </button>
            }

            @if (!operator && order.estado === 'ENVIADO' && order.entrega.tipo === 'DOMICILIO') {
              <button type="button" class="btn btn-sm btn-success" [disabled]="busy"
                (click)="confirmReceipt.emit(order.id)">
                Confirmar que recibí mi pedido
              </button>
            }

            @if (operator && nextState) {
              <button type="button" class="btn btn-sm btn-violetta" [disabled]="busy"
                (click)="advanceState.emit({ orderId: order.id, estado: nextState })">
                Marcar {{ label(nextState).toLowerCase() }}
              </button>
            }

            @if (operator) {
              <button type="button" class="btn btn-sm btn-outline-primary" [disabled]="busy"
                (click)="loadProduction.emit(order.id)">
                Ver orden de producción
              </button>
            }

            @if (order.factura) {
              <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="busy"
                (click)="loadInvoice.emit(order.id)">
                Ver comprobante académico
              </button>
            }

            @if (canCancel) {
              <button type="button" class="btn btn-sm btn-outline-danger" [disabled]="busy"
                (click)="cancelOrder.emit({ orderId: order.id })">
                Cancelar pedido
              </button>
            }
          </div>

          @if (operator && canEmitInvoice) {
            <div class="mt-3 p-3 bg-light rounded border">
              <h5 class="h6">Emitir comprobante académico</h5>
              <div class="row g-2">
                <div class="col-md-3">
                  <input class="form-control form-control-sm" [(ngModel)]="invoiceId" placeholder="Cédula o RUC" maxlength="13">
                </div>
                <div class="col-md-4">
                  <input class="form-control form-control-sm" [(ngModel)]="invoiceName" placeholder="Nombre o razón social" maxlength="150">
                </div>
                <div class="col-md-5">
                  <input class="form-control form-control-sm" [(ngModel)]="invoiceAddress" placeholder="Dirección de facturación" maxlength="250">
                </div>
              </div>
              <button type="button" class="btn btn-sm btn-leaf mt-2" [disabled]="busy || !invoiceId || !invoiceName || !invoiceAddress"
                (click)="emitInvoice.emit({ orderId: order.id, identificacion: invoiceId, nombreRazonSocial: invoiceName, direccion: invoiceAddress })">
                Emitir comprobante
              </button>
            </div>
          }

          @if (production) {
            <div class="mt-3 p-3 bg-light rounded border">
              <h5 class="h6">Orden de producción · {{ production.pedidoId }}</h5>
              <p class="small mb-2">{{ production.motivo }}</p>
              <div class="table-responsive">
                <table class="table table-sm table-bordered mb-2">
                  <thead><tr><th>Componente</th><th>Cantidad</th><th>Unidad</th><th>Reserva</th></tr></thead>
                  <tbody>
                    @for (c of production.componentes; track c.componenteId) {
                      <tr><td>{{ c.nombre }}</td><td>{{ c.cantidad }}</td><td>{{ c.unidad }}</td><td>{{ c.estado }}</td></tr>
                    }
                  </tbody>
                </table>
              </div>
              @if (production.salidas.length) {
                <table class="table table-sm table-bordered mb-0">
                  <thead><tr><th>Componente</th><th>Lote</th><th>Consumido</th></tr></thead>
                  <tbody>
                    @for (s of production.salidas; track $index) {
                      <tr><td>{{ s.componenteId }}</td><td>{{ s.loteId }}</td><td>{{ s.cantidad }}</td></tr>
                    }
                  </tbody>
                </table>
              }
            </div>
          }

          @if (invoice) {
            <div class="mt-3 p-3 bg-light rounded border">
              <h5 class="h6">Comprobante académico {{ invoice.id }}</h5>
              <p class="small mb-1">{{ invoice.nombreRazonSocial }} · {{ invoice.identificacion }}</p>
              <p class="small mb-2">{{ invoice.direccion }} · {{ date(invoice.fecha) }} · {{ invoice.estado }}</p>
              <table class="table table-sm table-bordered mb-2">
                <thead><tr><th>Arreglo</th><th>Cant.</th><th>P. Unitario</th></tr></thead>
                <tbody>
                  @for (d of invoice.detalleFacturaList; track $index) {
                    <tr><td>{{ d.descripcion }}</td><td>{{ d.cantidad }}</td><td>{{ money(d.precioUnitario) }}</td></tr>
                  }
                </tbody>
              </table>
              <p class="small fw-bold mb-0">
                Base {{ money(invoice.subtotal) }} · IVA {{ money(invoice.iva) }} · Total {{ money(invoice.total) }}
              </p>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class OrderCardViewComponent {
  @Input({ required: true }) order!: Order;
  @Input() operator = false;
  @Input() embedded = false;
  @Input() busy = false;
  @Input() expanded = false;
  @Input() invoice: Invoice | null = null;
  @Input() production: ProductionOrder | null = null;
  @Input() errorMessage = '';

  @Output() retryPayment = new EventEmitter<string>();
  @Output() confirmReceipt = new EventEmitter<string>();
  @Output() cancelOrder = new EventEmitter<{ orderId: string }>();
  @Output() advanceState = new EventEmitter<{ orderId: string; estado: string }>();
  @Output() loadInvoice = new EventEmitter<string>();
  @Output() loadProduction = new EventEmitter<string>();
  @Output() emitInvoice = new EventEmitter<{ orderId: string; identificacion: string; nombreRazonSocial: string; direccion: string }>();

  invoiceId = '';
  invoiceName = '';
  invoiceAddress = '';

  money = formatMoney;
  date = formatDateTime;
  calendar = formatCalendarDate;
  label = orderStateLabel;

  get nextState(): string | null {
    if (this.order.estado === 'LISTO_ENVIO') {
      return this.order.entrega.tipo === 'RETIRO' ? 'ENTREGADO' : 'ENVIADO';
    }
    const map: Record<string, string> = {
      CONFIRMADO: 'EN_PREPARACION',
      EN_PREPARACION: 'LISTO_ENVIO',
      ENVIADO: 'ENTREGADO'
    };
    return map[this.order.estado] ?? null;
  }

  get canCancel(): boolean {
    const paid = this.order.pagos.some(p => p.estado === 'CONFIRMADO');
    const simulated = this.order.pagos.some(
      p => p.estado === 'CONFIRMADO' && p.observacion === 'Pago simulado confirmado'
    );
    return ['PENDIENTE_PAGO', 'CONFIRMADO'].includes(this.order.estado) && (!paid || simulated || this.operator);
  }

  get canEmitInvoice(): boolean {
    const paid = this.order.pagos.some(p => p.estado === 'CONFIRMADO');
    return paid && !this.order.factura && !['CANCELADO', 'CONFIRMADO'].includes(this.order.estado);
  }
}
