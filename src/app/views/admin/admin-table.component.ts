import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-admin-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="admin-panel-card card shadow-sm">
      <div class="card-header bg-white">
        <h2 class="h6 mb-0 fw-bold">{{ heading }}</h2>
      </div>
      <div class="admin-table-scroll table-responsive" role="region" [attr.aria-label]="heading" tabindex="0">
        <ng-content />
      </div>
    </div>
  `,
  styles: [':host { display: block; min-width: 0; }']
})
export class AdminTableComponent {
  @Input({ required: true }) heading!: string;
}
