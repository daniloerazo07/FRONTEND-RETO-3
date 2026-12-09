import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, EventEmitter, Input, Output, afterNextRender, inject, viewChild } from '@angular/core';
import { RestockOffer } from '../../models/domain.model';

@Component({
  selector: 'app-admin-restock-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog class="restock-dialog bg-white rounded-3 shadow-lg" closedby="none"
      aria-modal="true" aria-labelledby="restock-title" aria-describedby="restock-description"
      (cancel)="$event.preventDefault()" (close)="openDialog()">
      <h2 #title id="restock-title" class="h5 fw-bold text-violetta mb-2" tabindex="-1">{{ offer.nombre }}</h2>
      <p id="restock-description" class="mb-3">Ya hay insumos suficientes para fabricar este arreglo. ¿Deseas volver a activarlo en el catálogo?</p>
      @if (error) { <p class="alert alert-danger small py-2" role="alert">{{ error }}</p> }
      @if (busy) { <p class="small text-muted" role="status">Guardando decisión…</p> }
      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-sm btn-violetta" [disabled]="busy" (click)="decide.emit(true)">Sí, activar</button>
        <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="busy" (click)="decide.emit(false)">
          No, mantener inactivo
        </button>
      </div>
    </dialog>
  `,
  styles: [`
    .restock-dialog {
      position: fixed;
      inset: 0;
      margin: auto;
      width: min(28rem, calc(100% - 2rem));
      max-height: calc(100dvh - 2rem);
      padding: 1.5rem;
      border: 1px solid var(--violetta-200);
      color: var(--leaf-900);
    }

    .restock-dialog::backdrop {
      background: rgb(29 18 31 / 56%);
    }
  `]
})
export class AdminRestockDialogComponent {
  @Input({ required: true }) offer!: RestockOffer;
  @Input() error = '';
  @Input() busy = false;
  @Output() decide = new EventEmitter<boolean>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private destroyed = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const element = this.dialog().nativeElement;
      this.openDialog();
      destroyRef.onDestroy(() => {
        this.destroyed = true;
        element.close();
      });
    });
  }

  openDialog(): void {
    if (this.destroyed) return;
    const element = this.dialog().nativeElement;
    if (!element.open) {
      element.showModal();
      this.title().nativeElement.focus();
    }
  }
}
