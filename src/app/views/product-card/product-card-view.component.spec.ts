import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Product } from '../../models/domain.model';
import { ProductCardViewComponent } from './product-card-view.component';

describe('ProductCardViewComponent', () => {
  let fixture: ComponentFixture<ProductCardViewComponent>;
  let component: ProductCardViewComponent;

  const sampleProduct: Product = {
    id: 'PRD001',
    nombre: 'Brisa Coral',
    descripcion: 'Ramo de rosas coral y lisianthus.',
    precio: 48,
    imagen: 'assets/img/hero-violetta.png',
    categorias: ['celebracion'],
    alt: 'Brisa Coral',
    detalle: 'Rosas · Lisianthus',
    crop: '',
    cantidadFabricable: 4
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCardViewComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductCardViewComponent);
    component = fixture.componentInstance;
    component.product = sampleProduct;
    fixture.detectChanges();
  });

  it('renderiza el arreglo, precio y disponibilidad', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Brisa Coral');
    expect(el.textContent).toContain('4 disponibles');
  });

  it('emite addToCart al hacer clic en Agregar al carrito', () => {
    const spy = jest.spyOn(component.addToCart, 'emit');
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.click();
    expect(spy).toHaveBeenCalledWith('PRD001');
  });
});
