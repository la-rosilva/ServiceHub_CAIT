import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { ServiceHubStoreService } from '../../data/servicehub-store.service';

@Component({
  selector: 'app-notifications-page',
  imports: [DatePipe, RouterLink, EmptyStateComponent],
  templateUrl: './notifications-page.component.html',
  styleUrl: './notifications-page.component.css',
})
export class NotificationsPageComponent {
  protected readonly store = inject(ServiceHubStoreService);
  protected readonly errorMessage = signal('');

  protected async markRead(notificationId: number): Promise<void> {
    this.errorMessage.set('');
    const result = await this.store.markNotificationRead(notificationId);
    if (!result.ok) this.errorMessage.set(result.error);
  }

  protected async markAllRead(): Promise<void> {
    this.errorMessage.set('');
    const result = await this.store.markAllNotificationsRead();
    if (!result.ok) this.errorMessage.set(result.error);
  }
}
