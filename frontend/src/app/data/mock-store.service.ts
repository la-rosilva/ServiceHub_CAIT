import { Injectable, computed, signal } from '@angular/core';
import {
  AssignmentHistoryEntry,
  CategoryResponse,
  CreateAgentPayload,
  CreateServiceRequestPayload,
  NotificationItem,
  RequestAttachment,
  RequestComment,
  RequestStatus,
  RoleName,
  ServiceRequestResponse,
  StatusHistoryEntry,
  UserResponse,
} from '../models/servicehub.models';

const SESSION_USER_KEY = 'servicehub_demo_user_id';
const DEMO_ACCOUNT_PASSWORD = 'Password@123';

function hoursFromBase(isoBase: string, hours: number): string {
  const date = new Date(new Date(isoBase).getTime() + hours * 3600 * 1000);
  return date.toISOString();
}

const INITIAL_USERS: UserResponse[] = [
  { id: 1, fullName: 'Alice Admin', email: 'admin@servicehub.dev', role: 'ADMIN', active: true },
  { id: 2, fullName: 'Gary Agent', email: 'gary@servicehub.dev', role: 'AGENT', active: true },
  { id: 3, fullName: 'Nina Agent', email: 'nina@servicehub.dev', role: 'AGENT', active: true },
  { id: 4, fullName: 'Raj Agent', email: 'raj@servicehub.dev', role: 'AGENT', active: true },
  { id: 5, fullName: 'Elena Agent', email: 'elena@servicehub.dev', role: 'AGENT', active: false },
  { id: 6, fullName: 'Uma User', email: 'uma@servicehub.dev', role: 'USER', active: true },
  { id: 7, fullName: 'Victor User', email: 'victor@servicehub.dev', role: 'USER', active: true },
  { id: 8, fullName: 'Wendy User', email: 'wendy@servicehub.dev', role: 'USER', active: true },
];

const INITIAL_CATEGORIES: CategoryResponse[] = [
  {
    id: 1,
    name: 'IT Support',
    description: 'Hardware, software, network and account issues',
    defaultSlaHours: 24,
    active: true,
  },
  {
    id: 2,
    name: 'HR',
    description: 'Payroll, leave, benefits and HR queries',
    defaultSlaHours: 48,
    active: true,
  },
  {
    id: 3,
    name: 'Facilities',
    description: 'Office, building and equipment maintenance',
    defaultSlaHours: 72,
    active: true,
  },
  {
    id: 4,
    name: 'Finance',
    description: 'Reimbursements, invoices and finance queries',
    defaultSlaHours: 48,
    active: true,
  },
  {
    id: 5,
    name: 'Access Mgmt',
    description: 'System access and permission requests',
    defaultSlaHours: 8,
    active: true,
  },
];

const INITIAL_REQUESTS: ServiceRequestResponse[] = [
  {
    id: 1,
    referenceNumber: 'SR-2026-000001',
    title: 'Laptop will not boot',
    description: 'My work laptop shows a black screen after the latest Windows update.',
    categoryId: 1,
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    requesterId: 6,
    assignedAgentId: 2,
    dueAt: hoursFromBase('2026-12-13T09:15:00Z', 24),
    resolvedAt: null,
    closedAt: null,
    createdAt: '2026-12-13T09:15:00Z',
    updatedAt: '2026-12-13T11:30:00Z',
  },
  {
    id: 2,
    referenceNumber: 'SR-2026-000002',
    title: 'VPN connection drops repeatedly',
    description: 'VPN disconnects every few minutes while working remotely.',
    categoryId: 1,
    priority: 'MEDIUM',
    status: 'ASSIGNED',
    requesterId: 7,
    assignedAgentId: 3,
    dueAt: hoursFromBase('2026-12-14T10:00:00Z', 24),
    resolvedAt: null,
    closedAt: null,
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:45:00Z',
  },
  {
    id: 3,
    referenceNumber: 'SR-2026-000003',
    title: 'Request new monitor',
    description: 'Requesting a second 27-inch monitor for my desk.',
    categoryId: 3,
    priority: 'LOW',
    status: 'OPEN',
    requesterId: 8,
    assignedAgentId: null,
    dueAt: hoursFromBase('2026-12-15T08:20:00Z', 72),
    resolvedAt: null,
    closedAt: null,
    createdAt: '2026-12-15T08:20:00Z',
    updatedAt: '2026-12-15T08:20:00Z',
  },
  {
    id: 4,
    referenceNumber: 'SR-2026-000004',
    title: 'Payslip not received',
    description: 'I did not receive my payslip for last month.',
    categoryId: 2,
    priority: 'MEDIUM',
    status: 'RESOLVED',
    requesterId: 6,
    assignedAgentId: 3,
    dueAt: hoursFromBase('2026-12-09T14:00:00Z', 48),
    resolvedAt: '2026-12-10T16:10:00Z',
    closedAt: null,
    createdAt: '2026-12-09T14:00:00Z',
    updatedAt: '2026-12-10T16:10:00Z',
  },
  {
    id: 5,
    referenceNumber: 'SR-2026-000005',
    title: 'Access to analytics dashboard',
    description: 'Need read access to the sales analytics dashboard.',
    categoryId: 5,
    priority: 'HIGH',
    status: 'CLOSED',
    requesterId: 7,
    assignedAgentId: 4,
    dueAt: hoursFromBase('2026-12-05T09:00:00Z', 8),
    resolvedAt: '2026-12-05T13:30:00Z',
    closedAt: '2026-12-06T09:00:00Z',
    createdAt: '2026-12-05T09:00:00Z',
    updatedAt: '2026-12-06T09:00:00Z',
  },
  {
    id: 6,
    referenceNumber: 'SR-2026-000006',
    title: 'Reimbursement for travel',
    description: 'Submitting travel expenses for the client visit last week.',
    categoryId: 4,
    priority: 'MEDIUM',
    status: 'OPEN',
    requesterId: 8,
    assignedAgentId: null,
    dueAt: hoursFromBase('2026-12-15T09:40:00Z', 48),
    resolvedAt: null,
    closedAt: null,
    createdAt: '2026-12-15T09:40:00Z',
    updatedAt: '2026-12-15T09:40:00Z',
  },
  {
    id: 7,
    referenceNumber: 'SR-2026-000007',
    title: 'Air conditioning not working',
    description: 'The AC on the 3rd floor east wing is not cooling.',
    categoryId: 3,
    priority: 'URGENT',
    status: 'ON_HOLD',
    requesterId: 6,
    assignedAgentId: 4,
    dueAt: hoursFromBase('2026-12-12T11:00:00Z', 72),
    resolvedAt: null,
    closedAt: null,
    createdAt: '2026-12-12T11:00:00Z',
    updatedAt: '2026-12-13T15:00:00Z',
  },
  {
    id: 8,
    referenceNumber: 'SR-2026-000008',
    title: 'Email account locked',
    description: 'My email account is locked after too many login attempts.',
    categoryId: 1,
    priority: 'URGENT',
    status: 'RESOLVED',
    requesterId: 7,
    assignedAgentId: 2,
    dueAt: hoursFromBase('2026-12-11T08:00:00Z', 24),
    resolvedAt: '2026-12-11T09:20:00Z',
    closedAt: null,
    createdAt: '2026-12-11T08:00:00Z',
    updatedAt: '2026-12-11T09:20:00Z',
  },
];

const INITIAL_COMMENTS: RequestComment[] = INITIAL_REQUESTS.flatMap((request) => {
  const requesterComment: RequestComment = {
    id: request.id * 10,
    requestId: request.id,
    authorId: request.requesterId,
    body: 'Thanks, please let me know if you need more details.',
    internal: false,
    createdAt: request.createdAt,
  };
  if (request.assignedAgentId === null) {
    return [requesterComment];
  }
  return [
    {
      id: request.id * 10 - 1,
      requestId: request.id,
      authorId: request.assignedAgentId,
      body: 'Looking into this now, will update shortly.',
      internal: false,
      createdAt: request.updatedAt,
    },
    requesterComment,
  ];
});

const INITIAL_ATTACHMENTS: RequestAttachment[] = [];

const INITIAL_STATUS_HISTORY: StatusHistoryEntry[] = INITIAL_REQUESTS.flatMap((request) => {
  const entries: StatusHistoryEntry[] = [
    {
      id: request.id * 100,
      requestId: request.id,
      oldStatus: null,
      newStatus: 'OPEN',
      changedBy: request.requesterId,
      note: 'Request created',
      changedAt: request.createdAt,
    },
  ];
  if (request.assignedAgentId !== null) {
    entries.push({
      id: request.id * 100 + 1,
      requestId: request.id,
      oldStatus: 'OPEN',
      newStatus: 'ASSIGNED',
      changedBy: 1,
      note: 'Assigned to agent',
      changedAt: request.createdAt,
    });
  }
  if (request.assignedAgentId !== null && !['OPEN', 'ASSIGNED'].includes(request.status)) {
    entries.push({
      id: request.id * 100 + 2,
      requestId: request.id,
      oldStatus: 'ASSIGNED',
      newStatus: request.status,
      changedBy: request.assignedAgentId,
      note: `Status moved to ${request.status}`,
      changedAt: request.updatedAt,
    });
  }
  return entries;
});

const INITIAL_ASSIGNMENT_HISTORY: AssignmentHistoryEntry[] = INITIAL_REQUESTS
  .filter((request) => request.assignedAgentId !== null)
  .map((request) => ({
    id: request.id * 100,
    requestId: request.id,
    fromAgentId: null,
    toAgentId: request.assignedAgentId!,
    assignedBy: 1,
    assignedAt: request.createdAt,
  }));

const INITIAL_NOTIFICATIONS: NotificationItem[] = INITIAL_REQUESTS.map((request) => ({
  id: request.id,
  userId: request.requesterId,
  requestId: request.id,
  message: `Your request is now ${request.status.replace('_', ' ')}.`,
  read: false,
  createdAt: request.updatedAt,
}));

@Injectable({ providedIn: 'root' })
export class MockStoreService {
  private readonly usersState = signal<UserResponse[]>(INITIAL_USERS);
  private readonly passwords = new Map<string, string>(
    INITIAL_USERS.map((user) => [user.email.toLowerCase(), DEMO_ACCOUNT_PASSWORD]),
  );
  private readonly categoriesState = signal<CategoryResponse[]>(INITIAL_CATEGORIES);
  private readonly requestsState = signal<ServiceRequestResponse[]>(INITIAL_REQUESTS);
  private readonly commentsState = signal<RequestComment[]>(INITIAL_COMMENTS);
  private readonly attachmentsState = signal<RequestAttachment[]>(INITIAL_ATTACHMENTS);
  private readonly statusHistoryState = signal<StatusHistoryEntry[]>(INITIAL_STATUS_HISTORY);
  private readonly assignmentHistoryState = signal<AssignmentHistoryEntry[]>(INITIAL_ASSIGNMENT_HISTORY);
  private readonly notificationsState = signal<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  private readonly currentUserIdState = signal<number | null>(this.readInitialUserId());

  readonly categories = this.categoriesState.asReadonly();
  readonly activeCategories = computed(() =>
    this.categoriesState().filter((c) => c.active),
  );
  readonly agents = computed(() =>
    this.usersState()
      .filter((u) => u.role === 'AGENT')
      .sort((a, b) => a.id - b.id),
  );
  readonly activeAgents = computed(() =>
    this.agents().filter((a) => a.active),
  );
  readonly notifications = computed(() => {
    const user = this.currentUser();
    if (!user) return [];
    return this.notificationsState()
      .filter((item) => item.userId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
  readonly unreadNotificationCount = computed(
    () => this.notifications().filter((item) => !item.read).length,
  );

  readonly currentUser = computed<UserResponse | null>(() => {
    const id = this.currentUserIdState();
    if (id === null) {
      return null;
    }
    return this.usersState().find((u) => u.id === id) ?? null;
  });

  readonly visibleRequests = computed<ServiceRequestResponse[]>(() => {
    const user = this.currentUser();
    const all = this.requestsState();
    if (!user) {
      return [];
    }
    switch (user.role) {
      case 'ADMIN':
        return all;
      case 'AGENT':
        return all.filter((r) => r.assignedAgentId === user.id);
      case 'USER':
        return all.filter((r) => r.requesterId === user.id);
    }
  });

  login(email: string, password: string): { ok: true; user: UserResponse } | { ok: false; error: string } {
    const normalized = email.trim().toLowerCase();
    const matched = this.usersState().find(
      (u) => u.email.toLowerCase() === normalized,
    );
    if (!matched) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    if (this.passwords.get(normalized) !== password) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    if (!matched.active) {
      return { ok: false, error: 'This account is inactive. Contact an administrator.' };
    }
    this.setCurrentUserId(matched.id);
    return { ok: true, user: matched };
  }

  loginAsRole(role: RoleName): UserResponse {
    const candidate =
      this.usersState().find((u) => u.role === role && u.active) ??
      this.usersState()[0];
    this.setCurrentUserId(candidate.id);
    return candidate;
  }

  register(fullName: string, email: string, password: string): { ok: true; user: UserResponse } | { ok: false; error: string } {
    const normalized = email.trim().toLowerCase();
    const exists = this.usersState().some((u) => u.email.toLowerCase() === normalized);
    if (exists) {
      return { ok: false, error: 'Email is already registered.' };
    }
    const nextId = Math.max(0, ...this.usersState().map((u) => u.id)) + 1;
    const newUser: UserResponse = {
      id: nextId,
      fullName: fullName.trim(),
      email: normalized,
      role: 'USER',
      active: true,
    };
    this.usersState.update((list) => [...list, newUser]);
    this.passwords.set(normalized, password);
    return { ok: true, user: newUser };
  }

  logout(): void {
    this.setCurrentUserId(null);
  }

  getRequestById(id: number): ServiceRequestResponse | undefined {
    return this.visibleRequests().find((r) => r.id === id);
  }

  getCategoryById(id: number): CategoryResponse | undefined {
    return this.categoriesState().find((c) => c.id === id);
  }

  getUserById(id: number | null): UserResponse | undefined {
    if (id === null) {
      return undefined;
    }
    return this.usersState().find((u) => u.id === id);
  }

  createRequest(payload: CreateServiceRequestPayload): ServiceRequestResponse | null {
    const user = this.currentUser();
    if (!user || user.role !== 'USER') {
      return null;
    }
    const nextId = Math.max(0, ...this.requestsState().map((r) => r.id)) + 1;
    const now = new Date().toISOString();
    const category = this.getCategoryById(payload.categoryId);
    const slaHours = category?.defaultSlaHours ?? 48;
    const created: ServiceRequestResponse = {
      id: nextId,
      referenceNumber: `SR-2026-${String(nextId).padStart(6, '0')}`,
      title: payload.title.trim(),
      description: payload.description.trim(),
      categoryId: payload.categoryId,
      priority: payload.priority ?? 'MEDIUM',
      status: 'OPEN',
      requesterId: user.id,
      assignedAgentId: null,
      dueAt: hoursFromBase(now, slaHours),
      resolvedAt: null,
      closedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.requestsState.update((list) => [created, ...list]);
    return created;
  }

  updateRequestStatus(requestId: number, newStatus: RequestStatus): boolean {
    const actor = this.currentUser();
    if (!actor) {
      return false;
    }
    const target = this.requestsState().find((r) => r.id === requestId);
    if (!target) {
      return false;
    }
    const allowed =
      actor.role === 'ADMIN' ||
      (actor.role === 'AGENT' && target.assignedAgentId === actor.id);
    if (!allowed) {
      return false;
    }
    if (target.status === newStatus) {
      return true;
    }
    const now = new Date().toISOString();
    const resolvedAt =
      newStatus === 'RESOLVED'
        ? now
        : newStatus === 'CLOSED'
          ? target.resolvedAt
          : null;
    const closedAt = newStatus === 'CLOSED' ? now : null;

    this.requestsState.update((list) =>
      list.map((r) =>
        r.id === requestId
          ? { ...r, status: newStatus, resolvedAt, closedAt, updatedAt: now }
          : r,
      ),
    );
    const nextHistoryId =
      Math.max(0, ...this.statusHistoryState().map((entry) => entry.id)) + 1;
    this.statusHistoryState.update((list) => [
      ...list,
      {
        id: nextHistoryId,
        requestId,
        oldStatus: target.status,
        newStatus,
        changedBy: actor.id,
        note: `Status changed to ${newStatus}`,
        changedAt: now,
      },
    ]);
    this.addNotification(
      target.requesterId,
      requestId,
      `Your request is now ${newStatus.replace('_', ' ')}.`,
    );
    return true;
  }

  assignAgent(requestId: number, agentId: number): boolean {
    const actor = this.currentUser();
    if (!actor || actor.role !== 'ADMIN') {
      return false;
    }
    const agent = this.activeAgents().find((a) => a.id === agentId);
    if (!agent) {
      return false;
    }
    const existingTarget = this.requestsState().find((r) => r.id === requestId);
    if (!existingTarget) {
      return false;
    }
    if (existingTarget.assignedAgentId === agentId) {
      return true;
    }
    const now = new Date().toISOString();
    const previousAgentId = existingTarget.assignedAgentId;
    this.requestsState.update((list) =>
      list.map((r) =>
        r.id === requestId
          ? {
              ...r,
              assignedAgentId: agentId,
              status: r.status === 'OPEN' ? 'ASSIGNED' : r.status,
              updatedAt: now,
            }
          : r,
      ),
    );
    const target = this.requestsState().find((r) => r.id === requestId);
    if (target) {
      const nextHistoryId =
        Math.max(0, ...this.assignmentHistoryState().map((entry) => entry.id)) + 1;
      this.assignmentHistoryState.update((list) => [
        ...list,
        {
          id: nextHistoryId,
          requestId,
          fromAgentId: previousAgentId,
          toAgentId: agentId,
          assignedBy: actor.id,
          assignedAt: now,
        },
      ]);
      this.addNotification(
        target.requesterId,
        requestId,
        `Your request was assigned to ${agent.fullName}.`,
      );
    }
    return true;
  }

  createAgent(payload: CreateAgentPayload): { ok: true; agent: UserResponse } | { ok: false; error: string } {
    const normalized = payload.email.trim().toLowerCase();
    const exists = this.usersState().some((u) => u.email.toLowerCase() === normalized);
    if (exists) {
      return { ok: false, error: 'Email is already registered.' };
    }
    const nextId = Math.max(0, ...this.usersState().map((u) => u.id)) + 1;
    const agent: UserResponse = {
      id: nextId,
      fullName: payload.fullName.trim(),
      email: normalized,
      role: 'AGENT',
      active: true,
    };
    this.usersState.update((list) => [...list, agent]);
    this.passwords.set(normalized, payload.password);
    return { ok: true, agent };
  }

  toggleAgentActive(agentId: number, active: boolean): void {
    this.usersState.update((list) =>
      list.map((u) =>
        u.id === agentId && u.role === 'AGENT' ? { ...u, active } : u,
      ),
    );
  }

  getComments(requestId: number): RequestComment[] {
    const user = this.currentUser();
    return this.commentsState()
      .filter((comment) =>
        comment.requestId === requestId &&
        (!comment.internal || user?.role === 'AGENT' || user?.role === 'ADMIN'),
      )
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  addComment(requestId: number, body: string, internal = false): boolean {
    const user = this.currentUser();
    const trimmed = body.trim();
    if (!user || !trimmed || !this.visibleRequests().some((request) => request.id === requestId)) {
      return false;
    }
    if (internal && user.role === 'USER') {
      return false;
    }
    const isReply = this.commentsState().some((comment) => comment.requestId === requestId);
    const now = new Date().toISOString();
    const nextId = Math.max(0, ...this.commentsState().map((comment) => comment.id)) + 1;
    this.commentsState.update((list) => [
      ...list,
      {
        id: nextId,
        requestId,
        authorId: user.id,
        body: trimmed,
        internal,
        createdAt: now,
      },
    ]);
    const request = this.getRequestById(requestId);
    if (request && isReply && !internal) {
      const assignedAgent = request.assignedAgentId === null
        ? undefined
        : this.usersState().find(
          (candidate) =>
            candidate.id === request.assignedAgentId &&
            candidate.role === 'AGENT' &&
            candidate.active,
        );
      const recipients = assignedAgent ? [assignedAgent] : this.activeAgents();
      for (const agent of recipients) {
        if (agent.id !== user.id) {
          this.addNotification(
            agent.id,
            requestId,
            `A reply was added to ${request.referenceNumber}.`,
          );
        }
      }
    }
    return true;
  }

  getAttachments(requestId: number): RequestAttachment[] {
    return this.attachmentsState()
      .filter((attachment) => attachment.requestId === requestId)
      .sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));
  }

  addAttachment(requestId: number, file: { name: string; size: number; type: string }): boolean {
    const user = this.currentUser();
    if (!user || !this.visibleRequests().some((request) => request.id === requestId)) {
      return false;
    }
    const now = new Date().toISOString();
    const nextId = Math.max(0, ...this.attachmentsState().map((attachment) => attachment.id)) + 1;
    this.attachmentsState.update((list) => [
      ...list,
      {
        id: nextId,
        requestId,
        commentId: null,
        fileName: file.name,
        filePath: `/mock-attachments/${encodeURIComponent(file.name)}`,
        fileSize: file.size,
        contentType: file.type || 'application/octet-stream',
        uploadedBy: user.id,
        uploadedAt: now,
      },
    ]);
    return true;
  }

  getStatusHistory(requestId: number): StatusHistoryEntry[] {
    return this.statusHistoryState()
      .filter((entry) => entry.requestId === requestId)
      .sort((a, b) => a.changedAt.localeCompare(b.changedAt));
  }

  getAssignmentHistory(requestId: number): AssignmentHistoryEntry[] {
    return this.assignmentHistoryState()
      .filter((entry) => entry.requestId === requestId)
      .sort((a, b) => a.assignedAt.localeCompare(b.assignedAt));
  }

  markNotificationRead(notificationId: number): void {
    const user = this.currentUser();
    this.notificationsState.update((list) =>
      list.map((item) =>
        item.id === notificationId && item.userId === user?.id ? { ...item, read: true } : item,
      ),
    );
  }

  markAllNotificationsRead(): void {
    const user = this.currentUser();
    this.notificationsState.update((list) =>
      list.map((item) => item.userId === user?.id ? { ...item, read: true } : item),
    );
  }

  private addNotification(userId: number, requestId: number | null, message: string): void {
    const nextId = Math.max(0, ...this.notificationsState().map((item) => item.id)) + 1;
    this.notificationsState.update((list) => [
      ...list,
      {
        id: nextId,
        userId,
        requestId,
        message,
        read: false,
        createdAt: new Date().toISOString(),
      },
    ]);
  }

  private setCurrentUserId(id: number | null, persist = true): void {
    this.currentUserIdState.set(id);
    if (typeof sessionStorage !== 'undefined') {
      if (id === null || !persist) {
        sessionStorage.removeItem(SESSION_USER_KEY);
      } else {
        sessionStorage.setItem(SESSION_USER_KEY, String(id));
      }
    }
  }

  private readInitialUserId(): number | null {
    if (typeof sessionStorage === 'undefined') {
      return null;
    }
    const raw = sessionStorage.getItem(SESSION_USER_KEY);
    if (!raw) {
      return null;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
}
