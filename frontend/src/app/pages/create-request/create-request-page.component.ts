import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { MockStoreService } from '../../data/mock-store.service';
import { REQUEST_PRIORITIES, RequestPriority } from '../../models/servicehub.models';

@Component({
  selector: 'app-create-request-page',
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink, EmptyStateComponent],
  templateUrl: './create-request-page.component.html',
  styleUrl: './create-request-page.component.css',
})
export class CreateRequestPageComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(MockStoreService);
  private readonly router = inject(Router);

  protected readonly priorities = REQUEST_PRIORITIES;
  protected readonly selectedFiles = signal<File[]>([]);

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

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const created = this.store.createRequest({
      title: raw.title,
      description: raw.description,
      categoryId: Number(raw.categoryId),
      priority: raw.priority,
    });
    if (created) {
      for (const file of this.selectedFiles()) {
        this.store.addAttachment(created.id, {
          name: file.name,
          size: file.size,
          type: file.type,
        });
      }
      void this.router.navigate(['/requests', created.id]);
    }
  }
}
