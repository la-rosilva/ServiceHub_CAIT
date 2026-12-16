import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { ServiceHubStoreService } from '../../data/servicehub-store.service';

@Component({
  selector: 'app-agents-page',
  imports: [ReactiveFormsModule, RouterLink, EmptyStateComponent],
  templateUrl: './agents-page.component.html',
  styleUrl: './agents-page.component.css',
})
export class AgentsPageComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(ServiceHubStoreService);

  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  protected async createAgent(): Promise<void> {
    this.errorMessage.set('');
    this.successMessage.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const result = await this.store.createAgent(this.form.getRawValue());
    if (!result.ok) {
      this.errorMessage.set(result.error);
      return;
    }
    this.successMessage.set(`Agent ${result.agent.fullName} created.`);
    this.form.reset({ fullName: '', email: '', password: '' });
  }

  protected async toggleActive(agentId: number, currentActive: boolean): Promise<void> {
    this.errorMessage.set('');
    this.successMessage.set('');
    const result = await this.store.toggleAgentActive(agentId, !currentActive);
    if (!result.ok) {
      this.errorMessage.set(result.error);
      return;
    }
    this.successMessage.set(
      `${result.agent.fullName} ${result.agent.active ? 'activated' : 'deactivated'}.`,
    );
  }
}
