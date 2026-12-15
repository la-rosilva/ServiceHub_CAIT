import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { MockStoreService } from '../../data/mock-store.service';

@Component({
  selector: 'app-agents-page',
  imports: [ReactiveFormsModule, RouterLink, EmptyStateComponent],
  templateUrl: './agents-page.component.html',
  styleUrl: './agents-page.component.css',
})
export class AgentsPageComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(MockStoreService);

  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  protected createAgent(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const result = this.store.createAgent(this.form.getRawValue());
    if (!result.ok) {
      this.errorMessage.set(result.error);
      return;
    }
    this.successMessage.set(`Agent ${result.agent.fullName} created.`);
    this.form.reset({ fullName: '', email: '', password: '' });
  }

  protected toggleActive(agentId: number, currentActive: boolean): void {
    this.store.toggleAgentActive(agentId, !currentActive);
  }
}
