import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer-view',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="bg-leaf-dark text-white py-5 mt-5">
      <div class="container">
        <div class="row g-4 align-items-start">
          <div class="col-md-5">
            <a class="d-inline-flex align-items-center gap-2 text-white text-decoration-none mb-2" routerLink="/">
              <span class="brand-mark" aria-hidden="true">V</span>
              <span class="font-display fs-4">Violetta <strong>Floral</strong></span>
            </a>
            <p class="text-white-50 mb-0">
              Arreglos florales con intención para acompañar tus momentos especiales.
            </p>
          </div>
          <div class="col-md-4">
            <p class="fw-bold text-uppercase small text-white-50 mb-2">Navegación</p>
            <ul class="list-unstyled d-grid gap-1 mb-0">
              <li><a class="link-light link-underline-opacity-0" routerLink="/" fragment="coleccion">Colección</a></li>
              <li><a class="link-light link-underline-opacity-0" routerLink="/" fragment="ocasiones">Ocasiones</a></li>
              <li><a class="link-light link-underline-opacity-0" routerLink="/checkout">Finalizar pedido</a></li>
              <li><a class="link-light link-underline-opacity-0" routerLink="/login">Acceso</a></li>
            </ul>
          </div>
          <div class="col-md-3">
            <p class="fw-bold text-uppercase small text-white-50 mb-2">Servicio</p>
            <p class="small text-white-50 mb-1">Flores frescas seleccionadas</p>
            <p class="small text-white-50 mb-1">Pedidos con seguimiento en línea</p>
            <p class="small text-white-50 mb-0">© {{ year }} Violetta Floral · RDA 3 Angular</p>
          </div>
        </div>
      </div>
    </footer>
  `
})
export class FooterViewComponent {
  readonly year = new Date().getFullYear();
}
