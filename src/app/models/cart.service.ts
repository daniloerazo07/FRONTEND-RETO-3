import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { CartState } from './domain.model';

const EMPTY_CART: CartState = {
  items: [],
  cantidad: 0,
  subtotal: 0,
  envio: 0,
  total: 0,
  actualizado: null
};

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly api = inject(ApiService);

  private readonly cartSignal = signal<CartState>(EMPTY_CART);
  private readonly busySignal = signal<boolean>(false);
  private readonly drawerOpenSignal = signal<boolean>(false);
  private readonly feedbackSignal = signal<{ message: string; error: boolean }>({ message: '', error: false });

  readonly cart = this.cartSignal.asReadonly();
  readonly busy = this.busySignal.asReadonly();
  readonly drawerOpen = this.drawerOpenSignal.asReadonly();
  readonly feedback = this.feedbackSignal.asReadonly();
  readonly itemCount = computed(() => this.cartSignal().cantidad);

  openDrawer(): void {
    this.drawerOpenSignal.set(true);
  }

  closeDrawer(): void {
    this.drawerOpenSignal.set(false);
  }

  clearFeedback(): void {
    this.feedbackSignal.set({ message: '', error: false });
  }

  reset(): void {
    this.cartSignal.set(EMPTY_CART);
    this.clearFeedback();
  }

  async loadCart(): Promise<void> {
    const { data } = await this.api.get<{ data: CartState }>('/carrito');
    this.cartSignal.set(data);
  }

  async addItem(productoId: string, cantidad = 1, openPanel = true): Promise<void> {
    await this.mutate(
      () => this.api.post<{ data: CartState }>('/carrito/items', { productoId, cantidad }),
      'Arreglo agregado al carrito.',
      openPanel
    );
  }

  async updateQuantity(productoId: string, cantidad: number): Promise<void> {
    if (cantidad < 1) {
      await this.removeItem(productoId);
      return;
    }
    await this.mutate(
      () => this.api.put<{ data: CartState }>(`/carrito/items/${encodeURIComponent(productoId)}`, { cantidad }),
      'Carrito actualizado.'
    );
  }

  async removeItem(productoId: string): Promise<void> {
    await this.mutate(
      () => this.api.delete<{ data: CartState }>(`/carrito/items/${encodeURIComponent(productoId)}`),
      'Arreglo eliminado del carrito.'
    );
  }

  async clearCart(): Promise<void> {
    await this.mutate(
      () => this.api.delete<{ data: CartState }>('/carrito'),
      'Carrito vaciado.'
    );
  }

  private async mutate(
    request: () => Promise<{ data: CartState }>,
    successMessage: string,
    openPanel = false
  ): Promise<void> {
    if (this.busySignal()) return;
    this.busySignal.set(true);
    this.feedbackSignal.set({ message: 'Actualizando carrito…', error: false });
    try {
      const response = await request();
      this.cartSignal.set(response.data);
      this.feedbackSignal.set({ message: successMessage, error: false });
      if (openPanel) this.openDrawer();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo actualizar el carrito.';
      this.feedbackSignal.set({ message, error: true });
      throw error;
    } finally {
      this.busySignal.set(false);
    }
  }
}
