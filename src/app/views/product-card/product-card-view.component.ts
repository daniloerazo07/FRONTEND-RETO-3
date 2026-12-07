import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Product } from '../../models/domain.model';
import { formatMoney, safeImageUrl } from '../../models/format.util';

@Component({
  selector: 'app-product-card-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card h-100 card-product shadow-sm overflow-hidden">
      <img
        [src]="imageUrl"
        [alt]="product.alt || ('Arreglo floral ' + product.nombre)"
        class="card-img-top product-img-cover"
        loading="lazy"
        referrerpolicy="no-referrer"
      >
      <div class="card-body d-flex flex-column">
        <p class="eyebrow mb-1">{{ product.detalle || 'Arreglo de temporada' }}</p>
        <h3 class="h5 card-title mb-2">{{ product.nombre }}</h3>
        <p class="card-text text-muted small flex-grow-1">{{ product.descripcion }}</p>
        <div class="d-flex justify-content-between align-items-center mt-3 pt-2 border-top">
          <span class="fs-5 fw-bold text-violetta">{{ priceText }}</span>
          <span class="badge" [class.text-bg-success]="product.cantidadFabricable > 0" [class.text-bg-secondary]="product.cantidadFabricable === 0">
            {{ product.cantidadFabricable > 0 ? product.cantidadFabricable + ' disponibles' : 'Agotado' }}
          </span>
        </div>
      </div>
      <div class="card-footer bg-transparent border-top-0 pb-3 px-3">
        <button
          type="button"
          class="btn w-100"
          [class.btn-leaf]="product.cantidadFabricable > 0"
          [class.btn-secondary]="product.cantidadFabricable === 0"
          [disabled]="product.cantidadFabricable === 0 || busy"
          [attr.aria-label]="'Agregar ' + product.nombre + ' al carrito'"
          (click)="addToCart.emit(product.id)"
        >
          @if (product.cantidadFabricable > 0) {
            <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> Agregar al carrito
          } @else {
            Agotado
          }
        </button>
      </div>
    </article>
  `
})
export class ProductCardViewComponent {
  @Input({ required: true }) product!: Product;
  @Input() busy = false;
  @Output() addToCart = new EventEmitter<string>();

  get imageUrl(): string {
    return safeImageUrl(this.product.imagen);
  }

  get priceText(): string {
    return formatMoney(this.product.precio);
  }
}
