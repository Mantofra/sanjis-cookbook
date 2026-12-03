import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Category } from '../../../core/models';
import { categoryLabel } from './categories';

@Service()
export class CategoriesService {
  private _http = inject(HttpClient);
  private _categories = signal<Category[]>([]);
  public categories = this._categories.asReadonly();

  constructor() {
    this._http.get<Category[]>('/api/categories').subscribe({
      next: (result) => this._categories.set(result),
      error: () => this._categories.set([]),
    });
  }

  public label(id: string): string {
    return categoryLabel(this.categories(), id);
  }
}
