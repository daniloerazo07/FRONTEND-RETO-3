import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ComponentStock, OptionsConfig, Product, RecipeLine } from '../../models/domain.model';
import { formatMoney } from '../../models/format.util';

@Component({
  selector: 'app-admin-products-view',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isAdmin) {
      <div class="card mb-4 shadow-sm">
        <div class="card-header bg-white d-flex justify-content-between align-items-center">
          <strong>Crear arreglo</strong>
          <button type="button" class="btn btn-sm btn-violetta" (click)="showCreate = !showCreate">
            {{ showCreate ? 'Cerrar' : '+ Nuevo arreglo' }}
          </button>
        </div>
        @if (showCreate) {
          <div class="card-body">
            <div class="row g-2 mb-3">
              <div class="col-md-3">
                <label class="form-label small" for="new-prd-id">Código</label>
                <input id="new-prd-id" class="form-control form-control-sm" [(ngModel)]="newProd.id" maxlength="10" placeholder="PRD010">
              </div>
              <div class="col-md-5">
                <label class="form-label small" for="new-prd-name">Nombre</label>
                <input id="new-prd-name" class="form-control form-control-sm" [(ngModel)]="newProd.nombre" maxlength="100">
              </div>
              <div class="col-md-4">
                <label class="form-label small" for="new-prd-img">Imagen (URL o ruta)</label>
                <input id="new-prd-img" class="form-control form-control-sm" [(ngModel)]="newProd.imagen" maxlength="500">
              </div>
              <div class="col-12">
                <label class="form-label small" for="new-prd-desc">Descripción</label>
                <input id="new-prd-desc" class="form-control form-control-sm" [(ngModel)]="newProd.descripcion" maxlength="500">
              </div>
            </div>

            <div class="mb-3">
              <span class="small fw-semibold d-block mb-1">Ocasiones</span>
              <div class="d-flex flex-wrap gap-3">
                @for (occ of config?.ocasiones ?? []; track occ.id) {
                  <label class="form-check-label small">
                    <input
                      type="checkbox"
                      class="form-check-input me-1"
                      [checked]="newCategories.has(occ.id)"
                      (change)="toggleSet(newCategories, occ.id)"
                    >
                    {{ occ.nombre }}
                  </label>
                }
              </div>
            </div>

            <div class="mb-3">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="small fw-semibold">Receta (PVP = costo + 50%)</span>
                <button type="button" class="btn btn-sm btn-outline-secondary" (click)="addRecipeRow(newRecipe)">
                  + Componente
                </button>
              </div>
              @for (line of newRecipe; track $index) {
                <div class="row g-2 mb-2 align-items-center">
                  <div class="col-md-6">
                    <select class="form-select form-select-sm" [(ngModel)]="line.componenteId">
                      <option value="">Selecciona un componente</option>
                      @for (comp of activeComponents; track comp.id) {
                        <option [value]="comp.id">{{ comp.nombre }} · {{ comp.unidad }}</option>
                      }
                    </select>
                  </div>
                  <div class="col-md-4">
                    <input type="number" min="0.01" step="0.01" class="form-control form-control-sm" [(ngModel)]="line.cantidad">
                  </div>
                  <div class="col-md-2">
                    <button type="button" class="btn btn-sm btn-outline-danger w-100"
                      [disabled]="newRecipe.length <= 1"
                      (click)="newRecipe.splice($index, 1)">
                      Quitar
                    </button>
                  </div>
                </div>
              }
            </div>

            <button type="button" class="btn btn-leaf btn-sm" [disabled]="busy" (click)="submitCreate()">
              Guardar arreglo
            </button>
          </div>
        }
      </div>
    }

    @for (product of products; track product.id) {
      <div class="card mb-2 shadow-sm">
        <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <strong>{{ product.id }} · {{ product.nombre }}</strong>
            <span class="ms-2 text-violetta fw-bold">{{ money(product.precio) }}</span>
            <span class="badge ms-2" [class.text-bg-success]="product.estado === 'A'" [class.text-bg-secondary]="product.estado !== 'A'">
              {{ product.estado === 'A' ? 'Activo' : 'Inactivo' }}
            </span>
            <span class="small text-muted ms-2">Fabricables: {{ product.cantidadFabricable }}</span>
          </div>
          <button type="button" class="btn btn-sm btn-outline-secondary" (click)="toggleEdit(product)">
            {{ openId === product.id ? 'Cerrar' : (isAdmin ? 'Gestionar' : 'Ver receta') }}
          </button>
        </div>

        @if (openId === product.id) {
          <div class="card-body">
            @if (isAdmin && editDraft) {
              <div class="row g-2 mb-3">
                <div class="col-md-5">
                  <label class="form-label small" [for]="'edit-name-' + product.id">Nombre</label>
                  <input [id]="'edit-name-' + product.id" class="form-control form-control-sm" [(ngModel)]="editDraft.nombre">
                </div>
                <div class="col-md-5">
                  <label class="form-label small" [for]="'edit-img-' + product.id">Imagen</label>
                  <input [id]="'edit-img-' + product.id" class="form-control form-control-sm" [(ngModel)]="editDraft.imagen">
                </div>
                <div class="col-md-2">
                  <label class="form-label small" [for]="'edit-est-' + product.id">Estado</label>
                  <select [id]="'edit-est-' + product.id" class="form-select form-select-sm" [(ngModel)]="editDraft.estado">
                    @for (st of config?.estados ?? []; track st[0]) {
                      <option [value]="st[0]">{{ st[1] }}</option>
                    }
                  </select>
                </div>
                <div class="col-12">
                  <label class="form-label small" [for]="'edit-desc-' + product.id">Descripción</label>
                  <input [id]="'edit-desc-' + product.id" class="form-control form-control-sm" [(ngModel)]="editDraft.descripcion">
                </div>
              </div>
              <div class="d-flex flex-wrap gap-3 mb-3">
                @for (occ of config?.ocasiones ?? []; track occ.id) {
                  <label class="form-check-label small">
                    <input
                      type="checkbox"
                      class="form-check-input me-1"
                      [checked]="editCategories.has(occ.id)"
                      (change)="toggleSet(editCategories, occ.id)"
                    >
                    {{ occ.nombre }}
                  </label>
                }
              </div>
              <div class="d-flex flex-wrap gap-2 mb-3">
                <button type="button" class="btn btn-sm btn-leaf" [disabled]="busy" (click)="submitUpdate(product.id)">
                  Guardar cambios
                </button>
                @if (product.estado === 'A') {
                  <button type="button" class="btn btn-sm btn-outline-danger" [disabled]="busy" (click)="deactivateProduct.emit(product.id)">
                    Dar de baja
                  </button>
                }
              </div>

              <hr>
              <div class="d-flex justify-content-between align-items-center mb-2">
                <strong class="small">Receta actual</strong>
                <button type="button" class="btn btn-sm btn-outline-secondary" (click)="addRecipeRow(editRecipe)">
                  + Componente
                </button>
              </div>
              @for (line of editRecipe; track $index) {
                <div class="row g-2 mb-2 align-items-center">
                  <div class="col-md-6">
                    <select class="form-select form-select-sm" [(ngModel)]="line.componenteId">
                      @for (comp of activeComponents; track comp.id) {
                        <option [value]="comp.id">{{ comp.nombre }} · {{ comp.unidad }}</option>
                      }
                    </select>
                  </div>
                  <div class="col-md-4">
                    <input type="number" min="0.01" step="0.01" class="form-control form-control-sm" [(ngModel)]="line.cantidad">
                  </div>
                  <div class="col-md-2">
                    <button type="button" class="btn btn-sm btn-outline-danger w-100"
                      [disabled]="editRecipe.length <= 1"
                      (click)="editRecipe.splice($index, 1)">
                      Quitar
                    </button>
                  </div>
                </div>
              }
              <button type="button" class="btn btn-sm btn-violetta" [disabled]="busy" (click)="submitRecipe(product.id)">
                Guardar receta y recalcular PVP
              </button>
            } @else {
              <ul class="small mb-0">
                @for (line of product.receta ?? []; track line.componenteId) {
                  <li>{{ line.cantidad }} × {{ componentName(line.componenteId) }}</li>
                }
              </ul>
            }
          </div>
        }
      </div>
    }
  `
})
export class AdminProductsViewComponent {
  @Input() products: Product[] = [];
  @Input() components: ComponentStock[] = [];
  @Input() config: OptionsConfig | null = null;
  @Input() isAdmin = false;
  @Input() busy = false;

  @Output() createProduct = new EventEmitter<Record<string, unknown>>();
  @Output() updateProduct = new EventEmitter<{ id: string; body: Record<string, unknown> }>();
  @Output() updateRecipe = new EventEmitter<{ id: string; receta: RecipeLine[] }>();
  @Output() deactivateProduct = new EventEmitter<string>();

  showCreate = false;
  openId = '';
  newProd = { id: '', nombre: '', descripcion: '', imagen: '', estado: 'A' };
  newCategories = new Set<string>();
  newRecipe: RecipeLine[] = [{ componenteId: '', cantidad: 1 }];

  editDraft: { nombre: string; descripcion: string; imagen: string; estado: string } | null = null;
  editCategories = new Set<string>();
  editRecipe: RecipeLine[] = [];

  money = formatMoney;

  get activeComponents(): ComponentStock[] {
    return this.components.filter(c => c.estado === 'A');
  }

  componentName(id: string): string {
    return this.components.find(c => c.id === id)?.nombre ?? id;
  }

  toggleSet(set: Set<string>, value: string): void {
    if (set.has(value)) set.delete(value);
    else set.add(value);
  }

  addRecipeRow(target: RecipeLine[]): void {
    target.push({ componenteId: '', cantidad: 1 });
  }

  toggleEdit(product: Product): void {
    if (this.openId === product.id) {
      this.openId = '';
      return;
    }
    this.openId = product.id;
    this.editDraft = {
      nombre: product.nombre,
      descripcion: product.descripcion ?? '',
      imagen: product.imagen ?? '',
      estado: product.estado ?? 'A'
    };
    this.editCategories = new Set(product.categorias ?? []);
    this.editRecipe = (product.receta ?? []).map(line => ({ ...line }));
  }

  submitCreate(): void {
    this.createProduct.emit({
      ...this.newProd,
      id: this.newProd.id.trim().toUpperCase(),
      categorias: [...this.newCategories],
      receta: this.newRecipe.map(r => ({ componenteId: r.componenteId, cantidad: Number(r.cantidad) }))
    });
  }

  submitUpdate(id: string): void {
    if (!this.editDraft) return;
    this.updateProduct.emit({
      id,
      body: { ...this.editDraft, categorias: [...this.editCategories] }
    });
  }

  submitRecipe(id: string): void {
    this.updateRecipe.emit({
      id,
      receta: this.editRecipe.map(r => ({ componenteId: r.componenteId, cantidad: Number(r.cantidad) }))
    });
  }
}
