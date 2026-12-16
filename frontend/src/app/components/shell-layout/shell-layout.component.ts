import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { interval } from 'rxjs';
import { ServiceHubStoreService } from '../../data/servicehub-store.service';

@Component({
  selector: 'app-shell-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell-layout.component.html',
  styleUrl: './shell-layout.component.css',
})
export class ShellLayoutComponent {
  protected readonly store = inject(ServiceHubStoreService);
  private readonly router = inject(Router);
  protected readonly mobileMenuOpen = signal(false);

  constructor() {
    interval(5000).pipe(takeUntilDestroyed()).subscribe(() => {
      void this.store.refreshNotifications();
    });
  }

  protected logout(): void {
    this.store.logout();
    this.mobileMenuOpen.set(false);
    void this.router.navigate(['/login']);
  }
}
