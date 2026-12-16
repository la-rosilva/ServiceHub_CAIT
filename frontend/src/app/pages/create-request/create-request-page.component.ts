import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { ServiceHubStoreService } from '../../data/servicehub-store.service';
import { REQUEST_PRIORITIES, RequestPriority } from '../../models/servicehub.models';

@Component({
  selector: 'app-create-request-page',
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink, EmptyStateComponent],
  templateUrl: './create-request-page.component.html',
  styleUrl: './create-request-page.component.css',
})
export class CreateRequestPageComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(ServiceHubStoreService);
  private readonly router = inject(Router);

  protected readonly priorities = REQUEST_PRIORITIES;
  protected readonly selectedFiles = signal<File[]>([]);
  protected readonly uploadError = signal('');
  protected readonly submitError = signal('');
  protected readonly createdRequestId = signal<number | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', [Validators.required]],
    categoryId: [this.store.activeCategories()[0]?.id ?? 1, [Validators.required]],
    priority: ['MEDIUM' as RequestPriority, [Validators.required]],
  });

  private readonly selectedCategoryId = toSignal(
    this.form.controls.categoryId.valueChanges,
    { initialValue: this.form.controls.categoryId.value },
  );

  protected readonly selectedCategory = computed(() => {
    const id = Number(this.selectedCategoryId());
    return this.store.getCategoryById(id);
  });

  protected onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    this.selectedFiles.update((current) => [...current, ...files]);
    input.value = '';
  }

  protected removeFile(index: number): void {
    this.selectedFiles.update((files) => files.filter((_, fileIndex) => fileIndex !== index));
  }

  protected async submit(): Promise<void> {
    this.submitError.set('');
    this.uploadError.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const result = await this.store.createRequest({
      title: raw.title,
      description: raw.description,
      categoryId: Number(raw.categoryId),
      priority: raw.priority,
    });
    if (!result.ok) {
      this.submitError.set(result.error);
      return;
    }

    const created = result.request;
    this.createdRequestId.set(created.id);
    if (created) {
      this.uploadError.set('');
      for (const file of this.selectedFiles()) {
        const result = await this.store.addAttachment(created.id, file);
        if (!result.ok) {
          this.uploadError.set(
            `Request created, but ${file.name} could not be uploaded: ${result.error}`,
          );
          return;
        }
      }
      void this.router.navigate(['/requests', created.id]);
    }
  }
}
