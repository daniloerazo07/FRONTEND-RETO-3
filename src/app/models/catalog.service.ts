import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { Occasion, OptionsConfig, Product } from './domain.model';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly api = inject(ApiService);

  private readonly productsSignal = signal<Product[]>([]);
  private readonly optionsSignal = signal<OptionsConfig | null>(null);
  private readonly selectedOccasionSignal = signal<string>('todos');
  private readonly loadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string>('');

  readonly products = this.productsSignal.asReadonly();
  readonly options = this.optionsSignal.asReadonly();
  readonly selectedOccasion = this.selectedOccasionSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly occasions = computed<Occasion[]>(() => this.optionsSignal()?.ocasiones ?? []);

  readonly filteredProducts = computed<Product[]>(() => {
    const filter = this.selectedOccasionSignal();
    const list = this.productsSignal();
    if (filter === 'todos') return list;
    return list.filter(product => product.categorias.includes(filter));
  });

  setOccasionFilter(occasionId: string): void {
    this.selectedOccasionSignal.set(occasionId || 'todos');
  }

  async loadCatalog(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set('');
    try {
      const [products, optionsRes] = await Promise.all([
        this.api.allPages<Product>('/productos'),
        this.api.get<{ data: OptionsConfig }>('/opciones')
      ]);
      this.productsSignal.set(products);
      this.optionsSignal.set(optionsRes.data);
    } catch (error) {
      this.errorSignal.set(error instanceof Error ? error.message : 'No se pudo cargar el catálogo.');
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async loadOptions(): Promise<OptionsConfig> {
    const existing = this.optionsSignal();
    if (existing) return existing;
    return this.refreshOptions();
  }

  async refreshOptions(): Promise<OptionsConfig> {
    const response = await this.api.get<{ data: OptionsConfig }>('/opciones');
    this.optionsSignal.set(response.data);
    return response.data;
  }
}
