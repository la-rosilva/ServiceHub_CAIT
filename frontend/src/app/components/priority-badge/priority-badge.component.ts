import { Component, computed, input } from '@angular/core';
import { RequestPriority } from '../../models/servicehub.models';

@Component({
  selector: 'app-priority-badge',
  template: `
    <span class="badge" [class]="variantClass()">
      <span class="dot"></span>
      {{ priority() }}
    </span>
  `,
  styles: [
    `
      .badge {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.2rem 0.55rem;
        border-radius: 6px;
        font-size: 0.75rem;
        font-weight: 600;
        white-space: nowrap;
      }
      .dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
      }
      .low { background: var(--neutral-soft); color: var(--neutral); }
      .medium { background: var(--info-soft); color: var(--info); }
      .high { background: var(--warning-soft); color: var(--warning); }
      .urgent { background: var(--danger-soft); color: var(--danger); }
    `,
  ],
})
export class PriorityBadgeComponent {
  readonly priority = input.required<RequestPriority>();

  protected readonly variantClass = computed(() =>
    this.priority().toLowerCase(),
  );
}
