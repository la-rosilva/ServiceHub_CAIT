import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MockStoreService } from '../../data/mock-store.service';

@Component({
  selector: 'app-shell-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell-layout.component.html',
  styleUrl: './shell-layout.component.css',
})
export class ShellLayoutComponent {
  protected readonly store = inject(MockStoreService);
  private readonly router = inject(Router);
  protected readonly mobileMenuOpen = signal(false);

  protected logout(): void {
    this.store.logout();
    this.mobileMenuOpen.set(false);
    void this.router.navigate(['/login']);
  }
}
