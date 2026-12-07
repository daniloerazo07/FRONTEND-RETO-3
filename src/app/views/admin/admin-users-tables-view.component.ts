import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DestinationsMap,
  OptionsConfig,
  Role,
  RoleCode,
  TableMetadata,
  User
} from '../../models/domain.model';

@Component({
  selector: 'app-admin-users-tables-view',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (section === 'usuarios') {
      <div class="card mb-4 shadow-sm">
        <div class="card-header bg-white"><strong>Crear cuenta de personal</strong></div>
        <div class="card-body">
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
      </div>

      @for (u of users; track u.id) {
        <div class="card mb-2 shadow-sm">
          <div class="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <strong>{{ u.nombre }} {{ u.apellido }}</strong>
              <span class="small text-muted ms-2">{{ u.correo }} · {{ u.id }}</span>
            </div>
            <div class="d-flex flex-wrap align-items-center gap-2">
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
              <select class="form-select form-select-sm w-auto" [ngModel]="u.estado"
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
      <div class="card mb-4 shadow-sm">
        <div class="card-header bg-white"><strong>Agregar provincia</strong></div>
        <div class="card-body">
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
      </div>

      <div class="card mb-4 shadow-sm">
        <div class="card-header bg-white"><strong>Agregar ciudad de cobertura</strong></div>
        <div class="card-body">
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
      </div>

      <div class="table-responsive">
        <table class="table table-sm table-bordered bg-white">
          <thead class="table-light"><tr><th>Provincia</th><th>Ciudades disponibles</th></tr></thead>
          <tbody>
            @for (p of provinces(); track p) {
              <tr><td>{{ p }}</td><td>{{ destinations[p].join(', ') }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    }

    @if (tableMeta && tableRows) {
      <div class="card mt-4 shadow-sm">
        <div class="card-header bg-white d-flex justify-content-between align-items-center">
          <strong>Registros de tabla: {{ tableName }}</strong>
          <span class="small text-muted">{{ tableTotal }} registros</span>
        </div>
        <div class="table-responsive">
          <table class="table table-sm table-striped mb-0">
            <thead class="table-light">
              <tr>
                @for (col of tableMeta.columnas; track col.campo) {
                  <th>{{ col.columna }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of tableRows; track $index) {
                <tr>
                  @for (col of tableMeta.columnas; track col.campo) {
                    <td class="small">{{ formatCell(row[col.campo]) }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `
})
export class AdminUsersTablesViewComponent {
  @Input() section: 'usuarios' | 'ciudades' | 'tabla' = 'tabla';
  @Input() users: User[] = [];
  @Input() rolesCatalog: Role[] = [];
  @Input() config: OptionsConfig | null = null;
  @Input() destinations: DestinationsMap = {};
  @Input() tableName = '';
  @Input() tableMeta: TableMetadata | null = null;
  @Input() tableRows: Record<string, unknown>[] | null = null;
  @Input() tableTotal = 0;
  @Input() busy = false;

  @Output() createUser = new EventEmitter<Record<string, unknown>>();
  @Output() updateUserRoles = new EventEmitter<{ id: string; roles: RoleCode[] }>();
  @Output() updateUserState = new EventEmitter<{ id: string; estado: string }>();
  @Output() createCity = new EventEmitter<{ provincia: string; ciudad: string }>();
  @Output() createProvince = new EventEmitter<string>();

  newUser = { cedula: '', nombre: '', apellido: '', correo: '', password: '' };
  newUserRoles = new Set<RoleCode>(['EMP']);
  userRolesDraft: Record<string, Set<RoleCode>> = {};
  newCity = { provincia: '', ciudad: '' };
  newProvince = '';

  provinces(): string[] {
    return Object.keys(this.destinations).sort((a, b) => a.localeCompare(b, 'es'));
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
