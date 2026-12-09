import { TestBed } from '@angular/core/testing';
import { AdminRestockDialogComponent } from './admin-restock-dialog.component';

it('abre el aviso como diálogo modal e impide cerrarlo con Escape', () => {
  const prototype = HTMLDialogElement.prototype;
  const showModal = Object.getOwnPropertyDescriptor(prototype, 'showModal');
  const close = Object.getOwnPropertyDescriptor(prototype, 'close');
  const modal = jest.fn(function(this: HTMLDialogElement) { this.open = true; });
  Object.defineProperty(prototype, 'showModal', { configurable: true, value: modal });
  Object.defineProperty(prototype, 'close', { configurable: true, value: function(this: HTMLDialogElement) { this.open = false; } });
  const fixture = TestBed.createComponent(AdminRestockDialogComponent);
  try {
    fixture.componentRef.setInput('offer', { id: 'PRD4', nombre: 'Violeta Eterna', cantidadFabricable: 2 });
    const decide = jest.spyOn(fixture.componentInstance.decide, 'emit');
    fixture.detectChanges();

    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    expect(modal).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(true);
    const escape = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(decide).not.toHaveBeenCalled();

    dialog.open = false;
    dialog.dispatchEvent(new Event('close'));
    expect(modal).toHaveBeenCalledTimes(2);
    expect(dialog.open).toBe(true);

    dialog.querySelectorAll('button')[1].click();
    expect(decide).toHaveBeenCalledWith(false);
  } finally {
    fixture.destroy();
    if (showModal) Object.defineProperty(prototype, 'showModal', showModal);
    else Reflect.deleteProperty(prototype, 'showModal');
    if (close) Object.defineProperty(prototype, 'close', close);
    else Reflect.deleteProperty(prototype, 'close');
  }
});
