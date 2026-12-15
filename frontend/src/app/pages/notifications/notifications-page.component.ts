import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { MockStoreService } from '../../data/mock-store.service';

@Component({
  selector: 'app-notifications-page',
  imports: [DatePipe, RouterLink, EmptyStateComponent],
  templateUrl: './notifications-page.component.html',
  styleUrl: './notifications-page.component.css',
})
export class NotificationsPageComponent {
  protected readonly store = inject(MockStoreService);

  protected markRead(notificationId: number): void {
    this.store.markNotificationRead(notificationId);
  }

  protected markAllRead(): void {
    this.store.markAllNotificationsRead();
  }
}
