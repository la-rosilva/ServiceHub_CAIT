import { Component, computed, input } from '@angular/core';
import { RequestStatus } from '../../models/servicehub.models';

@Component({
  selector: 'app-status-badge',
  template: `
    <span class="badge" [class]="variantClass()">
      {{ label() }}
    </span>
  `,
  styles: [
    `
      .badge {
        display: inline-flex;
        align-items: center;
        padding: 0.22rem 0.6rem;
        border-radius: 999px;
        font-size: 0.75rem;
        font-weight: 600;
        letter-spacing: 0.02em;
        white-space: nowrap;
      }
      .open { background: var(--info-soft); color: var(--info); }
      .assigned { background: var(--purple-soft); color: var(--purple); }
      .in-progress { background: var(--primary-soft); color: var(--primary); }
      .on-hold { background: var(--warning-soft); color: var(--warning); }
      .resolved { background: var(--success-soft); color: var(--success); }
      .closed { background: var(--neutral-soft); color: var(--neutral); }
      .reopened { background: #ffedd5; color: #c2410c; }
      .cancelled { background: var(--danger-soft); color: var(--danger); }
    `,
  ],
})
export class StatusBadgeComponent {
  readonly status = input.required<RequestStatus>();

  protected readonly label = computed(() =>
    this.status().replace(/_/g, ' '),
  );

  protected readonly variantClass = computed(() =>
    this.status().toLowerCase().replace(/_/g, '-'),
  );
}
