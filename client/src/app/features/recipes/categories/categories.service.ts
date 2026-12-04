import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Category } from '../../../core/models';
import { categoryLabel, categoryParts } from './categories';

@Service()
export class CategoriesService {
  private _http = inject(HttpClient);
  private _categories = signal<Category[]>([]);
  private _status = signal<'loading' | 'loaded' | 'failed'>('loading');
  categories = this._categories.asReadonly();
  status = this._status.asReadonly();

  constructor() {
    this.load();
  }

  /** Fetches the list; on failure keeps `[]` (labels fall back to ids) and reports 'failed'. */
  load(): void {
    this._status.set('loading');
    this._http.get<Category[]>('/api/categories').subscribe({
      next: (result) => {
        this._categories.set(result);
        this._status.set('loaded');
      },
      error: () => {
        this._categories.set([]);
        this._status.set('failed');
      },
    });
  }

  label(id: string): string {
    return categoryLabel(this.categories(), id);
  }

  parts(id: string): string[] {
    return categoryParts(this.categories(), id);
  }
}
