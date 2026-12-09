import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ComponentStock, OptionsConfig, Product, RecipeLine } from '../../models/domain.model';
import { formatMoney, safeImageUrl } from '../../models/format.util';
import { AdminTableComponent } from './admin-table.component';

@Component({
  selector: 'app-admin-products-view',
  standalone: true,
  imports: [FormsModule, AdminTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isAdmin) {
      <div class="card mb-4 shadow-sm">
        <div class="card-header bg-white d-flex justify-content-between align-items-center">
          <strong>Crear arreglo</strong>
          <button type="button" class="btn btn-sm btn-violetta" [attr.aria-expanded]="showCreate"
            [disabled]="busy" (click)="showCreate = !showCreate">
            {{ showCreate ? 'Cerrar' : '+ Nuevo arreglo' }}
          </button>
        </div>
        @if (showCreate) {
          <div class="card-body">
            <div class="row g-2 mb-3">
              <div class="col-md-6">
                <label class="form-label small" for="new-prd-name">Nombre</label>
                <input id="new-prd-name" class="form-control form-control-sm" [(ngModel)]="newProd.nombre" maxlength="100">
              </div>
              <div class="col-md-6">
                <label class="form-label small" for="new-prd-img">Imagen (URL o ruta)</label>
                <input id="new-prd-img" class="form-control form-control-sm" [(ngModel)]="newProd.imagen" maxlength="500">
              </div>
              <div class="col-12 small text-muted">El código del arreglo se asigna automáticamente al guardarlo.</div>
              <div class="col-12">
                <label class="form-label small" for="new-prd-desc">Descripción</label>
                <input id="new-prd-desc" class="form-control form-control-sm" [(ngModel)]="newProd.descripcion" maxlength="500">
              </div>
            </div>

            <div class="mb-3">
              <span class="small fw-semibold d-block mb-1">Ocasiones</span>
              <div class="form-text mb-2">Marca las categorías donde aparecerá este arreglo en la tienda. Esto no cambia los insumos ni el precio.</div>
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
                <span class="small fw-semibold">Insumos por cada arreglo</span>
                <button type="button" class="btn btn-sm btn-outline-secondary" (click)="addRecipeRow(newRecipe)">
                  + Componente
                </button>
              </div>
              <p class="form-text">Indica cuánto de cada insumo se usa para fabricar <strong>un</strong> arreglo. Este campo es cantidad, no precio. Tallos, unidades y paquetes usan números enteros; solo los metros aceptan decimales. El precio de venta se calcula con el costo de la receta más el 50 %.</p>
              @for (line of newRecipe; track $index) {
                <div class="row g-2 mb-2 align-items-center">
                  <div class="col-md-6">
                    <label class="form-label small" [for]="'new-recipe-component-' + $index">Insumo</label>
                    <select [id]="'new-recipe-component-' + $index" class="form-select form-select-sm"
                      [ngModel]="line.componenteId" (ngModelChange)="setRecipeComponent(line, $event)">
                      <option value="">Selecciona un componente</option>
                      @for (comp of activeComponents; track comp.id) {
                        <option [value]="comp.id">{{ comp.nombre }} · {{ unitLabel(comp.unidad) }}</option>
                      }
                    </select>
                  </div>
                  <div class="col-md-4">
                    <label class="form-label small" [for]="'new-recipe-quantity-' + $index">{{ quantityLabel(line.componenteId) }}</label>
                    <input [id]="'new-recipe-quantity-' + $index" type="number" [min]="quantityMin(line.componenteId)"
                      [max]="quantityMax(line.componenteId)" [step]="quantityStep(line.componenteId)"
                      class="form-control form-control-sm" [(ngModel)]="line.cantidad">
                    @if (line.componenteId) {
                      <div class="form-text">Disponible: {{ quantityMax(line.componenteId) }} {{ quantityUnitLabel(line.componenteId) }}.</div>
                    }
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
              @if (!recipeIsValid(newRecipe)) {
                <p class="small text-danger mb-0">{{ recipeValidationMessage(newRecipe) }}</p>
              }
            </div>

            <button type="button" class="btn btn-leaf btn-sm"
              [disabled]="busy || newProd.nombre.trim().length < 2 || !recipeIsValid(newRecipe)"
              (click)="submitCreate()">
              Guardar arreglo
            </button>
          </div>
        }
      </div>

      <div class="card mb-4 shadow-sm">
        <div class="card-header bg-white d-flex justify-content-between align-items-center gap-2">
          <strong>Crear ocasión</strong>
          <button type="button" class="btn btn-sm btn-violetta" [attr.aria-expanded]="showOccasionForm"
            [disabled]="busy" (click)="showOccasionForm = !showOccasionForm">
            {{ showOccasionForm ? 'Cerrar' : '+ Nueva ocasión' }}
          </button>
        </div>
        @if (showOccasionForm) {
          <div class="card-body">
            <div class="row g-2 align-items-end">
              <div class="col-md-4">
                <label class="form-label small" for="new-occasion-name">Nombre de la ocasión</label>
                <input id="new-occasion-name" class="form-control form-control-sm" [(ngModel)]="newOccasion.nombre"
                  maxlength="60" placeholder="Ej.: Graduación">
              </div>
              <div class="col-md-6">
                <label class="form-label small" for="new-occasion-detail">Descripción para la tienda (opcional)</label>
                <input id="new-occasion-detail" class="form-control form-control-sm" [(ngModel)]="newOccasion.detalle"
                  maxlength="120" placeholder="Ej.: Flores para celebrar un logro">
              </div>
              <div class="col-md-2">
                <button type="button" class="btn btn-sm btn-violetta w-100" [disabled]="busy || newOccasion.nombre.trim().length < 2"
                  (click)="submitOccasion()">
                  Agregar ocasión
                </button>
              </div>
            </div>
            <div class="small mt-2"><strong>Ocasiones disponibles:</strong>
              {{ occasionNames() || 'Todavía no hay ocasiones.' }}
            </div>
          </div>
        }
      </div>
    }

    <details class="record-query mb-3">
      <summary>Consultar arreglos</summary>
      <form class="record-query__content" (ngSubmit)="applyProductFilter()">
        <div class="row g-2">
          <div class="col-md-6">
            <label class="form-label small" for="product-filter-text">Código o nombre</label>
            <input id="product-filter-text" name="texto" type="search" class="form-control" [(ngModel)]="productFilterDraft.texto">
          </div>
          <div class="col-md-3">
            <label class="form-label small" for="product-filter-category">Ocasión</label>
            <select id="product-filter-category" name="ocasion" class="form-select" [(ngModel)]="productFilterDraft.ocasion">
              <option value="">Todas</option>
              @for (occasion of config?.ocasiones ?? []; track occasion.id) {
                <option [value]="occasion.id">{{ occasion.nombre }}</option>
              }
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label small" for="product-filter-status">Estado</label>
            <select id="product-filter-status" name="estado" class="form-select" [(ngModel)]="productFilterDraft.estado">
              <option value="">Todos</option><option value="A">Activo</option><option value="I">Inactivo</option>
            </select>
          </div>
          <div class="col-12 d-flex flex-wrap gap-2">
            <button type="submit" class="btn btn-violetta">Buscar arreglos</button>
            <button type="button" class="btn btn-outline-secondary" (click)="clearProductFilter()">Limpiar filtros</button>
          </div>
        </div>
      </form>
    </details>

    <app-admin-table heading="Catálogo de arreglos">
      <table class="table">
        <thead>
          <tr>
            <th scope="col">Arreglo</th>
            <th scope="col" class="text-end">Precio</th>
            <th scope="col" class="text-end">Fabricables</th>
            <th scope="col">Estado</th>
            <th scope="col" class="text-end">Acción</th>
          </tr>
        </thead>
        <tbody>
          @for (product of filteredProducts(); track product.id) {
            <tr>
              <th scope="row">
                <div class="d-flex align-items-center gap-2">
                  <img [src]="productImage(product.imagen)" alt="" loading="lazy" width="44" height="44"
                    class="object-fit-cover rounded-2 border flex-shrink-0">
                  <div>
                    <div>{{ product.nombre }}</div>
                    <div class="small text-muted fw-normal">{{ product.id }}</div>
                  </div>
                </div>
              </th>
              <td class="text-end text-nowrap fw-semibold admin-table-number">{{ money(product.precio) }}</td>
              <td class="text-end admin-table-number">{{ product.cantidadFabricable }}</td>
              <td>
                <span class="badge rounded-pill" [class.text-bg-success]="product.estado === 'A'"
                  [class.text-bg-secondary]="product.estado !== 'A'">{{ product.estado === 'A' ? 'Activo' : 'Inactivo' }}</span>
              </td>
              <td class="text-end">
                <button type="button" class="btn btn-sm btn-outline-secondary text-nowrap" (click)="toggleEdit(product)"
                  [attr.aria-expanded]="openId === product.id"
                  [attr.aria-controls]="openId === product.id ? 'product-panel-' + product.id : null"
                  [attr.aria-label]="(openId === product.id ? 'Cerrar' : (isAdmin ? 'Gestionar' : 'Ver receta de')) + ' ' + product.nombre">
                  {{ openId === product.id ? 'Cerrar' : (isAdmin ? 'Gestionar' : 'Ver receta') }}
                </button>
              </td>
            </tr>
            @if (openId === product.id) {
              <tr>
                <td colspan="5" class="admin-table-detail">
                  <div class="admin-table-panel" [id]="'product-panel-' + product.id">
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
                        @if (editDraft.estado === 'A' && product.cantidadFabricable < 1) {
                          <p class="small text-danger mb-2" role="alert">
                            No se puede activar el arreglo porque no hay insumos suficientes para fabricar al menos uno.
                          </p>
                        }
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
                        <strong class="small">Insumos por cada arreglo</strong>
                        <button type="button" class="btn btn-sm btn-outline-secondary" (click)="addRecipeRow(editRecipe)">
                          + Componente
                        </button>
                      </div>
                      <p class="form-text">La cantidad indica lo que consume una unidad del arreglo; no es el precio. Los tallos, unidades y paquetes deben ser enteros. Solo los metros aceptan fracciones.</p>
                      @for (line of editRecipe; track $index) {
                        <div class="row g-2 mb-2 align-items-center">
                          <div class="col-md-6">
                            <label class="form-label small" [for]="'edit-recipe-component-' + product.id + '-' + $index">Insumo</label>
                            <select [id]="'edit-recipe-component-' + product.id + '-' + $index" class="form-select form-select-sm"
                              [ngModel]="line.componenteId" (ngModelChange)="setRecipeComponent(line, $event)">
                              @for (comp of activeComponents; track comp.id) {
                                <option [value]="comp.id">{{ comp.nombre }} · {{ unitLabel(comp.unidad) }}</option>
                              }
                            </select>
                          </div>
                          <div class="col-md-4">
                            <label class="form-label small" [for]="'edit-recipe-quantity-' + product.id + '-' + $index">{{ quantityLabel(line.componenteId) }}</label>
                            <input [id]="'edit-recipe-quantity-' + product.id + '-' + $index" type="number"
                              [min]="quantityMin(line.componenteId)" [max]="quantityMax(line.componenteId)" [step]="quantityStep(line.componenteId)"
                              class="form-control form-control-sm" [(ngModel)]="line.cantidad">
                            @if (line.componenteId) {
                              <div class="form-text">Disponible: {{ quantityMax(line.componenteId) }} {{ quantityUnitLabel(line.componenteId) }}.</div>
                            }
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
                      @if (!recipeIsValid(editRecipe)) {
                        <p class="small text-danger mb-2">{{ recipeValidationMessage(editRecipe) }}</p>
                      }
                      <button type="button" class="btn btn-sm btn-violetta" [disabled]="busy || !recipeIsValid(editRecipe)" (click)="submitRecipe(product.id)">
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
                </td>
              </tr>
            }
          } @empty {
            <tr><td colspan="5" class="admin-table-empty">No hay arreglos que coincidan con los filtros.</td></tr>
          }
        </tbody>
      </table>
    </app-admin-table>
  `
})
export class AdminProductsViewComponent {
  @Input() products: Product[] = [];
  @Input() components: ComponentStock[] = [];
  @Input() config: OptionsConfig | null = null;
  @Input() isAdmin = false;
  @Input() busy = false;
  @Input() set createdProductId(id: string) {
    if (!id) return;
    this.showCreate = false;
    this.newProd = { nombre: '', descripcion: '', imagen: '', estado: 'A' };
    this.newCategories.clear();
    this.newRecipe = [{ componenteId: '', cantidad: 1 }];
  }

  @Input() set createdOccasionName(name: string) {
    if (!name) return;
    this.showOccasionForm = false;
    this.newOccasion = { nombre: '', detalle: '' };
  }

  @Output() createProduct = new EventEmitter<Record<string, unknown>>();
  @Output() createOccasion = new EventEmitter<{ nombre: string; detalle: string }>();
  @Output() updateProduct = new EventEmitter<{ id: string; body: Record<string, unknown> }>();
  @Output() updateRecipe = new EventEmitter<{ id: string; receta: RecipeLine[] }>();
  @Output() deactivateProduct = new EventEmitter<string>();

  showCreate = false;
  showOccasionForm = false;
  newOccasion = { nombre: '', detalle: '' };
  openId = '';
  newProd = { nombre: '', descripcion: '', imagen: '', estado: 'A' };
  newCategories = new Set<string>();
  newRecipe: RecipeLine[] = [{ componenteId: '', cantidad: 1 }];
  productFilterDraft = { texto: '', ocasion: '', estado: '' };
  productFilter = { ...this.productFilterDraft };

  editDraft: { nombre: string; descripcion: string; imagen: string; estado: string } | null = null;
  editCategories = new Set<string>();
  editRecipe: RecipeLine[] = [];

  money = formatMoney;
  productImage = safeImageUrl;

  filteredProducts(): Product[] {
    const { texto, ocasion, estado } = this.productFilter;
    const normalized = (value: string) => value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const query = normalized(texto);
    return this.products.filter(product =>
      (!query || normalized(product.id + ' ' + product.nombre).includes(query)) &&
      (!ocasion || product.categorias.includes(ocasion)) &&
      (!estado || product.estado === estado)
    ).sort((a, b) => Number(a.estado === 'I') - Number(b.estado === 'I'));
  }

  applyProductFilter(): void {
    this.productFilter = { ...this.productFilterDraft };
  }

  clearProductFilter(): void {
    this.productFilterDraft = { texto: '', ocasion: '', estado: '' };
    this.applyProductFilter();
  }

  occasionNames(): string {
    return (this.config?.ocasiones ?? []).map(item => item.nombre).join(', ');
  }

  unitLabel(unit: string): string {
    const labels: Record<string, string> = {
      TALLO: 'tallos', UNIDAD: 'unidades', METRO: 'metros', PAQUETE: 'paquetes'
    };
    return labels[unit] ?? unit.toLowerCase();
  }

  quantityLabel(componentId: string): string {
    const component = this.activeComponents.find(row => row.id === componentId);
    return component ? `Cantidad (${this.unitLabel(component.unidad)}) por arreglo` : 'Cantidad por arreglo';
  }

  quantityStep(componentId: string): number {
    return this.activeComponents.find(row => row.id === componentId)?.unidad === 'METRO' ? 0.01 : 1;
  }

  quantityMin(componentId: string): number {
    return this.activeComponents.find(row => row.id === componentId)?.unidad === 'METRO' ? 0.01 : 1;
  }

  quantityMax(componentId: string): number {
    const component = this.activeComponents.find(row => row.id === componentId);
    if (!component) return 0;
    const available = Math.max(0, component.stock.disponible);
    return component.unidad === 'METRO' ? Math.floor(available * 100) / 100 : Math.floor(available);
  }

  quantityUnitLabel(componentId: string): string {
    const unit = this.activeComponents.find(row => row.id === componentId)?.unidad;
    return unit ? this.unitLabel(unit) : '';
  }

  setRecipeComponent(line: RecipeLine, componentId: string): void {
    line.componenteId = componentId;
  }

  recipeIsValid(recipe: RecipeLine[]): boolean {
    if (!recipe.length || recipe.some(line => !line.componenteId)) return false;
    if (new Set(recipe.map(line => line.componenteId)).size !== recipe.length) return false;
    return recipe.every(line => {
      const component = this.activeComponents.find(row => row.id === line.componenteId);
      const quantity = Number(line.cantidad);
      return !!component && Number.isFinite(quantity) && quantity > 0
        && quantity <= this.quantityMax(line.componenteId)
        && (component.unidad === 'METRO' || Number.isInteger(quantity));
    });
  }

  recipeValidationMessage(recipe: RecipeLine[]): string {
    if (recipe.some(line => !line.componenteId)) return 'Elige un insumo en cada fila o quita la fila que no vas a usar.';
    if (new Set(recipe.map(line => line.componenteId)).size !== recipe.length) return 'Cada insumo debe aparecer una sola vez. Suma las cantidades en su fila.';
    const invalid = recipe.find(line => {
      const component = this.activeComponents.find(row => row.id === line.componenteId);
      return !component || !Number.isFinite(Number(line.cantidad)) || Number(line.cantidad) <= 0
        || Number(line.cantidad) > this.quantityMax(line.componenteId)
        || (component.unidad !== 'METRO' && !Number.isInteger(Number(line.cantidad)));
    });
    if (invalid) {
      const component = this.activeComponents.find(row => row.id === invalid.componenteId);
      if (component && this.quantityMax(invalid.componenteId) <= 0) {
        return `No hay ${this.unitLabel(component.unidad)} disponibles de ${component.nombre}. Registra una compra primero.`;
      }
      if (component && Number(invalid.cantidad) > this.quantityMax(invalid.componenteId)) {
        return `Solo hay ${this.quantityMax(invalid.componenteId)} ${this.unitLabel(component.unidad)} disponibles de ${component.nombre}.`;
      }
      return component?.unidad === 'METRO'
        ? 'Ingresa una cantidad de metros mayor que cero.'
        : `La cantidad de ${component?.nombre ?? 'este insumo'} debe ser un número entero mayor que cero.`;
    }
    return 'Agrega al menos un insumo a la receta.';
  }

  submitOccasion(): void {
    const nombre = this.newOccasion.nombre.trim().replace(/\s+/g, ' ');
    const detalle = this.newOccasion.detalle.trim().replace(/\s+/g, ' ');
    if (!this.busy && nombre.length >= 2) this.createOccasion.emit({ nombre, detalle });
  }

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
    if (this.busy || !this.recipeIsValid(this.newRecipe) || this.newProd.nombre.trim().length < 2) return;
    this.createProduct.emit({
      ...this.newProd,
      categorias: [...this.newCategories],
      receta: this.newRecipe.map(r => ({ componenteId: r.componenteId, cantidad: Number(r.cantidad) }))
    });
  }

  submitUpdate(id: string): void {
    if (!this.editDraft) return;
    const { estado, ...details } = this.editDraft;
    const previousState = this.products.find(product => product.id === id)?.estado;
    this.updateProduct.emit({
      id,
      body: { ...details, ...(estado === previousState ? {} : { estado }), categorias: [...this.editCategories] }
    });
  }

  submitRecipe(id: string): void {
    if (!this.recipeIsValid(this.editRecipe)) return;
    this.updateRecipe.emit({
      id,
      receta: this.editRecipe.map(r => ({ componenteId: r.componenteId, cantidad: Number(r.cantidad) }))
    });
  }
}
