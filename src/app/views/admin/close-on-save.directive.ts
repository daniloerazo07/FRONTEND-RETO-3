import { Directive, ElementRef, Input, inject } from '@angular/core';

export type AdminFormSave =
  { form: 'product' | 'roles'; id: string } |
  { form: 'vendor' | 'user' | 'province' | 'city' | 'settings' | 'component' | 'adjustment' | 'expiry' };

@Directive({ selector: 'details[appCloseOnSave]', standalone: true })
export class CloseOnSaveDirective {
  private readonly details = inject<ElementRef<HTMLDetailsElement>>(ElementRef).nativeElement;

  @Input() set appCloseOnSave(saved: AdminFormSave | string | null) {
    if (!saved || !this.details.open) return;
    const restoreFocus = this.details.contains(this.details.ownerDocument.activeElement);
    this.details.open = false;
    if (restoreFocus) this.details.querySelector('summary')?.focus();
  }
}
