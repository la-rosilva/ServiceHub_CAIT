import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom, interval } from 'rxjs';
import {
  AssignmentHistoryEntry,
  AuthTokenResponse,
  CategoryResponse,
  CreateAgentPayload,
  CreateServiceRequestPayload,
  NotificationItem,
  RequestAttachment,
  RequestComment,
  RequestStatus,
  ServiceRequestResponse,
  StatusHistoryEntry,
  UserResponse,
} from '../models/servicehub.models';

const API_URL = 'http://localhost:8080';
const TOKEN_KEY = 'servicehub_access_token';

@Injectable({ providedIn: 'root' })
export class ServiceHubStoreService {
  private readonly http = inject(HttpClient);
  private readonly usersState = signal<UserResponse[]>([]);
  private readonly categoriesState = signal<CategoryResponse[]>([]);
  private readonly requestsState = signal<ServiceRequestResponse[]>([]);
  private readonly commentsState = signal<RequestComment[]>([]);
  private readonly attachmentsState = signal<RequestAttachment[]>([]);
  private readonly statusHistoryState = signal<StatusHistoryEntry[]>([]);
  private readonly assignmentHistoryState = signal<AssignmentHistoryEntry[]>([]);
  private readonly notificationsState = signal<NotificationItem[]>([]);
  private readonly currentUserState = signal<UserResponse | null>(null);
  private readonly commentsLoaded = new Set<number>();
  private readonly attachmentsLoaded = new Set<number>();
  private readonly statusHistoryLoaded = new Set<number>();
  private readonly assignmentHistoryLoaded = new Set<number>();
  readonly backgroundErrorMessage = signal('');
  readonly requestDetailsErrorMessage = signal('');
  readonly sessionRestoreErrorMessage = signal('');

  readonly categories = this.categoriesState.asReadonly();
  readonly activeCategories = computed(() => this.categoriesState().filter((category) => category.active));
  readonly agents = computed(() => this.usersState()
    .filter((user) => user.role === 'AGENT')
    .sort((left, right) => left.id - right.id));
  readonly activeAgents = computed(() => this.agents().filter((agent) => agent.active));
  readonly notifications = computed(() => this.notificationsState()
    .slice()
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt)));
  readonly unreadNotificationCount = computed(() =>
    this.notifications().filter((notification) => !notification.read).length);
  readonly currentUser = this.currentUserState.asReadonly();
  readonly visibleRequests = this.requestsState.asReadonly();
  readonly ready: Promise<void>;

  constructor() {
    this.ready = this.restoreSession();
    interval(10_000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (sessionStorage.getItem(TOKEN_KEY)) {
          void this.refreshVisibleRequests();
        }
      });
  }

  private options(): { headers: HttpHeaders } {
    const token = sessionStorage.getItem(TOKEN_KEY);
    return {
      headers: new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private get<T>(path: string): Promise<T> {
    return firstValueFrom(this.http.get<T>(`${API_URL}${path}`, this.options()));
  }

  private post<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.post<T>(`${API_URL}${path}`, body, this.options()));
  }

  private patch<T>(path: string, body: unknown = {}): Promise<T> {
    return firstValueFrom(this.http.patch<T>(`${API_URL}${path}`, body, this.options()));
  }

  async login(email: string, password: string): Promise<{ ok: true; user: UserResponse } | { ok: false; error: string }> {
    try {
      const response = await firstValueFrom(
        this.http.post<AuthTokenResponse>(`${API_URL}/api/auth/login`, { email, password }),
      );
      sessionStorage.setItem(TOKEN_KEY, response.accessToken);
      const user = await this.get<UserResponse>('/api/auth/me');
      this.currentUserState.set(user);
      await this.loadInitialData();
      return { ok: true, user };
    } catch (error) {
      sessionStorage.removeItem(TOKEN_KEY);
      return { ok: false, error: this.userFriendlyError(error, 'login') };
    }
  }

  async register(fullName: string, email: string, password: string):
    Promise<{ ok: true; user: UserResponse } | { ok: false; error: string }> {
    try {
      const user = await firstValueFrom(
        this.http.post<UserResponse>(`${API_URL}/api/auth/register`, { fullName, email, password }),
      );
      return { ok: true, user };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    this.currentUserState.set(null);
    this.usersState.set([]);
    this.requestsState.set([]);
    this.notificationsState.set([]);
  }

  async createRequest(payload: CreateServiceRequestPayload):
    Promise<{ ok: true; request: ServiceRequestResponse } | { ok: false; error: string }> {
    try {
      const request = await this.post<ServiceRequestResponse>('/api/requests', payload);
      this.requestsState.update((requests) => [request, ...requests]);
      return { ok: true, request };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  async updateRequestStatus(requestId: number, status: RequestStatus):
    Promise<{ ok: true } | { ok: false; error: string }> {
    try {
      const request = await this.patch<ServiceRequestResponse>(`/api/requests/${requestId}/status`, { status });
      this.requestsState.update((requests) => requests.map((item) => item.id === requestId ? request : item));
      await this.refreshRequestHistory(requestId);
      await this.refreshNotifications();
      return { ok: true };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  async assignAgent(requestId: number, agentId: number):
    Promise<{ ok: true } | { ok: false; error: string }> {
    try {
      const request = await this.patch<ServiceRequestResponse>(`/api/admin/requests/${requestId}/assignment`, { agentId });
      this.requestsState.update((requests) => requests.map((item) => item.id === requestId ? request : item));
      await this.refreshRequestHistory(requestId);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  async createAgent(payload: CreateAgentPayload): Promise<{ ok: true; agent: UserResponse } | { ok: false; error: string }> {
    try {
      const agent = await this.post<UserResponse>('/api/admin/agents', payload);
      this.usersState.update((users) => [...users, agent]);
      return { ok: true, agent };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  async toggleAgentActive(agentId: number, active: boolean):
    Promise<{ ok: true; agent: UserResponse } | { ok: false; error: string }> {
    try {
      const agent = await this.patch<UserResponse>(`/api/admin/agents/${agentId}/active`, { active });
      this.usersState.update((users) => users.map((item) => item.id === agentId ? agent : item));
      return { ok: true, agent };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  async addComment(requestId: number, body: string, internal = false):
    Promise<{ ok: true; comment: RequestComment } | { ok: false; error: string }> {
    try {
      const comment = await this.post<RequestComment>(`/api/requests/${requestId}/comments`, { body, internal });
      this.commentsState.update((comments) => [...comments, comment]);
      return { ok: true, comment };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  async addAttachment(requestId: number, file: File):
    Promise<{ ok: true; attachment: RequestAttachment } | { ok: false; error: string }> {
    try {
      const formData = new FormData();
      formData.append('file', file, file.name);
      const attachment = await this.post<RequestAttachment>(
        `/api/requests/${requestId}/attachments`,
        formData,
      );
      this.attachmentsState.update((attachments) => [...attachments, attachment]);
      return { ok: true, attachment };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  async loadAttachmentContent(requestId: number, attachmentId: number):
    Promise<{ ok: true; url: string } | { ok: false; error: string }> {
    try {
      const blob = await firstValueFrom(this.http.get(
        `${API_URL}/api/requests/${requestId}/attachments/${attachmentId}/content`,
        { ...this.options(), responseType: 'blob' },
      ));
      return { ok: true, url: URL.createObjectURL(blob) };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  async markNotificationRead(notificationId: number):
    Promise<{ ok: true } | { ok: false; error: string }> {
    try {
      await this.patch<void>(`/api/notifications/${notificationId}/read`);
      this.notificationsState.update((notifications) =>
        notifications.map((notification) =>
          notification.id === notificationId ? { ...notification, read: true } : notification));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  async markAllNotificationsRead(): Promise<{ ok: true } | { ok: false; error: string }> {
    try {
      await this.patch<void>('/api/notifications/read-all');
      this.notificationsState.update((notifications) =>
        notifications.map((notification) => ({ ...notification, read: true })));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: this.userFriendlyError(error) };
    }
  }

  clearRequestDetailsError(): void {
    this.requestDetailsErrorMessage.set('');
  }

  getRequestById(id: number): ServiceRequestResponse | undefined {
    return this.visibleRequests().find((request) => request.id === id);
  }

  getCategoryById(id: number): CategoryResponse | undefined {
    return this.categoriesState().find((category) => category.id === id);
  }

  getUserById(id: number | null): UserResponse | undefined {
    if (id === null) return undefined;
    return this.usersState().find((user) => user.id === id);
  }

  getComments(requestId: number): RequestComment[] {
    if (!this.commentsLoaded.has(requestId)) {
      this.commentsLoaded.add(requestId);
      void this.get<RequestComment[]>(`/api/requests/${requestId}/comments`)
        .then((comments) => this.commentsState.update((existing) => [
          ...existing.filter((comment) => comment.requestId !== requestId),
          ...comments,
        ]))
        .catch((error: unknown) => this.requestDetailsErrorMessage.set(this.userFriendlyError(error)));
    }
    return this.commentsState().filter((comment) => comment.requestId === requestId)
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  }

  getAttachments(requestId: number): RequestAttachment[] {
    if (!this.attachmentsLoaded.has(requestId)) {
      this.attachmentsLoaded.add(requestId);
      void this.get<RequestAttachment[]>(`/api/requests/${requestId}/attachments`)
        .then((attachments) => this.attachmentsState.update((existing) => [
          ...existing.filter((attachment) => attachment.requestId !== requestId),
          ...attachments,
        ]))
        .catch((error: unknown) => this.requestDetailsErrorMessage.set(this.userFriendlyError(error)));
    }
    return this.attachmentsState().filter((attachment) => attachment.requestId === requestId)
      .sort((left, right) => left.uploadedAt.localeCompare(right.uploadedAt));
  }

  getStatusHistory(requestId: number): StatusHistoryEntry[] {
    if (!this.statusHistoryLoaded.has(requestId)) {
      this.statusHistoryLoaded.add(requestId);
      void this.get<StatusHistoryEntry[]>(`/api/requests/${requestId}/status-history`)
        .then((entries) => this.statusHistoryState.update((existing) => [
          ...existing.filter((entry) => entry.requestId !== requestId),
          ...entries,
        ]))
        .catch((error: unknown) => this.requestDetailsErrorMessage.set(this.userFriendlyError(error)));
    }
    return this.statusHistoryState().filter((entry) => entry.requestId === requestId)
      .sort((left, right) => left.changedAt.localeCompare(right.changedAt));
  }

  getAssignmentHistory(requestId: number): AssignmentHistoryEntry[] {
    if (!this.assignmentHistoryLoaded.has(requestId)) {
      this.assignmentHistoryLoaded.add(requestId);
      void this.get<AssignmentHistoryEntry[]>(`/api/requests/${requestId}/assignment-history`)
        .then((entries) => this.assignmentHistoryState.update((existing) => [
          ...existing.filter((entry) => entry.requestId !== requestId),
          ...entries,
        ]))
        .catch((error: unknown) => this.requestDetailsErrorMessage.set(this.userFriendlyError(error)));
    }
    return this.assignmentHistoryState().filter((entry) => entry.requestId === requestId)
      .sort((left, right) => left.assignedAt.localeCompare(right.assignedAt));
  }

  private async restoreSession(): Promise<void> {
    if (!sessionStorage.getItem(TOKEN_KEY)) return;
    try {
      this.currentUserState.set(await this.get<UserResponse>('/api/auth/me'));
      await this.loadInitialData();
    } catch (error) {
      this.sessionRestoreErrorMessage.set(this.userFriendlyError(error));
      this.logout();
    }
  }

  private async loadInitialData(): Promise<void> {
    const [categories, requests] = await Promise.all([
      this.get<CategoryResponse[]>('/api/categories'),
      this.get<ServiceRequestResponse[]>('/api/requests'),
    ]);
    this.categoriesState.set(categories);
    this.requestsState.set(requests);
    if (this.currentUser()?.role === 'ADMIN') {
      this.usersState.set(await this.get<UserResponse[]>('/api/admin/agents'));
    }
    await this.loadNotifications();
  }

  private async refreshVisibleRequests(): Promise<void> {
    try {
      this.requestsState.set(await this.get<ServiceRequestResponse[]>('/api/requests'));
      this.backgroundErrorMessage.set('');
    } catch (error) {
      this.backgroundErrorMessage.set(this.userFriendlyError(error));
    }
  }

  private async loadNotifications(): Promise<void> {
    this.notificationsState.set(await this.get<NotificationItem[]>('/api/notifications'));
  }

  async refreshNotifications(): Promise<void> {
    try {
      await this.loadNotifications();
      this.backgroundErrorMessage.set('');
    } catch (error) {
      this.backgroundErrorMessage.set(this.userFriendlyError(error));
    }
  }

  private async refreshRequestHistory(requestId: number): Promise<void> {
    this.statusHistoryLoaded.delete(requestId);
    this.assignmentHistoryLoaded.delete(requestId);
  }

  userFriendlyError(error: unknown, context?: 'login'): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Something went wrong. Please try again.';
    }

    const body = error.error as { detail?: unknown; message?: unknown } | string | null;
    const detail = typeof body === 'string'
      ? body
      : typeof body?.detail === 'string'
        ? body.detail
        : typeof body?.message === 'string'
          ? body.message
          : '';
    const normalizedDetail = detail.trim().toLowerCase();

    if (normalizedDetail.includes('invalid email or password')) {
      return 'Email or password is incorrect. Check your details and try again.';
    }
    if (normalizedDetail.includes('email is already registered')) {
      return 'An account with this email already exists. Sign in or use a different email.';
    }
    if (normalizedDetail.includes('password must not exceed 72')) {
      return 'Password is too long. Use a password of no more than 72 bytes.';
    }
    if (normalizedDetail.includes('users cannot add internal comments')) {
      return 'Only agents and administrators can add internal notes.';
    }
    if (normalizedDetail.includes('selected file is empty')) {
      return 'The selected file is empty. Choose a file with content.';
    }
    if (normalizedDetail.includes('invalid file name')) {
      return 'This file name is not supported. Rename the file and try again.';
    }
    if (normalizedDetail.includes('could not store the uploaded file')) {
      return 'The file could not be saved. Try again or contact your administrator.';
    }
    if (normalizedDetail.includes('active agent not found')) {
      return 'That agent is no longer active. Refresh the page and choose another agent.';
    }
    if (
      normalizedDetail.includes('request not found')
      || normalizedDetail.includes('attachment not found')
      || normalizedDetail.includes('attachment file not found')
      || normalizedDetail.includes('category not found')
      || normalizedDetail.includes('notification not found')
    ) {
      return 'We could not find that item. It may have been removed or you may no longer have access.';
    }
    if (
      normalizedDetail.includes('not allowed')
      || normalizedDetail.includes('only admins')
      || normalizedDetail.includes('only users')
      || normalizedDetail.includes('role cannot access')
    ) {
      return 'You do not have permission to do that.';
    }

    if (error.status === 0) {
      return 'ServiceHub could not connect to the server. Check that the backend is running, then try again.';
    }
    if (error.status === 400) {
      return 'Some information is missing or invalid. Check the form and try again.';
    }
    if (error.status === 401) {
      if (context === 'login') {
        return 'Email or password is incorrect. Check your details and try again.';
      }
      return 'Your session has expired. Sign in again to continue.';
    }
    if (error.status === 403) {
      return 'You do not have permission to do that.';
    }
    if (error.status === 404) {
      return 'We could not find that item. It may have been removed or you may no longer have access.';
    }
    if (error.status === 409) {
      return 'An account with this email already exists. Sign in or use a different email.';
    }
    if (error.status === 413) {
      return 'The upload exceeds the 10 MB limit. Choose a smaller file and try again.';
    }
    if (error.status >= 500) {
      return 'ServiceHub is having trouble completing this request. Please try again shortly.';
    }
    return 'We could not complete that action. Please try again.';
  }
}
