import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CartState } from '../../models/domain.model';
import { formatDateTime, formatMoney, safeImageUrl } from '../../models/format.util';

@Component({
  selector: 'app-cart-drawer-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open) {
      <div
        class="modal-backdrop fade show"
        style="z-index: 1040;"
        (click)="closeDrawer.emit()"
        aria-hidden="true"
      ></div>
      <aside
        class="offcanvas offcanvas-end show bg-white shadow-lg"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        style="visibility: visible; z-index: 1050; width: min(100vw, 430px);"
      >
        <div class="offcanvas-header border-bottom">
          <div>
            <p class="eyebrow mb-0">Tu selección</p>
            <h2 class="h4 offcanvas-title mb-0" id="cart-drawer-title">Carrito</h2>
          </div>
          <button type="button" class="btn-close" aria-label="Cerrar carrito" (click)="closeDrawer.emit()"></button>
        </div>

        <div class="offcanvas-body d-flex flex-column">
          @if (feedback.message) {
            <div
              class="alert py-2 small"
              [class.alert-danger]="feedback.error"
              [class.alert-success]="!feedback.error"
              role="status"
            >
              {{ feedback.message }}
            </div>
          }

          @if (!cart.items.length) {
            <div class="text-center my-auto py-5">
              <i class="bi bi-bag fs-1 text-muted d-block mb-2" aria-hidden="true"></i>
              <h3 class="h5">Tu carrito está vacío</h3>
              <p class="text-muted small">Explora la colección para agregar un arreglo floral.</p>
            </div>
          } @else {
            <div class="d-grid gap-3 overflow-auto pe-1">
              @for (item of cart.items; track item.producto.id) {
                <article class="card border shadow-none">
                  <div class="card-body p-2 d-flex gap-3 align-items-center">
                    <img
                      [src]="img(item.producto.imagen)"
                      alt=""
                      width="68"
                      height="68"
                      class="rounded object-fit-cover flex-shrink-0"
                    >
                    <div class="flex-grow-1 min-w-0">
                      <div class="d-flex justify-content-between align-items-start gap-2">
                        <h3 class="h6 mb-0 text-truncate">{{ item.producto.nombre }}</h3>
                        <button
                          type="button"
                          class="btn btn-sm btn-link text-danger p-0"
                          [disabled]="busy"
                          [attr.aria-label]="'Eliminar ' + item.producto.nombre + ' del carrito'"
                          (click)="removeItem.emit(item.producto.id)"
                        >
                          <i class="bi bi-trash"></i>
                        </button>
                      </div>
                      <p class="small text-muted mb-2">{{ money(item.producto.precio) }} c/u</p>
                      <div class="d-flex justify-content-between align-items-center">
                        <div class="btn-group btn-group-sm" role="group" [attr.aria-label]="'Cantidad de ' + item.producto.nombre">
                          <button
                            type="button"
                            class="btn btn-outline-secondary"
                            [disabled]="busy"
                            [attr.aria-label]="'Disminuir cantidad de ' + item.producto.nombre"
                            (click)="changeQuantity.emit({ id: item.producto.id, quantity: item.cantidad - 1 })"
                          >
                            −
                          </button>
                          <span class="btn btn-outline-secondary disabled text-dark fw-semibold">
                            {{ item.cantidad }}
                          </span>
                          <button
                            type="button"
                            class="btn btn-outline-secondary"
                            [disabled]="busy"
                            [attr.aria-label]="'Aumentar cantidad de ' + item.producto.nombre"
                            (click)="changeQuantity.emit({ id: item.producto.id, quantity: item.cantidad + 1 })"
                          >
                            +
                          </button>
                        </div>
                        <strong>{{ money(item.totalLinea) }}</strong>
                      </div>
                    </div>
                  </div>
                </article>
              }
            </div>
          }

          <div class="mt-auto pt-3 border-top">
            <div class="d-flex justify-content-between small mb-1">
              <span>Subtotal</span>
              <strong>{{ money(cart.subtotal) }}</strong>
            </div>
            <div class="d-flex justify-content-between small mb-1">
              <span>IVA ({{ cart.ivaPorcentaje }} %)</span>
              <strong>{{ shippingPending ? '…' : money(cart.iva) }}</strong>
            </div>
            <div class="d-flex justify-content-between small mb-1">
              <span>Entrega estimada</span>
              @if (shippingPending) {
                <span class="text-muted" role="status">Actualizando envío…</span>
              } @else if (shippingUnavailable) {
                <button type="button" class="btn btn-link btn-sm p-0" (click)="retryShipping.emit()">Reintentar tarifa</button>
              } @else if (cart.envio === null) {
                <span class="text-muted">Al elegir la dirección</span>
              } @else {
                <strong>{{ cart.envio === 0 ? 'Gratis' : money(cart.envio) }}</strong>
              }
            </div>
            <div class="d-flex justify-content-between fs-5 mb-2">
              <span class="fw-bold">{{ !shippingPending && cart.envio === null ? 'Total sin envío' : 'Total' }}</span>
              <strong class="text-violetta">{{ shippingPending ? '…' : money(cart.total) }}</strong>
            </div>
            @if (cart.actualizado) {
              <p class="small text-muted mb-2">Actualizado {{ formatUpdated(cart.actualizado) }}</p>
            }
            <div class="d-grid gap-2">
              <button
                type="button"
                class="btn btn-violetta"
                [disabled]="busy || (canShop && cart.cantidad === 0)"
                (click)="goToCheckout.emit()"
              >
                {{ canShop ? 'Finalizar compra' : 'Iniciar sesión para comprar' }}
              </button>
              <button
                type="button"
                class="btn btn-outline-secondary btn-sm"
                [disabled]="busy || cart.cantidad === 0"
                (click)="clearCart.emit()"
              >
                Vaciar carrito
              </button>
            </div>
          </div>
        </div>
      </aside>
    }
  `
})
export class CartDrawerViewComponent {
  @Input({ required: true }) cart!: CartState;
  @Input() open = false;
  @Input() busy = false;
  @Input() canShop = false;
  @Input() shippingPending = false;
  @Input() shippingUnavailable = false;
  @Input() feedback: { message: string; error: boolean } = { message: '', error: false };

  @Output() closeDrawer = new EventEmitter<void>();
  @Output() changeQuantity = new EventEmitter<{ id: string; quantity: number }>();
  @Output() removeItem = new EventEmitter<string>();
  @Output() clearCart = new EventEmitter<void>();
  @Output() goToCheckout = new EventEmitter<void>();
  @Output() retryShipping = new EventEmitter<void>();

  money = formatMoney;
  img = safeImageUrl;
  formatUpdated = formatDateTime;
}
