import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../models/auth.service';
import { CartService } from '../../models/cart.service';
import { CatalogService } from '../../models/catalog.service';
import { ProductCardViewComponent } from '../../views/product-card/product-card-view.component';

@Component({
  selector: 'app-storefront-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ProductCardViewComponent],
  template: `
    <section class="bg-leaf-dark py-5">
      <div class="container py-lg-4">
        <div class="row align-items-center g-4">
          <div class="col-lg-6">
            <p class="eyebrow text-white-50 mb-2">Flores frescas · Compra en línea</p>
            <h1 class="display-3 fw-normal mb-3">Flores que hablan por ti.</h1>
            <p class="lead text-white-50 mb-4">
              Elige el arreglo perfecto, agrégalo a tu carrito y prepara un detalle inolvidable.
            </p>
            <div class="d-flex flex-wrap gap-3 mb-4">
              <a class="btn btn-violetta btn-lg" href="#coleccion">Ver colección</a>
              <button type="button" class="btn btn-outline-light btn-lg" (click)="cart.openDrawer()">
                Revisar carrito
              </button>
            </div>
            <div class="row g-2 pt-3 border-top border-white border-opacity-25 small text-white-50">
              <div class="col-sm-4">✓ Flores seleccionadas</div>
              <div class="col-sm-4">✓ Arreglos para cada ocasión</div>
              <div class="col-sm-4">✓ Seguimiento en línea</div>
            </div>
          </div>
          <div class="col-lg-6">
            <img
              src="assets/img/hero-violetta.png"
              alt="Ramo de rosas coral, ranúnculos rosados y flores blancas en un jarrón verde"
              class="img-fluid rounded-3 shadow-lg w-100 object-fit-cover"
              style="max-height: 440px;"
            >
          </div>
        </div>
      </div>
    </section>

    <section class="bg-violetta-soft border-bottom py-5" id="ocasiones">
      <div class="container">
        <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <p class="eyebrow mb-1">Encuentra el gesto perfecto</p>
            <h2 class="h1 mb-0">Una flor para cada historia</h2>
          </div>
          <a class="fw-bold text-violetta text-decoration-none" href="#coleccion" (click)="selectOccasion('todos')">
            Explorar todo →
          </a>
        </div>
        <div class="row g-3">
          @for (occ of catalog.occasions(); track occ.id; let i = $index) {
            <div class="col-md-6 col-lg-3">
              <button
                type="button"
                class="card h-100 w-100 text-start p-3 border bg-white shadow-sm"
                [class.border-primary]="catalog.selectedOccasion() === occ.id"
                (click)="selectOccasion(occ.id)"
              >
                <span class="badge text-bg-light text-violetta align-self-start mb-2">0{{ i + 1 }}</span>
                <strong class="d-block fs-5">{{ occ.nombre }}</strong>
                <small class="text-muted">{{ occ.detalle }}</small>
              </button>
            </div>
          }
        </div>
      </div>
    </section>

    <section class="py-5" id="coleccion">
      <div class="container">
        <div class="row align-items-end g-3 mb-4">
          <div class="col-lg-7">
            <p class="eyebrow mb-1">Favoritos de temporada</p>
            <h2 class="h1 mb-0">Arreglos hechos para emocionar</h2>
          </div>
          <div class="col-lg-5">
            <label class="form-label small fw-semibold mb-1" for="catalog-search">Buscar arreglo</label>
            <input
              id="catalog-search"
              type="search"
              class="form-control"
              placeholder="Buscar por nombre o detalle..."
              [ngModel]="searchTerm()"
              (ngModelChange)="searchTerm.set($event)"
            >
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filtrar arreglos por ocasión">
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-violetta]="catalog.selectedOccasion() === 'todos'"
            [class.btn-outline-secondary]="catalog.selectedOccasion() !== 'todos'"
            (click)="selectOccasion('todos')"
          >
            Todos
          </button>
          @for (occ of catalog.occasions(); track occ.id) {
            <button
              type="button"
              class="btn btn-sm"
              [class.btn-violetta]="catalog.selectedOccasion() === occ.id"
              [class.btn-outline-secondary]="catalog.selectedOccasion() !== occ.id"
              (click)="selectOccasion(occ.id)"
            >
              {{ occ.nombre }}
            </button>
          }
        </div>

        @if (actionError()) {
          <div class="alert alert-danger" role="alert">{{ actionError() }}</div>
        }

        @if (catalog.loading()) {
          <div class="text-center py-5" role="status">
            <div class="spinner-border text-primary" aria-hidden="true"></div>
            <p class="mt-2 text-muted">Cargando colección…</p>
          </div>
        } @else if (catalog.error()) {
          <div class="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
            <span>{{ catalog.error() }}</span>
            <button type="button" class="btn btn-sm btn-outline-danger" (click)="catalog.loadCatalog()">
              Reintentar carga
            </button>
          </div>
        } @else if (!visibleProducts().length) {
          <p class="text-muted py-4">No hay arreglos disponibles con el filtro seleccionado.</p>
        } @else {
          <div class="row g-4">
            @for (product of visibleProducts(); track product.id) {
              <div class="col-sm-6 col-lg-4">
                <app-product-card-view
                  [product]="product"
                  [busy]="cart.busy()"
                  (addToCart)="onAddToCart($event)"
                />
              </div>
            }
          </div>
        }
      </div>
    </section>

    <section class="bg-white border-top border-bottom py-5" id="como-funciona">
      <div class="container">
        <div class="row g-4 align-items-center">
          <div class="col-lg-5">
            <p class="eyebrow mb-1">Simple de principio a fin</p>
            <h2 class="h1 mb-3">Tu detalle, en buenas manos.</h2>
            <p class="text-muted mb-4">
              Selecciona un arreglo, ajusta la cantidad desde el carrito y confirma tu envío en pocos pasos.
            </p>
            @if (auth.canShop()) {
              <a class="btn btn-leaf" routerLink="/checkout">Ir a finalizar pedido</a>
            } @else {
              <a class="btn btn-leaf" routerLink="/login">Iniciar sesión para ordenar</a>
            }
          </div>
          <div class="col-lg-7">
            <div class="row g-3">
              <div class="col-md-4">
                <div class="p-3 border rounded bg-light h-100">
                  <span class="badge text-bg-primary mb-2">01</span>
                  <h3 class="h5">Elige</h3>
                  <p class="small text-muted mb-0">Explora la colección y filtra por ocasión.</p>
                </div>
              </div>
              <div class="col-md-4">
                <div class="p-3 border rounded bg-light h-100">
                  <span class="badge text-bg-primary mb-2">02</span>
                  <h3 class="h5">Agrega</h3>
                  <p class="small text-muted mb-0">Guarda tus arreglos en tu carrito persistente.</p>
                </div>
              </div>
              <div class="col-md-4">
                <div class="p-3 border rounded bg-light h-100">
                  <span class="badge text-bg-primary mb-2">03</span>
                  <h3 class="h5">Confirma</h3>
                  <p class="small text-muted mb-0">Indica dirección, dedicatoria y sigue tu pedido.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `
})
export class StorefrontPageComponent implements OnInit {
  readonly catalog = inject(CatalogService);
  readonly cart = inject(CartService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly searchTerm = signal('');
  readonly actionError = signal('');

  readonly visibleProducts = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const list = this.catalog.filteredProducts();
    if (!query) return list;
    return list.filter(
      item =>
        item.nombre.toLowerCase().includes(query) ||
        (item.descripcion ?? '').toLowerCase().includes(query) ||
        item.detalle.toLowerCase().includes(query)
    );
  });

  ngOnInit(): void {
    void this.catalog.loadCatalog();
  }

  selectOccasion(occasionId: string): void {
    this.catalog.setOccasionFilter(occasionId);
  }

  async onAddToCart(productId: string): Promise<void> {
    this.actionError.set('');
    if (!this.auth.canShop()) {
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: '/', pendingProduct: productId }
      });
      return;
    }
    try {
      await this.cart.addItem(productId, 1, true);
    } catch (error) {
      this.actionError.set(error instanceof Error ? error.message : 'No se pudo agregar al carrito.');
    }
  }
}
