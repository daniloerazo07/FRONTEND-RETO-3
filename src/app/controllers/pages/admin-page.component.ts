import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../models/admin.service';
import { AuthService } from '../../models/auth.service';
import { CatalogService } from '../../models/catalog.service';
import { CustomerService } from '../../models/customer.service';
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
  Product,
  ProductionOrder,
  Purchase,
  Role,
  StockAlerts,
  StockReservation,
  User,
  Vendor
} from '../../models/domain.model';
import { formatMoney } from '../../models/format.util';
import { AdminInventoryViewComponent } from '../../views/admin/admin-inventory-view.component';
import { AdminOperationsViewComponent } from '../../views/admin/admin-operations-view.component';
import { AdminProductsViewComponent } from '../../views/admin/admin-products-view.component';
import { AdminUsersTablesViewComponent } from '../../views/admin/admin-users-tables-view.component';
import { OrderCardViewComponent } from '../../views/order-card/order-card-view.component';

interface TabItem {
  key: string;
  label: string;
}

const STAFF_TABS: TabItem[] = [
  { key: 'resumen', label: 'Resumen' },
  { key: 'productos', label: 'Arreglos' },
  { key: 'pedidos', label: 'Pedidos' },
  { key: 'inventario', label: 'Inventario' },
  { key: 'proveedores', label: 'Proveedores' },
  { key: 'compras', label: 'Compras' },
  { key: 'entregas', label: 'Entregas' },
  { key: 'facturas', label: 'Comprobantes' }
];

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [
    FormsModule,
    OrderCardViewComponent,
    AdminProductsViewComponent,
    AdminInventoryViewComponent,
    AdminOperationsViewComponent,
    AdminUsersTablesViewComponent
  ],
  template: `
    <div class="container py-5">
      <div class="d-flex flex-wrap justify-content-between align-items-center mb-4">
        <div>
          <p class="eyebrow mb-1">Panel operativo y administrativo</p>
          <h1 class="h2 mb-0">Administración</h1>
          @if (auth.user(); as user) {
            <p class="small text-muted mb-0">
              {{ user.nombre }} {{ user.apellido }} · {{ auth.isAdmin() ? 'Administrador' : 'Empleado' }}
            </p>
          }
        </div>
      </div>

      <div class="d-flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Módulos administrativos">
        @for (tab of tabs(); track tab.key) {
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-violetta]="activeTab() === tab.key"
            [class.btn-outline-secondary]="activeTab() !== tab.key"
            (click)="selectTab(tab.key, 1)"
          >
            {{ tab.label }}
          </button>
        }
      </div>

      @if (feedback()) {
        <div class="alert py-2 small" [class.alert-danger]="feedbackError()" [class.alert-success]="!feedbackError()" role="status">
          {{ feedback() }}
        </div>
      }

      @if (loading()) {
        <div class="text-center py-5">
          <div class="spinner-border text-primary" aria-hidden="true"></div>
          <p class="small text-muted mt-2">Cargando módulo…</p>
        </div>
      } @else {
        @switch (activeWorkflow()) {
          @case ('resumen') {
            @if (summary(); as s) {
              <div class="row g-3">
                <div class="col-md-4 col-lg-2"><div class="card p-3 shadow-sm"><small class="text-muted">Arreglos</small><strong class="fs-4">{{ s.productos }}</strong></div></div>
                <div class="col-md-4 col-lg-2"><div class="card p-3 shadow-sm"><small class="text-muted">Componentes</small><strong class="fs-4">{{ s.componentes }}</strong></div></div>
                <div class="col-md-4 col-lg-2"><div class="card p-3 shadow-sm"><small class="text-muted">Pedidos</small><strong class="fs-4">{{ s.pedidos }}</strong></div></div>
                <div class="col-md-6 col-lg-3"><div class="card p-3 shadow-sm"><small class="text-muted">Comprobantes emitidos</small><strong class="fs-4">{{ s.facturas }}</strong></div></div>
                <div class="col-md-6 col-lg-3"><div class="card p-3 shadow-sm"><small class="text-muted">Ventas facturadas</small><strong class="fs-4 text-violetta">{{ money(s.ventasFacturadas) }}</strong></div></div>
              </div>
            }
          }

          @case ('productos') {
            <app-admin-products-view
              [products]="products()"
              [components]="components()"
              [config]="config()"
              [isAdmin]="auth.isAdmin()"
              [busy]="busy()"
              (createProduct)="onCreateProduct($event)"
              (createOccasion)="onCreateOccasion($event)"
              (updateProduct)="onUpdateProduct($event)"
              (updateRecipe)="onUpdateRecipe($event)"
              (deactivateProduct)="onDeactivateProduct($event)"
            />
          }

          @case ('pedidos') {
            @for (order of orders(); track order.id) {
              <app-order-card-view
                [order]="order"
                [operator]="true"
                [busy]="busy()"
                [invoice]="orderInvoices()[order.id] ?? null"
                [production]="orderProduction()[order.id] ?? null"
                (advanceState)="onAdvanceOrder($event)"
                (cancelOrder)="onCancelOrder($event.orderId)"
                (loadInvoice)="onLoadInvoice($event)"
                (loadProduction)="onLoadProduction($event)"
                (emitInvoice)="onEmitInvoice($event)"
              />
            }
          }

          @case ('inventario') {
            <app-admin-inventory-view
              [components]="components()"
              [lots]="lots()"
              [purchases]="purchases()"
              [movements]="movements()"
              [reservations]="reservations()"
              [alerts]="alerts()"
              [config]="config()"
              [isAdmin]="auth.isAdmin()"
              [busy]="busy()"
              (processExpirations)="onProcessExpirations()"
              (submitAdjustment)="onAdjustInventory($event)"
              (noteLot)="onNoteLot($event)"
              (noteMovement)="onNoteMovement($event)"
              (createComponent)="onCreateComponent($event)"
            />
          }

          @case ('proveedores') {
            <app-admin-operations-view
              section="proveedores"
              [vendors]="vendors()"
              [components]="components()"
              [isAdmin]="auth.isAdmin()"
              [busy]="busy()"
              (createVendor)="onCreateVendor($event)"
              (saveVendorComponents)="onSaveVendorComponents($event)"
              (deactivateVendor)="onDeactivateVendor($event)"
            />
          }

          @case ('compras') {
            <app-admin-operations-view
              section="compras"
              [vendors]="vendors()"
              [components]="components()"
              [purchases]="purchases()"
              [busy]="busy()"
              (createPurchase)="onCreatePurchase($event)"
              (revisePurchase)="onRevisePurchase($event)"
            />
          }

          @case ('entregas') {
            <app-admin-operations-view section="entregas" [deliveries]="deliveries()" />
          }

          @case ('facturas') {
            <app-admin-operations-view
              section="facturas"
              [invoices]="invoices()"
              [busy]="busy()"
              (annulInvoice)="onAnnulInvoice($event)"
            />
          }

          @case ('configuracion') {
            <div class="card shadow-sm">
              <div class="card-header bg-white"><strong>Configuración comercial</strong></div>
              <div class="card-body">
                <p class="small text-muted">Estos valores se guardan en la base de datos. El IVA se usa en los comprobantes nuevos; el envío se aplica a los carritos y pedidos nuevos.</p>
                <div class="row g-3">
                  <div class="col-md-6">
                    <label class="form-label" for="business-vat">IVA (%)</label>
                    <input id="business-vat" type="number" min="0" max="100" step="0.01"
                      class="form-control" [(ngModel)]="businessSettingsDraft.ivaPorcentaje">
                    <div class="form-text">Porcentaje entre 0 y 100, con hasta dos decimales.</div>
                  </div>
                  <div class="col-md-6">
                    <label class="form-label" for="business-delivery">Tarifa de envío (USD)</label>
                    <input id="business-delivery" type="number" min="0" max="99999" step="0.01"
                      class="form-control" [(ngModel)]="businessSettingsDraft.deliveryFee">
                    <div class="form-text">Importe aplicado al confirmar nuevos pedidos con envío.</div>
                  </div>
                </div>
                <button type="button" class="btn btn-violetta mt-3"
                  [disabled]="busy() || !businessSettingsValid()"
                  (click)="onSaveBusinessSettings()">
                  Guardar configuración
                </button>
              </div>
            </div>
          }

          @case ('usuarios') {
            <app-admin-users-tables-view
              section="usuarios"
              [users]="users()"
              [rolesCatalog]="rolesCatalog()"
              [config]="config()"
              [busy]="busy()"
              (createUser)="onCreateUser($event)"
              (updateUserRoles)="onUpdateUserRoles($event)"
              (updateUserState)="onUpdateUserState($event)"
            />
          }

          @case ('ciudades') {
            <app-admin-users-tables-view
              section="ciudades"
              [destinations]="destinations()"
              [busy]="busy()"
              (createCity)="onCreateCity($event)"
              (createProvince)="onCreateProvince($event)"
            />
          }
        }

      }
    </div>
  `
})
export class AdminPageComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly admin = inject(AdminService);
  readonly customer = inject(CustomerService);
  private readonly catalog = inject(CatalogService);

  readonly tabs = signal<TabItem[]>(STAFF_TABS);
  readonly activeTab = signal('resumen');
  readonly page = signal(1);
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
  readonly users = signal<User[]>([]);
  readonly rolesCatalog = signal<Role[]>([]);
  readonly destinations = signal<DestinationsMap>({});
  businessSettingsDraft: BusinessSettings = { ivaPorcentaje: 0, deliveryFee: 3.5 };

  readonly orderInvoices = signal<Record<string, Invoice | undefined>>({});
  readonly orderProduction = signal<Record<string, ProductionOrder | undefined>>({});
  money = formatMoney;

  ngOnInit(): void {
    void this.initAdmin();
  }

  activeWorkflow(): string {
    return this.activeTab();
  }

  async selectTab(key: string, pageNum = 1): Promise<void> {
    this.activeTab.set(key);
    this.page.set(pageNum);
    this.feedback.set('');
    this.feedbackError.set(false);
    await this.loadCurrentModule();
  }

  onCreateProduct = (body: Record<string, unknown>) => this.runMutation(() => this.admin.createProduct(body));
  onCreateOccasion = (body: { nombre: string; detalle: string }) => this.runMutation(async () => {
    await this.admin.createOccasion(body);
    this.config.set(await this.catalog.refreshOptions());
  });
  onUpdateProduct = (e: { id: string; body: Record<string, unknown> }) => this.runMutation(() => this.admin.updateProduct(e.id, e.body));
  onUpdateRecipe = (e: { id: string; receta: { componenteId: string; cantidad: number }[] }) => this.runMutation(() => this.admin.updateRecipe(e.id, e.receta));
  onDeactivateProduct = (id: string) => this.runMutation(() => this.admin.deactivateProduct(id));
  onAdvanceOrder = (e: { orderId: string; estado: string }) => this.runMutation(() => this.admin.advanceOrderState(e.orderId, { estado: e.estado }));
  onCancelOrder = (orderId: string) => this.runMutation(() => this.customer.cancelOrder(orderId));
  onEmitInvoice = (e: { orderId: string; identificacion: string; nombreRazonSocial: string; direccion: string }) =>
    this.runMutation(() => this.admin.emitInvoice(e.orderId, { identificacion: e.identificacion, nombreRazonSocial: e.nombreRazonSocial, direccion: e.direccion }));
  onProcessExpirations = () => this.runMutation(() => this.admin.processExpirations());
  onAdjustInventory = (body: { loteId: string; tipo: string; cantidad: number; motivo: string }) => this.runMutation(() => this.admin.adjustInventory(body));
  onNoteLot = (e: { id: string; observacion: string }) => this.runMutation(() => this.admin.noteLot(e.id, e.observacion));
  onNoteMovement = (e: { id: number; observacion: string }) => this.runMutation(() => this.admin.noteMovement(e.id, e.observacion));
  onCreateComponent = (body: Record<string, unknown>) => this.runMutation(() => this.admin.createComponent(body));
  onCreateVendor = (body: Record<string, unknown>) => this.runMutation(() => this.admin.createVendor(body));
  onSaveVendorComponents = (e: { id: string; componentes: string[] }) => this.runMutation(() => this.admin.updateVendorComponents(e.id, e.componentes));
  onDeactivateVendor = (id: string) => this.runMutation(() => this.admin.deactivateVendor(id));
  onCreatePurchase = (body: Record<string, unknown>) => this.runMutation(() => this.admin.createPurchase(body));
  onRevisePurchase = (e: { id: string; body: Record<string, unknown> }) => this.runMutation(() => this.admin.revisePurchase(e.id, e.body));
  onAnnulInvoice = (id: string) => this.runMutation(() => this.admin.annulInvoice(id));
  onCreateUser = (body: Record<string, unknown>) => this.runMutation(() => this.admin.createUser(body));
  onUpdateUserRoles = (e: { id: string; roles: ('CLI' | 'EMP' | 'ADM')[] }) => this.runMutation(() => this.admin.updateUserRoles(e.id, e.roles));
  onUpdateUserState = (e: { id: string; estado: string }) => this.runMutation(() => this.admin.updateUserState(e.id, e.estado));
  onCreateCity = (e: { provincia: string; ciudad: string }) => this.runMutation(() => this.admin.createCity(e.provincia, e.ciudad));
  onCreateProvince = (provincia: string) => this.runMutation(() => this.admin.createProvince(provincia));
  onSaveBusinessSettings = () => this.runMutation(() => this.admin.updateBusinessSettings(this.businessSettingsDraft));

  businessSettingsValid(): boolean {
    const validDecimal = (value: number, max: number) => Number.isFinite(value)
      && value >= 0 && value <= max
      && Math.abs(value * 100 - Math.round(value * 100)) < 1e-8;
    return validDecimal(this.businessSettingsDraft.ivaPorcentaje, 100)
      && validDecimal(this.businessSettingsDraft.deliveryFee, 99999);
  }

  async runMutation(action: () => Promise<unknown>): Promise<void> {
    this.busy.set(true);
    this.feedback.set('');
    this.feedbackError.set(false);
    try {
      await action();
      this.feedback.set('Cambios guardados correctamente.');
      void this.catalog.loadCatalog();
      await this.loadCurrentModule();
    } catch (error) {
      this.feedbackError.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'No se pudo completar la operación.');
    } finally {
      this.busy.set(false);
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

  private async initAdmin(): Promise<void> {
    this.loading.set(true);
    try {
      const opts = await this.catalog.loadOptions();
      this.config.set(opts);
      if (this.auth.isAdmin()) {
        this.tabs.set([
          ...STAFF_TABS,
          { key: 'configuracion', label: 'Configuración comercial' },
          { key: 'usuarios', label: 'Usuarios y roles' },
          { key: 'ciudades', label: 'Zonas de entrega' }
        ]);
      }
      await this.loadCurrentModule();
    } catch (error) {
      this.feedbackError.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'No se pudo iniciar el panel.');
    } finally {
      this.loading.set(false);
    }
  }

  private async loadCurrentModule(): Promise<void> {
    this.loading.set(true);
    const workflow = this.activeWorkflow();
    try {
      switch (workflow) {
        case 'resumen':
          this.summary.set(await this.admin.getSummary());
          break;
        case 'productos': {
          const [prods, comps] = await Promise.all([
            this.admin.getAdminProducts(),
            this.admin.getComponents()
          ]);
          this.products.set(prods);
          this.components.set(comps);
          break;
        }
        case 'pedidos':
          this.orders.set((await this.admin.listOrders(this.page())).data);
          break;
        case 'inventario': {
          await this.admin.processExpirations();
          const [comps, lots, moves, resv, alerts, purchases] = await Promise.all([
            this.admin.getComponents(),
            this.admin.getLots(),
            this.admin.getMovements(),
            this.admin.getReservations(),
            this.admin.getStockAlerts(),
            this.admin.listPurchases()
          ]);
          this.components.set(comps);
          this.lots.set(lots);
          this.movements.set(moves);
          this.reservations.set(resv);
          this.alerts.set(alerts);
          this.purchases.set(purchases);
          break;
        }
        case 'proveedores': {
          const [vendors, comps] = await Promise.all([
            this.admin.getVendors(),
            this.admin.getComponents()
          ]);
          this.vendors.set(vendors);
          this.components.set(comps);
          break;
        }
        case 'compras': {
          const [purchases, vendors, comps] = await Promise.all([
            this.admin.listPurchases(),
            this.admin.getVendors(),
            this.admin.getComponents()
          ]);
          this.purchases.set(purchases);
          this.vendors.set(vendors);
          this.components.set(comps);
          break;
        }
        case 'entregas':
          this.deliveries.set(await this.admin.listDeliveries());
          break;
        case 'facturas':
          this.invoices.set(await this.admin.listInvoices());
          break;
        case 'configuracion':
          this.businessSettingsDraft = await this.admin.getBusinessSettings();
          break;
        case 'usuarios': {
          const [users, roles] = await Promise.all([
            this.admin.listUsers(),
            this.admin.listRoles()
          ]);
          this.users.set(users);
          this.rolesCatalog.set(roles);
          break;
        }
        case 'ciudades':
          this.destinations.set(await this.customer.getDestinations());
          break;
      }
    } catch (error) {
      this.feedbackError.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Error al cargar el módulo.');
    } finally {
      this.loading.set(false);
    }
  }
}
