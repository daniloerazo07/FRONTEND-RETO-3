import { Component, DestroyRef, NgZone, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminService } from '../../models/admin.service';
import { AuthService } from '../../models/auth.service';
import { CatalogService } from '../../models/catalog.service';
import { CustomerService } from '../../models/customer.service';
import { CartService } from '../../models/cart.service';
import { NotificationService } from '../../models/notification.service';
import {
  AdminSummary,
  BusinessSettings,
  ComponentStock,
  DestinationsMap,
  InventoryMovement,
  Invoice,
  Lot,
  OptionsConfig,
  Order,
  OrderDelivery,
  OrderFilters,
  PaymentRecord,
  Product,
  ProductionOrder,
  Purchase,
  RestockOffer,
  Role,
  ShippingRateUpdate,
  ShippingRates,
  StockAlerts,
  StockReservation,
  User,
  Vendor
} from '../../models/domain.model';
import { formatDateTime, formatMoney, orderStateLabel } from '../../models/format.util';
import { AdminInventoryViewComponent } from '../../views/admin/admin-inventory-view.component';
import { AdminOperationsViewComponent } from '../../views/admin/admin-operations-view.component';
import { AdminPaymentsViewComponent } from '../../views/admin/admin-payments-view.component';
import { AdminProductsViewComponent } from '../../views/admin/admin-products-view.component';
import { AdminRestockDialogComponent } from '../../views/admin/admin-restock-dialog.component';
import { AdminFormSave, CloseOnSaveDirective } from '../../views/admin/close-on-save.directive';
import { AdminTableComponent } from '../../views/admin/admin-table.component';
import { AdminUsersTablesViewComponent } from '../../views/admin/admin-users-tables-view.component';
import { OrderCardViewComponent } from '../../views/order-card/order-card-view.component';

const OVERVIEW = { key: 'resumen', label: 'Resumen' } as const;
const MODULE_GROUPS = [
  { label: 'Operación', items: [
    { key: 'pedidos', label: 'Pedidos' },
    { key: 'entregas', label: 'Entregas' },
    { key: 'facturas', label: 'Factura' },
    { key: 'pagos', label: 'Pagos' }
  ] },
  { label: 'Catálogo e inventario', items: [
    { key: 'productos', label: 'Arreglos' },
    { key: 'inventario', label: 'Inventario' },
    { key: 'proveedores', label: 'Proveedores' },
    { key: 'compras', label: 'Compras' }
  ] },
  { label: 'Configuración', adminOnly: true, items: [
    { key: 'configuracion', label: 'Configuración comercial' },
    { key: 'usuarios', label: 'Usuarios y roles' },
    { key: 'ciudades', label: 'Zonas de entrega' }
  ] }
] as const;
type AdminModule = typeof OVERVIEW.key | typeof MODULE_GROUPS[number]['items'][number]['key'];
const emptyOrderFilters: OrderFilters = { pedidoId: '', cliente: '', estado: '', desde: '', hasta: '' };

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    OrderCardViewComponent,
    AdminProductsViewComponent,
    AdminRestockDialogComponent,
    CloseOnSaveDirective,
    AdminTableComponent,
    AdminInventoryViewComponent,
    AdminOperationsViewComponent,
    AdminPaymentsViewComponent,
    AdminUsersTablesViewComponent
  ],
  templateUrl: './admin-page.component.html',
  styleUrl: './admin-page.component.scss'
})
export class AdminPageComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly admin = inject(AdminService);
  readonly customer = inject(CustomerService);
  private readonly cart = inject(CartService);
  private readonly catalog = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly zone = inject(NgZone);
  private readonly notifications = inject(NotificationService);
  private loadVersion = 0;
  private restockVersion = 0;
  private orderFilters: OrderFilters = { ...emptyOrderFilters };

  readonly overview = OVERVIEW;
  readonly navigation = computed(() =>
    MODULE_GROUPS.filter(group => !('adminOnly' in group) || this.auth.isAdmin()));
  readonly activeTab = signal<AdminModule>(OVERVIEW.key);
  readonly activeModuleLabel = computed(() => {
    const active = this.activeTab();
    for (const group of this.navigation()) {
      const item = group.items.find(module => module.key === active);
      if (item) return item.label;
    }
    return OVERVIEW.label;
  });
  readonly page = signal(1);
  readonly orderPages = signal(1);
  readonly orderTotal = signal(0);
  readonly moduleReady = signal(false);
  readonly moduleError = signal('');
  readonly optionsError = signal('');
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly feedback = signal('');
  readonly feedbackError = signal(false);

  readonly config = signal<OptionsConfig | null>(null);
  readonly summary = signal<AdminSummary | null>(null);
  readonly products = signal<Product[]>([]);
  readonly components = signal<ComponentStock[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly lots = signal<Lot[]>([]);
  readonly movements = signal<InventoryMovement[]>([]);
  readonly reservations = signal<StockReservation[]>([]);
  readonly alerts = signal<StockAlerts | null>(null);
  readonly vendors = signal<Vendor[]>([]);
  readonly purchases = signal<Purchase[]>([]);
  readonly deliveries = signal<OrderDelivery[]>([]);
  readonly invoices = signal<Invoice[]>([]);
  readonly payments = signal<PaymentRecord[]>([]);
  readonly users = signal<User[]>([]);
  readonly rolesCatalog = signal<Role[]>([]);
  readonly destinations = signal<DestinationsMap>({});
  readonly shippingRates = signal<ShippingRates | null>(null);
  readonly savedShippingRate = signal<ShippingRateUpdate | null>(null);
  readonly createdPurchaseId = signal('');
  readonly createdProductId = signal('');
  readonly createdOccasionName = signal('');
  readonly savedVendor = signal<{ id: string } | null>(null);
  readonly formSaved = signal<AdminFormSave | null>(null);
  readonly restockOffer = signal<RestockOffer | null>(null);
  readonly restockError = signal('');
  businessSettingsDraft: BusinessSettings = { ivaPorcentaje: 0 };

  readonly orderInvoices = signal<Record<string, Invoice | undefined>>({});
  readonly orderProduction = signal<Record<string, ProductionOrder | undefined>>({});
  openOrderId = '';
  orderFilterDraft = { ...emptyOrderFilters };
  readonly orderStates = ['PENDIENTE_PAGO', 'CONFIRMADO', 'EN_PREPARACION', 'LISTO_ENVIO', 'ENVIADO', 'ENTREGADO', 'CANCELADO'];
  money = formatMoney;
  date = formatDateTime;
  orderLabel = orderStateLabel;

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      this.loadVersion += 1;
      this.restockVersion += 1;
    });
    void this.loadOptions();
    void this.loadRestockOffers();
    this.zone.runOutsideAngular(() => {
      interval(30000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => void this.loadRestockOffers());
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const key = this.resolveModule(params.get('modulo'));
      if (key === this.activeTab() && (this.moduleReady() || this.loading())) return;
      this.activeTab.set(key);
      this.openOrderId = '';
      this.page.set(1);
      this.moduleReady.set(false);
      this.feedback.set('');
      this.feedbackError.set(false);
      void this.loadCurrentModule();
    });
  }

  goToModule(value: string): void {
    const key = this.resolveModule(value);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: key === OVERVIEW.key ? {} : { modulo: key }
    });
  }

  changeOrderPage(page: number): void {
    if (page >= 1 && page <= this.orderPages() && !this.loading() && !this.busy()) {
      this.openOrderId = '';
      void this.loadCurrentModule(page);
    }
  }

  orderDateRangeValid(): boolean {
    const { desde, hasta } = this.orderFilterDraft;
    return !desde || !hasta || desde <= hasta;
  }

  applyOrderFilters(): void {
    if (!this.orderDateRangeValid() || this.loading() || this.busy()) return;
    this.orderFilters = { ...this.orderFilterDraft };
    this.openOrderId = '';
    this.page.set(1);
    void this.loadCurrentModule(1);
  }

  clearOrderFilters(): void {
    this.orderFilterDraft = { ...emptyOrderFilters };
    this.applyOrderFilters();
  }

  orderStatusClass(state: string): string {
    switch (state) {
      case 'ENTREGADO': return 'text-bg-success';
      case 'CANCELADO': return 'text-bg-danger';
      case 'PENDIENTE_PAGO': return 'text-bg-warning';
      default: return 'text-bg-primary';
    }
  }

  private resolveModule(value: string | null): AdminModule {
    for (const group of this.navigation()) {
      const item = group.items.find(module => module.key === value);
      if (item) return item.key;
    }
    return OVERVIEW.key;
  }

  onCreateProduct = (body: Record<string, unknown>) => this.runMutation(async () => {
    const product = await this.admin.createProduct(body);
    this.createdProductId.set(product.id);
  });
  onCreateOccasion = (body: { nombre: string; detalle: string }) => this.runMutation(
    async () => {
      await this.admin.createOccasion(body);
      this.createdOccasionName.set(body.nombre);
    },
    async () => { this.config.set(await this.catalog.refreshOptions()); }
  );
  onUpdateProduct = (e: { id: string; body: Record<string, unknown> }) =>
    this.saveForm({ form: 'product', id: e.id }, () => this.admin.updateProduct(e.id, e.body));
  onUpdateRecipe = (e: { id: string; receta: { componenteId: string; cantidad: number }[] }) =>
    this.saveForm({ form: 'product', id: e.id }, () => this.admin.updateRecipe(e.id, e.receta));
  onRespondToRestock = (id: string, aceptar: boolean) => {
    this.restockError.set('');
    return this.runMutation(async () => {
      await this.admin.respondToRestock(id, aceptar);
      this.restockVersion += 1;
      this.restockOffer.set(null);
    }, undefined, message => this.restockError.set(message));
  };
  onAdvanceOrder = (e: { orderId: string; estado: string }) =>
    this.saveOrder(e.orderId, () => this.admin.advanceOrderState(e.orderId, { estado: e.estado }));
  onCancelOrder = (orderId: string) => this.saveOrder(orderId, () => this.customer.cancelOrder(orderId));
  onEmitInvoice = (e: { orderId: string; identificacion: string; nombreRazonSocial: string; direccion: string }) =>
    this.saveOrder(e.orderId, () => this.admin.emitInvoice(e.orderId, { identificacion: e.identificacion, nombreRazonSocial: e.nombreRazonSocial, direccion: e.direccion }));
  onProcessExpirations = () => this.runMutation(() => this.admin.processExpirations());
  onAdjustInventory = (body: { loteId: string; tipo: string; cantidad: number; motivo: string }) =>
    this.saveForm({ form: 'adjustment' }, () => this.admin.adjustInventory(body));
  onNoteLot = (e: { id: string; observacion: string }) => this.runMutation(() => this.admin.noteLot(e.id, e.observacion));
  onNoteMovement = (e: { id: number; observacion: string }) => this.runMutation(() => this.admin.noteMovement(e.id, e.observacion));
  onCreateComponent = (body: Record<string, unknown>) => this.saveForm({ form: 'component' }, () => this.admin.createComponent(body));
  onUpdateShelfLife = (e: { id: string; diasVidaUtil: number }) =>
    this.saveForm({ form: 'expiry' }, () => this.admin.updateShelfLife(e.id, e.diasVidaUtil));
  onCreateVendor = (body: Record<string, unknown>) => this.saveForm({ form: 'vendor' }, () => this.admin.createVendor(body));
  onSaveVendorComponents = (e: { id: string; componentes: string[] }) => this.runMutation(async () => {
    await this.admin.updateVendorComponents(e.id, e.componentes);
    this.savedVendor.set({ id: e.id });
  });
  onDeactivateVendor = (id: string) => this.runMutation(() => this.admin.deactivateVendor(id));
  onCreatePurchase = (body: Record<string, unknown>) => this.runMutation(async () => {
    const purchase = await this.admin.createPurchase(body);
    this.createdPurchaseId.set(purchase.id);
  });
  onRevisePurchase = (e: { id: string; body: Record<string, unknown> }) => this.runMutation(() => this.admin.revisePurchase(e.id, e.body));
  onAnnulInvoice = (id: string) => this.runMutation(() => this.admin.annulInvoice(id));
  onCreateUser = (body: Record<string, unknown>) => this.saveForm({ form: 'user' }, () => this.admin.createUser(body));
  onUpdateUserRoles = (e: { id: string; roles: ('CLI' | 'EMP' | 'ADM')[] }) =>
    this.saveForm({ form: 'roles', id: e.id }, () => this.admin.updateUserRoles(e.id, e.roles));
  onUpdateUserState = (e: { id: string; estado: string }) => this.runMutation(() => this.admin.updateUserState(e.id, e.estado));
  onCreateCity = (e: { provincia: string; ciudad: string }) =>
    this.saveForm({ form: 'city' }, () => this.admin.createCity(e.provincia, e.ciudad));
  onCreateProvince = (provincia: string) => this.saveForm({ form: 'province' }, () => this.admin.createProvince(provincia));
  onSaveShippingRate = (update: ShippingRateUpdate) => this.runMutation(async () => {
    const saved = await this.admin.updateShippingRate(update);
    this.cart.applyShippingRate(saved);
    this.shippingRates.update(current => current && ({
      ...current, tarifas: { ...current.tarifas, [saved.provincia]: saved.tarifa }
    }));
    this.savedShippingRate.set(saved);
  });
  onSaveBusinessSettings = () => this.saveForm({ form: 'settings' }, () => this.admin.updateBusinessSettings(this.businessSettingsDraft));

  private saveForm(saved: AdminFormSave, action: () => Promise<unknown>): Promise<void> {
    return this.runMutation(async () => {
      await action();
      this.formSaved.set(saved);
    });
  }

  private saveOrder(id: string, action: () => Promise<unknown>): Promise<void> {
    return this.runMutation(async () => {
      await action();
      if (this.openOrderId === id) this.openOrderId = '';
    });
  }

  businessSettingsValid(): boolean {
    const validDecimal = (value: number, max: number) => Number.isFinite(value)
      && value >= 0 && value <= max
      && Math.abs(value * 100 - Math.round(value * 100)) < 1e-8;
    return validDecimal(this.businessSettingsDraft.ivaPorcentaje, 100);
  }

  async runMutation(action: () => Promise<unknown>, refreshOptions?: () => Promise<void>, onError?: (message: string) => void): Promise<void> {
    if (this.busy()) return;
    const workflow = this.activeTab();
    this.busy.set(true);
    this.feedback.set('');
    this.feedbackError.set(false);
    try {
      await action();
      this.notifications.saved();
      if (this.activeTab() === workflow) {
        if (refreshOptions) await refreshOptions();
        await this.loadCurrentModule();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo completar la operación.';
      if (onError) onError(message);
      if (this.activeTab() === workflow) {
        this.feedbackError.set(true);
        this.feedback.set(message);
      }
    } finally {
      this.busy.set(false);
      void this.loadRestockOffers();
    }
  }

  private async loadRestockOffers(): Promise<void> {
    if (!this.auth.isAdmin() || this.restockOffer() || this.busy()) return;
    const version = ++this.restockVersion;
    try {
      const offers = await this.admin.getRestockOffers();
      if (version === this.restockVersion && !this.busy() && !this.restockOffer()) {
        this.restockError.set('');
        this.restockOffer.set(offers[0] ?? null);
      }
    } catch {
      // El aviso se vuelve a consultar sin interrumpir el módulo abierto.
    }
  }

  async onLoadInvoice(orderId: string): Promise<void> {
    try {
      const inv = await this.customer.getOrderInvoice(orderId);
      this.orderInvoices.update(curr => ({ ...curr, [orderId]: inv }));
    } catch (error) {
      this.feedbackError.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Error al consultar comprobante.');
    }
  }

  async onLoadProduction(orderId: string): Promise<void> {
    try {
      const prod = await this.admin.getProductionOrder(orderId);
      this.orderProduction.update(curr => ({ ...curr, [orderId]: prod }));
    } catch (error) {
      this.feedbackError.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Error al consultar orden de producción.');
    }
  }

  async loadOptions(): Promise<void> {
    this.optionsError.set('');
    try {
      this.config.set(await this.catalog.loadOptions());
    } catch {
      this.optionsError.set('No se pudieron cargar las opciones de los formularios.');
    }
  }

  async loadCurrentModule(page = this.page()): Promise<void> {
    const version = ++this.loadVersion;
    const isCurrent = () => version === this.loadVersion;
    const commit = (update: () => void) => { if (isCurrent()) update(); };
    this.loading.set(true);
    this.moduleError.set('');
    const workflow = this.activeTab();
    try {
      switch (workflow) {
        case 'resumen': {
          const summary = await this.admin.getSummary();
          commit(() => this.summary.set(summary));
          break;
        }
        case 'productos': {
          const [prods, comps] = await Promise.all([
            this.admin.getAdminProducts(),
            this.admin.getComponents()
          ]);
          commit(() => {
            this.products.set(prods);
            this.components.set(comps);
          });
          break;
        }
        case 'pedidos': {
          const result = await this.admin.listOrders(page, undefined, this.orderFilters);
          commit(() => {
            this.orders.set(result.data);
            this.page.set(result.page);
            this.orderPages.set(result.totalPages || 1);
            this.orderTotal.set(result.total);
          });
          break;
        }
        case 'inventario': {
          await this.admin.processExpirations();
          if (!isCurrent()) return;
          const [comps, lots, moves, resv, alerts, purchases] = await Promise.all([
            this.admin.getComponents(),
            this.admin.getLots(),
            this.admin.getMovements(),
            this.admin.getReservations(),
            this.admin.getStockAlerts(),
            this.admin.listPurchases()
          ]);
          commit(() => {
            this.components.set(comps);
            this.lots.set(lots);
            this.movements.set(moves);
            this.reservations.set(resv);
            this.alerts.set(alerts);
            this.purchases.set(purchases);
          });
          break;
        }
        case 'proveedores': {
          const [vendors, comps] = await Promise.all([
            this.admin.getVendors(),
            this.admin.getComponents()
          ]);
          commit(() => {
            this.vendors.set(vendors);
            this.components.set(comps);
          });
          break;
        }
        case 'compras': {
          const [purchases, vendors, comps] = await Promise.all([
            this.admin.listPurchases(),
            this.admin.getVendors(),
            this.admin.getComponents()
          ]);
          commit(() => {
            this.purchases.set(purchases);
            this.vendors.set(vendors);
            this.components.set(comps);
          });
          break;
        }
        case 'entregas': {
          const deliveries = await this.admin.listDeliveries();
          commit(() => this.deliveries.set(deliveries));
          break;
        }
        case 'facturas': {
          const invoices = await this.admin.listInvoices();
          commit(() => this.invoices.set(invoices));
          break;
        }
        case 'pagos': {
          const payments = await this.admin.listPayments();
          commit(() => this.payments.set(payments));
          break;
        }
        case 'configuracion': {
          const settings = await this.admin.getBusinessSettings();
          commit(() => { this.businessSettingsDraft = settings; });
          break;
        }
        case 'usuarios': {
          const [users, roles] = await Promise.all([
            this.admin.listUsers(),
            this.admin.listRoles()
          ]);
          commit(() => {
            this.users.set(users);
            this.rolesCatalog.set(roles);
          });
          break;
        }
        case 'ciudades': {
          const [destinations, rates] = await Promise.all([
            this.customer.getDestinations(), this.customer.getShippingRates()
          ]);
          commit(() => {
            this.destinations.set(destinations);
            this.shippingRates.set(rates);
          });
          break;
        }
      }
      commit(() => this.moduleReady.set(true));
    } catch (error) {
      commit(() => this.moduleError.set(error instanceof Error ? error.message : 'Error al cargar el módulo.'));
    } finally {
      commit(() => this.loading.set(false));
    }
  }
}
