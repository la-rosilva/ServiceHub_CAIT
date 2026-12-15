export type RoleName = 'USER' | 'AGENT' | 'ADMIN';

export type RequestPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type RequestStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REOPENED'
  | 'CANCELLED';

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  role: RoleName;
  active: boolean;
}

export interface CategoryResponse {
  id: number;
  name: string;
  description: string;
  defaultSlaHours: number;
  active: boolean;
}

export interface ServiceRequestResponse {
  id: number;
  referenceNumber: string;
  title: string;
  description: string;
  categoryId: number;
  priority: RequestPriority;
  status: RequestStatus;
  requesterId: number;
  assignedAgentId: number | null;
  dueAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateServiceRequestPayload {
  title: string;
  description: string;
  categoryId: number;
  priority: RequestPriority;
}

export interface CreateAgentPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
}

export interface RequestComment {
  id: number;
  requestId: number;
  authorId: number;
  body: string;
  internal: boolean;
  createdAt: string;
}

export interface RequestAttachment {
  id: number;
  requestId: number;
  commentId: number | null;
  fileName: string;
  filePath: string;
  fileSize: number;
  contentType: string;
  uploadedBy: number;
  uploadedAt: string;
}

export interface StatusHistoryEntry {
  id: number;
  requestId: number;
  oldStatus: RequestStatus | null;
  newStatus: RequestStatus;
  changedBy: number;
  note: string;
  changedAt: string;
}

export interface AssignmentHistoryEntry {
  id: number;
  requestId: number;
  fromAgentId: number | null;
  toAgentId: number;
  assignedBy: number;
  assignedAt: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  requestId: number | null;
  message: string;
  read: boolean;
  createdAt: string;
}

export const REQUEST_PRIORITIES: readonly RequestPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'URGENT',
];

export const REQUEST_STATUSES: readonly RequestStatus[] = [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'ON_HOLD',
  'RESOLVED',
  'CLOSED',
  'REOPENED',
  'CANCELLED',
];
