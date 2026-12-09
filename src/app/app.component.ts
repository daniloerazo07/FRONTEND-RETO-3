import { Component, effect, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from './models/auth.service';
import { CartService } from './models/cart.service';
import { NotificationService } from './models/notification.service';
import { NavbarViewComponent } from './views/navbar/navbar-view.component';
import { FooterViewComponent } from './views/footer/footer-view.component';
import { CartDrawerViewComponent } from './views/cart-drawer/cart-drawer-view.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarViewComponent, FooterViewComponent, CartDrawerViewComponent],
  host: { '(window:focus)': 'cart.refreshSelectedShipping()' },
  templateUrl: './app.component.html'
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  constructor() {
    effect(() => {
      if (this.auth.canShop()) {
        void this.cart.loadCart().catch(() => undefined);
      } else {
        this.cart.reset();
      }
    });
  }

  async onLogout(): Promise<void> {
    await this.auth.logout();
    this.cart.reset();
    this.cart.closeDrawer();
    void this.router.navigate(['/']);
  }

  onChangeQuantity(event: { id: string; quantity: number }): void {
    void this.cart.updateQuantity(event.id, event.quantity).catch(() => undefined);
  }

  onRemoveItem(productId: string): void {
    void this.cart.removeItem(productId).catch(() => undefined);
  }

  onClearCart(): void {
    void this.cart.clearCart().catch(() => undefined);
  }

  onGoToCheckout(): void {
    this.cart.closeDrawer();
    if (!this.auth.canShop()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/checkout' } });
      return;
    }
    void this.router.navigate(['/checkout']);
  }
}
