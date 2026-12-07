import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { User } from '../../models/domain.model';

@Component({
  selector: 'app-navbar-view',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="sticky-top bg-white border-bottom shadow-sm">
      <nav class="navbar navbar-expand-lg py-2" aria-label="Navegación principal">
        <div class="container">
          <a class="navbar-brand d-flex align-items-center gap-2 text-decoration-none" routerLink="/">
            <span class="brand-mark" aria-hidden="true">V</span>
            <span class="font-display fs-4 text-dark">Violetta <strong>Floral</strong></span>
          </a>

          <div class="d-flex align-items-center gap-2 order-lg-3">
            <button
              type="button"
              class="btn btn-outline-secondary btn-sm rounded-pill d-flex align-items-center gap-2 px-3"
              (click)="openCart.emit()"
              aria-label="Abrir carrito de compras"
            >
              <i class="bi bi-bag-heart" aria-hidden="true"></i>
              <span class="d-none d-sm-inline">Carrito</span>
              <span class="badge rounded-pill text-bg-primary">{{ cartCount }}</span>
            </button>

            @if (user) {
              @if (canShop) {
                <a class="btn btn-outline-primary btn-sm" routerLink="/mi-cuenta">Mi cuenta</a>
              }
              @if (isOperator) {
                <a class="btn btn-leaf btn-sm" routerLink="/admin">Administración</a>
              }
              <button type="button" class="btn btn-outline-danger btn-sm" (click)="logout.emit()">
                Salir
              </button>
            } @else {
              <a class="btn btn-violetta btn-sm" routerLink="/login">Iniciar sesión</a>
            }

            <button
              class="navbar-toggler ms-1"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#mainNavbar"
              aria-controls="mainNavbar"
              aria-expanded="false"
              aria-label="Alternar navegación"
            >
              <span class="navbar-toggler-icon"></span>
            </button>
          </div>

          <div class="collapse navbar-collapse order-lg-2" id="mainNavbar">
            <ul class="navbar-nav mx-auto mb-2 mb-lg-0 gap-lg-3 fw-semibold">
              <li class="nav-item">
                <a class="nav-link" routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
                  Tienda
                </a>
              </li>
              <li class="nav-item">
                <a class="nav-link" routerLink="/" fragment="coleccion">Colección</a>
              </li>
              <li class="nav-item">
                <a class="nav-link" routerLink="/" fragment="ocasiones">Ocasiones</a>
              </li>
              @if (canShop) {
                <li class="nav-item">
                  <a class="nav-link" routerLink="/checkout" routerLinkActive="active">Finalizar pedido</a>
                </li>
              }
            </ul>
          </div>
        </div>
      </nav>
    </header>
  `
})
export class NavbarViewComponent {
  @Input() user: User | null = null;
  @Input() cartCount = 0;
  @Input() canShop = false;
  @Input() isOperator = false;

  @Output() openCart = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();
}
