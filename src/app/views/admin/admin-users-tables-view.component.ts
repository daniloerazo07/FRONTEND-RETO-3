import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DestinationsMap,
  OptionsConfig,
  Role,
  RoleCode,
  ShippingRateUpdate,
  ShippingRates,
  User
} from '../../models/domain.model';
import { formatMoney } from '../../models/format.util';
import { AdminTableComponent } from './admin-table.component';
import { AdminFormSave, CloseOnSaveDirective } from './close-on-save.directive';

@Component({
  selector: 'app-admin-users-tables-view',
  standalone: true,
  imports: [FormsModule, AdminTableComponent, CloseOnSaveDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (section === 'usuarios') {
      <details class="record-query mb-3" [appCloseOnSave]="lastSave?.form === 'user' ? lastSave : null">
        <summary>Crear cuenta de personal</summary>
        <div class="record-query__content">
          <div class="row g-2 mb-2">
            <div class="col-md-2"><input class="form-control form-control-sm" [(ngModel)]="newUser.cedula" placeholder="Cédula (10)" maxlength="10"></div>
            <div class="col-md-2"><input class="form-control form-control-sm" [(ngModel)]="newUser.nombre" placeholder="Nombre" maxlength="60"></div>
            <div class="col-md-2"><input class="form-control form-control-sm" [(ngModel)]="newUser.apellido" placeholder="Apellido" maxlength="60"></div>
            <div class="col-md-3"><input type="email" class="form-control form-control-sm" [(ngModel)]="newUser.correo" placeholder="Correo" maxlength="150"></div>
            <div class="col-md-3"><input type="password" class="form-control form-control-sm" [(ngModel)]="newUser.password" placeholder="Contraseña (>=8)" maxlength="72"></div>
          </div>
          <div class="d-flex flex-wrap gap-3 mb-2">
            @for (r of rolesCatalog; track r.id) {
              <label class="form-check-label small">
                <input type="checkbox" class="form-check-input me-1" [checked]="newUserRoles.has(r.id)"
                  (change)="toggleRole(newUserRoles, r.id)">
                {{ r.nombre }} ({{ r.id }})
              </label>
            }
          </div>
          <button type="button" class="btn btn-sm btn-leaf" [disabled]="busy || !newUser.cedula || !newUser.correo || !newUser.password"
            (click)="emitCreateUser()">
            Crear cuenta
          </button>
        </div>
      </details>

      <details class="record-query mb-3">
        <summary>Consultar registros de usuario</summary>
        <div class="record-query__content">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label small" for="user-filter-search">Nombre, correo o cédula</label>
              <input id="user-filter-search" class="form-control" maxlength="150"
                placeholder="Escribe nombre, correo o cédula" [(ngModel)]="userFilterDraft.texto">
            </div>
            <div class="col-md-3">
              <label class="form-label small" for="user-filter-role">Rol asignado</label>
              <select id="user-filter-role" class="form-select" [(ngModel)]="userFilterDraft.rol">
                <option value="">Todos los roles</option>
                @for (role of rolesCatalog; track role.id) {
                  <option [value]="role.id">{{ role.nombre }}</option>
                }
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label small" for="user-filter-state">Estado</label>
              <select id="user-filter-state" class="form-select" [(ngModel)]="userFilterDraft.estado">
                <option value="">Todos los estados</option>
                @for (state of config?.estadosUsuario ?? []; track state[0]) {
                  <option [value]="state[0]">{{ state[1] }}</option>
                }
              </select>
            </div>
            <div class="col-12 d-flex flex-wrap gap-2">
              <button type="button" class="btn btn-violetta" (click)="applyUserFilter()">Buscar registros</button>
              <button type="button" class="btn btn-outline-secondary" (click)="clearUserFilter()">Limpiar filtros</button>
            </div>
          </div>
          <p class="record-query__result" aria-live="polite">{{ resultSummary(filteredUsers().length) }}</p>
        </div>
      </details>
      @if (!filteredUsers().length) {
        <div class="alert alert-light border">No hay usuarios que coincidan con el filtro.</div>
      }
      @let saved = lastSave;
      @for (u of filteredUsers(); track u.id) {
        <div class="card mb-2 shadow-sm">
          <div class="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <strong>{{ u.nombre }} {{ u.apellido }}</strong>
              <span class="small text-muted ms-2">{{ u.correo }} · {{ u.id }}</span>
            </div>
            <div class="d-flex flex-wrap align-items-start gap-2">
              <details class="record-query py-1 px-2" [appCloseOnSave]="saved && saved.form === 'roles' && saved.id === u.id ? saved : null">
                <summary class="small">Gestionar roles</summary>
                <div class="record-query__content d-flex flex-wrap align-items-center gap-2">
                  @for (r of rolesCatalog; track r.id) {
                    <label class="form-check-label small">
                      <input type="checkbox" class="form-check-input me-1" [checked]="userRoleChecked(u, r.id)"
                        (change)="toggleUserRole(u, r.id)">
                      {{ r.id }}
                    </label>
                  }
                  <button type="button" class="btn btn-sm btn-outline-primary" [disabled]="busy"
                    (click)="updateUserRoles.emit({ id: u.id, roles: getUserRoles(u) })">
                    Guardar roles
                  </button>
                </div>
              </details>
              <select class="form-select form-select-sm w-auto" [ngModel]="u.estado"
                [disabled]="busy" [attr.aria-label]="'Estado de ' + u.nombre + ' ' + u.apellido"
                (ngModelChange)="updateUserState.emit({ id: u.id, estado: $event })">
                @for (st of config?.estadosUsuario ?? []; track st[0]) {
                  <option [value]="st[0]">{{ st[1] }}</option>
                }
              </select>
            </div>
          </div>
        </div>
      }
    }

    @if (section === 'ciudades') {
      <details class="record-query mb-3" [appCloseOnSave]="lastSave?.form === 'province' ? lastSave : null">
        <summary>Agregar provincia</summary>
        <div class="record-query__content">
          <div class="row g-2 align-items-end">
            <div class="col-md-8">
              <label class="form-label small" for="new-province-name">Nombre de la provincia</label>
              <input id="new-province-name" class="form-control form-control-sm" [(ngModel)]="newProvince"
                maxlength="60" placeholder="Ej.: Provincia de prueba">
              <div class="form-text">Se agregará al catálogo de destinos. Luego podrás añadir ciudades para esa provincia.</div>
            </div>
            <div class="col-md-4">
              <button type="button" class="btn btn-sm btn-leaf w-100" [disabled]="busy || !newProvince.trim()"
                (click)="emitCreateProvince()">
                Agregar provincia
              </button>
            </div>
          </div>
        </div>
      </details>

      <details class="record-query mb-3" [appCloseOnSave]="lastSave?.form === 'city' ? lastSave : null">
        <summary>Agregar ciudad de cobertura</summary>
        <div class="record-query__content">
          <div class="row g-2 align-items-end">
            <div class="col-md-5">
              <label class="form-label small" for="city-prov">Provincia</label>
              <select id="city-prov" class="form-select form-select-sm" [(ngModel)]="newCity.provincia">
                <option value="">Selecciona provincia</option>
                @for (p of provinces(); track p) { <option [value]="p">{{ p }}</option> }
              </select>
            </div>
            <div class="col-md-5">
              <label class="form-label small" for="city-name">Nueva ciudad</label>
              <input id="city-name" class="form-control form-control-sm" [(ngModel)]="newCity.ciudad" maxlength="60">
            </div>
            <div class="col-md-2">
              <button type="button" class="btn btn-sm btn-leaf w-100" [disabled]="busy || !newCity.provincia || !newCity.ciudad"
                (click)="emitCreateCity()">
                Agregar
              </button>
            </div>
          </div>
        </div>
      </details>

      <details class="record-query mb-3">
        <summary>Consultar registros de zona de entrega</summary>
        <div class="record-query__content">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label small" for="city-filter-province">Provincia</label>
              <select id="city-filter-province" class="form-select" [(ngModel)]="cityFilterDraft.provincia"
                (ngModelChange)="cityFilterDraft.ciudad = ''">
                <option value="">Todas las provincias</option>
                @for (province of provinces(); track province) {
                  <option [value]="province">{{ province }}</option>
                }
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label small" for="city-filter-city">Ciudad</label>
              <select id="city-filter-city" class="form-select" [(ngModel)]="cityFilterDraft.ciudad">
                <option value="">Todas las ciudades</option>
                @for (city of citiesForProvince(cityFilterDraft.provincia); track city) {
                  <option [value]="city">{{ city }}</option>
                }
              </select>
            </div>
            <div class="col-12 d-flex flex-wrap gap-2">
              <button type="button" class="btn btn-violetta" (click)="applyCityFilter()">Buscar registros</button>
              <button type="button" class="btn btn-outline-secondary" (click)="clearCityFilter()">Limpiar filtros</button>
            </div>
          </div>
          <p class="record-query__result" aria-live="polite">{{ resultSummary(filteredDestinations().length) }}</p>
        </div>
      </details>
      <p class="small text-muted">La tarifa aplica a las ciudades de cada provincia. Quito tiene envío gratis.</p>
      <app-admin-table heading="Provincias y tarifas de envío">
        <table class="table">
          <thead><tr><th scope="col">Provincia</th><th scope="col">Ciudades disponibles</th><th scope="col">Precio de envío (USD)</th></tr></thead>
          <tbody>
            @for (entry of filteredDestinations(); track entry.province) {
              <tr>
                <th scope="row" class="text-violetta">{{ entry.province }}</th>
                <td>{{ entry.cities.join(', ') || 'Sin ciudades registradas' }}</td>
                <td>
                  @if (editingProvince === entry.province) {
                    <form class="d-flex flex-wrap gap-2" (ngSubmit)="emitShippingRate(entry.province)">
                      <input name="tarifa" type="number" class="form-control form-control-sm w-auto" min="0" max="99999" step="0.01"
                        required [(ngModel)]="shippingDraft" [attr.aria-label]="'Precio de envío de ' + entry.province">
                      <button type="submit" class="btn btn-sm btn-violetta" [disabled]="busy || !shippingDraftValid(entry.province)">
                        Guardar
                      </button>
                      <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="busy" (click)="editingProvince = ''">
                        Cerrar
                      </button>
                    </form>
                  } @else {
                    <div class="d-flex align-items-center gap-2">
                      <span class="fw-semibold text-nowrap admin-table-number">{{ money(shippingRates?.tarifas?.[entry.province] ?? 0) }}</span>
                      <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="busy || !shippingRates"
                        [attr.aria-label]="'Editar precio de envío de ' + entry.province" (click)="editShippingRate(entry.province)">Editar</button>
                    </div>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="3" class="admin-table-empty">No hay zonas que coincidan con el filtro.</td></tr>
            }
          </tbody>
        </table>
      </app-admin-table>
    }

  `
})
export class AdminUsersTablesViewComponent {
  @Input() section: 'usuarios' | 'ciudades' = 'usuarios';
  @Input() users: User[] = [];
  @Input() rolesCatalog: Role[] = [];
  @Input() config: OptionsConfig | null = null;
  @Input() destinations: DestinationsMap = {};
  @Input() shippingRates: ShippingRates | null = null;
  @Input() set formSaved(saved: AdminFormSave | null) {
    this.lastSave = saved;
    switch (saved?.form) {
      case 'user':
        this.newUser = { cedula: '', nombre: '', apellido: '', correo: '', password: '' };
        this.newUserRoles = new Set<RoleCode>(['EMP']);
        break;
      case 'province':
        this.newProvince = '';
        break;
      case 'city':
        this.newCity.ciudad = '';
        break;
    }
  }
  @Input() set savedShippingRate(saved: ShippingRateUpdate | null) {
    if (saved && saved.provincia === this.editingProvince) this.editingProvince = '';
  }
  @Input() busy = false;

  @Output() createUser = new EventEmitter<Record<string, unknown>>();
  @Output() updateUserRoles = new EventEmitter<{ id: string; roles: RoleCode[] }>();
  @Output() updateUserState = new EventEmitter<{ id: string; estado: string }>();
  @Output() createCity = new EventEmitter<{ provincia: string; ciudad: string }>();
  @Output() createProvince = new EventEmitter<string>();
  @Output() saveShippingRate = new EventEmitter<ShippingRateUpdate>();

  newUser = { cedula: '', nombre: '', apellido: '', correo: '', password: '' };
  newUserRoles = new Set<RoleCode>(['EMP']);
  userRolesDraft: Record<string, Set<RoleCode>> = {};
  newCity = { provincia: '', ciudad: '' };
  newProvince = '';
  lastSave: AdminFormSave | null = null;
  editingProvince = '';
  shippingDraft: number | null = null;
  money = formatMoney;
  userFilterDraft = { texto: '', rol: '', estado: '' };
  userFilter = { texto: '', rol: '', estado: '' };
  cityFilterDraft = { provincia: '', ciudad: '' };
  cityFilter = { provincia: '', ciudad: '' };

  provinces(): string[] {
    return Object.keys(this.destinations).sort((a, b) => a.localeCompare(b, 'es'));
  }

  filteredUsers(): User[] {
    const filter = this.userFilter;
    const text = this.normalize(filter.texto);
    return this.users.filter(user =>
      (!text || this.normalize(`${user.id} ${user.nombre} ${user.apellido} ${user.correo}`).includes(text)) &&
      (!filter.rol || user.roles.some(role => role === filter.rol)) &&
      (!filter.estado || user.estado === filter.estado)
    );
  }

  filteredDestinations(): { province: string; cities: string[] }[] {
    const filter = this.cityFilter;
    return Object.entries(this.destinations)
      .map(([province, cities]) => ({
        province,
        cities: filter.ciudad ? cities.filter(city => city === filter.ciudad) : cities
      }))
      .filter(entry =>
        (!filter.provincia || entry.province === filter.provincia) && (!filter.ciudad || entry.cities.length > 0)
      )
      .sort((a, b) => a.province.localeCompare(b.province, 'es'));
  }

  editShippingRate(province: string): void {
    this.editingProvince = province;
    this.shippingDraft = this.shippingRates?.tarifas[province] ?? null;
  }

  shippingDraftValid(province: string): boolean {
    const value = this.shippingDraft;
    return value !== null && Number.isFinite(value) && value >= 0 && value <= 99999
      && Math.abs(value * 100 - Math.round(value * 100)) < 1e-8 && value !== this.shippingRates?.tarifas[province];
  }

  emitShippingRate(province: string): void {
    if (!this.busy && this.shippingDraft !== null && this.shippingDraftValid(province)) {
      this.saveShippingRate.emit({ provincia: province, tarifa: this.shippingDraft });
    }
  }

  citiesForProvince(province: string): string[] {
    const cities = province ? this.destinations[province] ?? [] : Object.values(this.destinations).flat();
    return [...new Set(cities)].sort((a, b) => a.localeCompare(b, 'es'));
  }

  applyUserFilter(): void { this.userFilter = { ...this.userFilterDraft }; }
  clearUserFilter(): void {
    this.userFilterDraft = { texto: '', rol: '', estado: '' };
    this.userFilter = { ...this.userFilterDraft };
  }
  applyCityFilter(): void { this.cityFilter = { ...this.cityFilterDraft }; }
  clearCityFilter(): void {
    this.cityFilterDraft = { provincia: '', ciudad: '' };
    this.cityFilter = { ...this.cityFilterDraft };
  }

  resultSummary(count: number): string {
    return `${count} ${count === 1 ? 'registro encontrado' : 'registros encontrados'}`;
  }

  private normalize(value: string): string {
    return value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
  }

  toggleRole(set: Set<RoleCode>, role: RoleCode): void {
    if (set.has(role)) set.delete(role);
    else set.add(role);
  }

  userRoleChecked(user: User, role: RoleCode): boolean {
    if (!this.userRolesDraft[user.id]) {
      this.userRolesDraft[user.id] = new Set(user.roles);
    }
    return this.userRolesDraft[user.id].has(role);
  }

  toggleUserRole(user: User, role: RoleCode): void {
    this.userRoleChecked(user, role);
    const set = this.userRolesDraft[user.id];
    if (set.has(role)) set.delete(role);
    else set.add(role);
  }

  getUserRoles(user: User): RoleCode[] {
    this.userRoleChecked(user, 'CLI');
    return [...this.userRolesDraft[user.id]];
  }

  emitCreateUser(): void {
    this.createUser.emit({ ...this.newUser, roles: [...this.newUserRoles] });
  }

  emitCreateCity(): void {
    this.createCity.emit({ ...this.newCity });
  }

  emitCreateProvince(): void {
    const provincia = this.newProvince.trim().replace(/\s+/g, ' ');
    if (provincia) this.createProvince.emit(provincia);
  }

  formatCell(value: unknown): string {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }
}
