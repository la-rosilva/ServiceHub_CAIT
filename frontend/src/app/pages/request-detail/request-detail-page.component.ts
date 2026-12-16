import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { PriorityBadgeComponent } from '../../components/priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../../components/status-badge/status-badge.component';
import { ServiceHubStoreService } from '../../data/servicehub-store.service';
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
  protected readonly store = inject(ServiceHubStoreService);
  protected readonly statuses = REQUEST_STATUSES;
  private readonly destroyRef = inject(DestroyRef);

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
  protected readonly actionError = signal('');
  protected readonly commentText = signal('');
  protected readonly commentError = signal('');
  protected readonly attachmentFeedback = signal('');
  protected readonly attachmentError = signal('');
  protected readonly attachmentContentUrls = signal<Record<number, string>>({});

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
    this.destroyRef.onDestroy(() => {
      Object.values(this.attachmentContentUrls()).forEach((url) => URL.revokeObjectURL(url));
    });
    effect(() => {
      const req = this.request();
      if (req) {
        this.store.clearRequestDetailsError();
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

  protected async saveStatus(): Promise<void> {
    const req = this.request();
    if (!req) return;
    this.actionError.set('');
    const result = await this.store.updateRequestStatus(req.id, this.selectedStatus());
    if (result.ok) {
      this.feedbackMessage.set(`Status updated to ${this.selectedStatus().replace(/_/g, ' ')}.`);
    } else {
      this.actionError.set(result.error);
    }
  }

  protected async saveAssignment(): Promise<void> {
    const req = this.request();
    const agentId = this.selectedAgentId();
    if (!req || agentId === '') return;
    this.actionError.set('');
    const result = await this.store.assignAgent(req.id, Number(agentId));
    if (result.ok) {
      const agent = this.store.getUserById(Number(agentId));
      this.feedbackMessage.set(`Assigned to ${agent?.fullName ?? 'agent'}.`);
    } else {
      this.actionError.set(result.error);
    }
  }

  protected onCommentInput(event: Event): void {
    this.commentText.set((event.target as HTMLTextAreaElement).value);
  }

  protected async submitComment(): Promise<void> {
    const req = this.request();
    if (!req) return;
    this.commentError.set('');
    const result = await this.store.addComment(req.id, this.commentText());
    if (result.ok) {
      this.commentText.set('');
      this.feedbackMessage.set('Comment added.');
    } else {
      this.commentError.set(result.error);
    }
  }

  protected async onAttachmentSelected(event: Event): Promise<void> {
    const req = this.request();
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0);
    if (!req || !file) return;
    this.attachmentError.set('');
    const result = await this.store.addAttachment(req.id, file);
    if (result.ok) {
      this.attachmentFeedback.set(`${file.name} attached.`);
      input.value = '';
    } else {
      this.attachmentError.set(result.error);
    }
  }

  protected async viewAttachment(attachmentId: number): Promise<void> {
    const req = this.request();
    if (!req || this.attachmentContentUrls()[attachmentId]) return;
    this.attachmentError.set('');
    const result = await this.store.loadAttachmentContent(req.id, attachmentId);
    if (result.ok) {
      this.attachmentContentUrls.update((urls) => ({ ...urls, [attachmentId]: result.url }));
    } else {
      this.attachmentError.set(result.error);
    }
  }
}
