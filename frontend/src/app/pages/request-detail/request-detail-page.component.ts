import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { PriorityBadgeComponent } from '../../components/priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../../components/status-badge/status-badge.component';
import { MockStoreService } from '../../data/mock-store.service';
import { REQUEST_STATUSES, RequestStatus } from '../../models/servicehub.models';

@Component({
  selector: 'app-request-detail-page',
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    StatusBadgeComponent,
    PriorityBadgeComponent,
    EmptyStateComponent,
  ],
  templateUrl: './request-detail-page.component.html',
  styleUrl: './request-detail-page.component.css',
})
export class RequestDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(MockStoreService);
  protected readonly statuses = REQUEST_STATUSES;

  private readonly requestId = toSignal(
    this.route.paramMap.pipe(map((params) => Number(params.get('id')))),
    { initialValue: Number(this.route.snapshot.paramMap.get('id')) },
  );

  protected readonly request = computed(() => {
    const id = this.requestId();
    return Number.isFinite(id) ? this.store.getRequestById(id) : undefined;
  });

  protected readonly category = computed(() => {
    const req = this.request();
    return req ? this.store.getCategoryById(req.categoryId) : undefined;
  });

  protected readonly requester = computed(() => {
    const req = this.request();
    return req ? this.store.getUserById(req.requesterId) : undefined;
  });

  protected readonly assignedAgent = computed(() => {
    const req = this.request();
    return req ? this.store.getUserById(req.assignedAgentId) : undefined;
  });

  protected readonly canUpdateStatus = computed(() => {
    const user = this.store.currentUser();
    const req = this.request();
    if (!user || !req) return false;
    return (
      user.role === 'ADMIN' ||
      (user.role === 'AGENT' && req.assignedAgentId === user.id)
    );
  });

  protected readonly canAssignAgent = computed(
    () => this.store.currentUser()?.role === 'ADMIN' && !!this.request(),
  );

  protected readonly selectedStatus = signal<RequestStatus>('OPEN');
  protected readonly selectedAgentId = signal<number | ''>('');
  protected readonly feedbackMessage = signal('');
  protected readonly commentText = signal('');
  protected readonly attachmentFeedback = signal('');

  protected readonly comments = computed(() => {
    const req = this.request();
    return req ? this.store.getComments(req.id) : [];
  });
  protected readonly attachments = computed(() => {
    const req = this.request();
    return req ? this.store.getAttachments(req.id) : [];
  });
  protected readonly statusHistory = computed(() => {
    const req = this.request();
    return req ? this.store.getStatusHistory(req.id) : [];
  });
  protected readonly assignmentHistory = computed(() => {
    const req = this.request();
    return req ? this.store.getAssignmentHistory(req.id) : [];
  });

  constructor() {
    effect(() => {
      const req = this.request();
      if (req) {
        this.selectedStatus.set(req.status);
        this.selectedAgentId.set(req.assignedAgentId ?? '');
      }
    });
  }

  protected onStatusSelect(event: Event): void {
    this.selectedStatus.set((event.target as HTMLSelectElement).value as RequestStatus);
  }

  protected onAgentSelect(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.selectedAgentId.set(val ? Number(val) : '');
  }

  protected saveStatus(): void {
    const req = this.request();
    if (!req) return;
    if (this.store.updateRequestStatus(req.id, this.selectedStatus())) {
      this.feedbackMessage.set(`Status updated to ${this.selectedStatus().replace(/_/g, ' ')}.`);
    }
  }

  protected saveAssignment(): void {
    const req = this.request();
    const agentId = this.selectedAgentId();
    if (!req || agentId === '') return;
    if (this.store.assignAgent(req.id, Number(agentId))) {
      const agent = this.store.getUserById(Number(agentId));
      this.feedbackMessage.set(`Assigned to ${agent?.fullName ?? 'agent'}.`);
    }
  }

  protected onCommentInput(event: Event): void {
    this.commentText.set((event.target as HTMLTextAreaElement).value);
  }

  protected submitComment(): void {
    const req = this.request();
    if (!req) return;
    if (this.store.addComment(req.id, this.commentText())) {
      this.commentText.set('');
      this.feedbackMessage.set('Comment added.');
    }
  }

  protected onAttachmentSelected(event: Event): void {
    const req = this.request();
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0);
    if (!req || !file) return;
    if (this.store.addAttachment(req.id, {
      name: file.name,
      size: file.size,
      type: file.type,
    })) {
      this.attachmentFeedback.set(`${file.name} attached in this demo.`);
      input.value = '';
    }
  }
}
