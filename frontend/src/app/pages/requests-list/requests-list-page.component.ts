import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { PriorityBadgeComponent } from '../../components/priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../../components/status-badge/status-badge.component';
import { MockStoreService } from '../../data/mock-store.service';
import {
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
  RequestPriority,
  RequestStatus,
} from '../../models/servicehub.models';

@Component({
  selector: 'app-requests-list-page',
  imports: [
    DatePipe,
    RouterLink,
    StatusBadgeComponent,
    PriorityBadgeComponent,
    EmptyStateComponent,
  ],
  templateUrl: './requests-list-page.component.html',
  styleUrl: './requests-list-page.component.css',
})
export class RequestsListPageComponent {
  protected readonly store = inject(MockStoreService);
  protected readonly statuses = REQUEST_STATUSES;
  protected readonly priorities = REQUEST_PRIORITIES;

  protected readonly searchQuery = signal('');
  protected readonly statusFilter = signal<'ALL' | RequestStatus>('ALL');
  protected readonly priorityFilter = signal<'ALL' | RequestPriority>('ALL');
  protected readonly categoryFilter = signal<number | 'ALL'>('ALL');

  protected readonly pageHeading = computed(() => {
    switch (this.store.currentUser()?.role) {
      case 'ADMIN':
        return {
          title: 'All Service Requests',
          subtitle: 'Monitor, assign, and update requests across all teams.',
        };
      case 'AGENT':
        return {
          title: 'Assigned Service Requests',
          subtitle: 'Work through tickets currently assigned to you.',
        };
      default:
        return {
          title: 'My Service Requests',
          subtitle: 'Track the progress of requests you have submitted.',
        };
    }
  });

  protected readonly summaryCounts = computed(() => {
    const items = this.store.visibleRequests();
    return {
      total: items.length,
      open: items.filter((r) => r.status === 'OPEN' || r.status === 'REOPENED').length,
      active: items.filter(
        (r) => r.status === 'ASSIGNED' || r.status === 'IN_PROGRESS' || r.status === 'ON_HOLD',
      ).length,
      done: items.filter((r) => r.status === 'RESOLVED' || r.status === 'CLOSED').length,
    };
  });

  protected readonly filteredRequests = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();
    const priority = this.priorityFilter();
    const categoryId = this.categoryFilter();

    return this.store.visibleRequests().filter((req) => {
      if (status !== 'ALL' && req.status !== status) return false;
      if (priority !== 'ALL' && req.priority !== priority) return false;
      if (categoryId !== 'ALL' && req.categoryId !== categoryId) return false;
      if (!query) return true;
      return (
        req.referenceNumber.toLowerCase().includes(query) ||
        req.title.toLowerCase().includes(query) ||
        req.description.toLowerCase().includes(query)
      );
    });
  });

  protected onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  protected onStatusChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value as 'ALL' | RequestStatus);
  }

  protected onPriorityChange(event: Event): void {
    this.priorityFilter.set((event.target as HTMLSelectElement).value as 'ALL' | RequestPriority);
  }

  protected onCategoryChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.categoryFilter.set(val === 'ALL' ? 'ALL' : Number(val));
  }

  protected resetFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('ALL');
    this.priorityFilter.set('ALL');
    this.categoryFilter.set('ALL');
  }

  protected categoryName(categoryId: number): string {
    return this.store.getCategoryById(categoryId)?.name ?? `#${categoryId}`;
  }

  protected userName(userId: number | null): string {
    if (userId === null) {
      return 'Unassigned';
    }
    return this.store.getUserById(userId)?.fullName ?? `User #${userId}`;
  }
}
