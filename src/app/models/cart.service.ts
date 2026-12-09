import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { CustomerService } from './customer.service';
import { CartState, ShippingLocation, ShippingRates } from './domain.model';
import { NotificationService } from './notification.service';

const EMPTY_CART: CartState = {
  items: [],
  cantidad: 0,
  subtotal: 0,
  ivaPorcentaje: 0,
  iva: 0,
  envio: null,
  total: 0,
  actualizado: null
};

const normalizeLocation = (value: string) =>
  value.trim().replace(/\s+/g, ' ').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly api = inject(ApiService);
  private readonly customer = inject(CustomerService);
  private readonly notification = inject(NotificationService);

  private readonly cartSignal = signal<CartState>(EMPTY_CART);
  private readonly busySignal = signal<boolean>(false);
  private readonly drawerOpenSignal = signal<boolean>(false);
  private readonly feedbackSignal = signal<{ message: string; error: boolean }>({ message: '', error: false });
  private readonly location = signal<ShippingLocation | null>(null);
  private readonly rates = signal<ShippingRates | null>(null);
  private readonly shippingLoadingSignal = signal(false);
  private readonly shippingFailedSignal = signal(false);
  private rateRequest?: Promise<void>;

  readonly cart = computed(() => this.quoteShipping(this.shippingRate(this.location())));
  readonly shippingLoading = this.shippingLoadingSignal.asReadonly();
  readonly shippingFailed = this.shippingFailedSignal.asReadonly();
  readonly deliverySelected = computed(() => this.location() !== null);
  readonly busy = this.busySignal.asReadonly();
  readonly drawerOpen = this.drawerOpenSignal.asReadonly();
  readonly feedback = this.feedbackSignal.asReadonly();
  readonly itemCount = computed(() => this.cartSignal().cantidad);

  openDrawer(): void {
    this.drawerOpenSignal.set(true);
    this.refreshSelectedShipping();
  }

  closeDrawer(): void {
    this.drawerOpenSignal.set(false);
  }

  clearFeedback(): void {
    this.feedbackSignal.set({ message: '', error: false });
  }

  reset(): void {
    this.cartSignal.set(EMPTY_CART);
    this.setShippingLocation(null);
    this.clearFeedback();
  }

  setShippingLocation(location: ShippingLocation | null): void {
    this.location.set(location);
  }

  refreshSelectedShipping(): void {
    if (this.location()) void this.refreshShippingRates().catch(() => undefined);
  }

  refreshShippingRates(): Promise<void> {
    if (this.rateRequest) return this.rateRequest;
    this.shippingLoadingSignal.set(true);
    this.shippingFailedSignal.set(false);
    this.rateRequest = this.customer.getShippingRates()
      .then(rates => this.rates.set(rates))
      .catch((error: unknown) => {
        this.rates.set(null);
        this.shippingFailedSignal.set(true);
        throw error;
      })
      .finally(() => {
        this.shippingLoadingSignal.set(false);
        this.rateRequest = undefined;
      });
    return this.rateRequest;
  }

  shippingRate(place: ShippingLocation | null): number | null {
    const pricing = this.rates();
    if (!place?.provincia || !place.ciudad || !pricing) return null;
    const name = normalizeLocation(place.provincia);
    const province = Object.keys(pricing.tarifas).find(value => normalizeLocation(value) === name);
    if (province === pricing.gratis.provincia && normalizeLocation(place.ciudad) === normalizeLocation(pricing.gratis.ciudad)) return 0;
    return province ? pricing.tarifas[province] : null;
  }

  applyShippingRate(update: { provincia: string; tarifa: number }): void {
    this.rates.update(current => current && ({
      ...current,
      tarifas: { ...current.tarifas, [update.provincia]: update.tarifa }
    }));
  }

  quoteShipping(envio: number | null): CartState {
    const cart = this.cartSignal();
    if (envio === null || !cart.cantidad) return cart;
    const baseCents = Math.round(cart.subtotal * 100) + Math.round(envio * 100);
    const taxCents = Math.round((baseCents * Math.round(cart.ivaPorcentaje * 100)) / 10000);
    return { ...cart, envio, iva: taxCents / 100, total: (baseCents + taxCents) / 100 };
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
      this.clearFeedback();
      this.notification.saved(successMessage);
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
