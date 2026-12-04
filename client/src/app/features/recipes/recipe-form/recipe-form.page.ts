import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { RecipesService } from '../recipes.service';
import { Category, Ingredient, Recipe, RecipeInput } from '../../../core/models';
import { errorMessage } from '../../../shared/error-message';
import { CategoriesService } from '../categories/categories.service';
import { parentOf, toggleCategory } from '../categories/categories';

@Component({
  imports: [ReactiveFormsModule, RouterModule],
  selector: 'app-recipe-form',
  styleUrl: './recipe-form.page.scss',
  templateUrl: './recipe-form.page.html',
})
export class RecipeFormPage implements OnInit {
  private _recipesSrv = inject(RecipesService);
  private _categoriesSrv = inject(CategoriesService);
  private _router = inject(Router);
  private _fb = inject(FormBuilder);

  protected categories = this._categoriesSrv.categories;
  protected categoriesStatus = this._categoriesSrv.status;
  protected openGroups = signal<Set<string>>(new Set());
  protected serverError = signal<string | null>(null);
  protected serverDetails = signal<Record<string, string[]>>({});
  protected submitting = signal(false);
  // Edit mode only: the form stays hidden until the recipe is in, so a blank form can never be saved over it.
  protected loading = signal(false);
  protected loadError = signal<string | null>(null);

  // Bound from the ':id' route param via withComponentInputBinding() — the name must match.
  id = input<string>();
  protected isEdit = computed(() => !!this.id());

  protected form = this._fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(120)]],
    categories: this._fb.nonNullable.control<string[]>([], Validators.required),
    description: ['', [Validators.maxLength(2000)]],
    servings: [1, [Validators.required, Validators.min(1)]],
    prepMinutes: this._fb.control<number | null>(null, Validators.min(0)),
    cookMinutes: this._fb.control<number | null>(null, Validators.min(0)),
    tags: [''],
    ingredients: this._fb.nonNullable.array([this._newIngredient()]),
    steps: this._fb.nonNullable.array([this._newStep()]),
  });

  protected get ingredients() {
    return this.form.controls.ingredients;
  }
  protected get steps() {
    return this.form.controls.steps;
  }

  ngOnInit(): void {
    const id = this.id();
    if (!id) return;

    this.loading.set(true);
    this._recipesSrv.get(id).subscribe({
      next: (recipe) => {
        // GET also returns recipes shared with us, but only the owner may edit them.
        if (!recipe.isOwner) {
          this._router.navigate(['/recipes', recipe.id]);
          return;
        }
        this._fillForm(recipe);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.loadError.set(errorMessage(err));
      },
    });
  }

  private _fillForm(recipe: Recipe): void {
    this.ingredients.clear();
    recipe.ingredients.forEach((ing) => this.ingredients.push(this._newIngredient(ing)));
    this.steps.clear();
    recipe.steps.forEach((step) => this.steps.push(this._newStep(step)));

    this.form.patchValue({
      title: recipe.title,
      categories: recipe.categories ?? [],
      description: recipe.description ?? '',
      servings: recipe.servings,
      prepMinutes: recipe.prepMinutes ?? null,
      cookMinutes: recipe.cookMinutes ?? null,
      tags: recipe.tags.join(', '),
    });

    this.openGroups.set(new Set((recipe.categories ?? []).map(parentOf)));
  }

  private _newIngredient(ing?: Ingredient) {
    return this._fb.group({
      quantity: this._fb.control<number | null>(ing?.quantity ?? null),
      unit: this._fb.nonNullable.control(ing?.unit ?? ''),
      name: this._fb.nonNullable.control(ing?.name ?? '', Validators.required),
    });
  }

  private _newStep(text = '') {
    return this._fb.nonNullable.control(text, Validators.required);
  }

  protected addIngredient(): void {
    this.ingredients.push(this._newIngredient());
  }

  protected removeIngredient(i: number): void {
    this.ingredients.removeAt(i);
  }

  protected addStep(): void {
    this.steps.push(this._newStep());
  }

  protected removeStep(i: number) {
    this.steps.removeAt(i);
  }

  protected onRetryCategories(): void {
    this._categoriesSrv.load();
  }

  protected isPicked(id: string): boolean {
    return this.form.controls.categories.value.includes(id);
  }

  /** Names of the ticked subcategories, so a closed group still shows what's chosen in it. */
  protected pickedSubNames(category: Category): string[] {
    return category.subcategories.filter((sub) => this.isPicked(sub.id)).map((sub) => sub.name);
  }

  protected onCategoryChange(id: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const control = this.form.controls.categories;
    control.setValue(toggleCategory(control.value, id, checked));
    control.markAsTouched();
  }

  // Empty optional fields are omitted, never sent as "" / null / 0.
  private _toRecipeInput(): RecipeInput {
    const raw = this.form.getRawValue();
    const description = raw.description.trim();
    return {
      title: raw.title,
      categories: raw.categories,
      servings: raw.servings,
      ...(description && { description }),
      ...(raw.prepMinutes != null && { prepMinutes: raw.prepMinutes }),
      ...(raw.cookMinutes != null && { cookMinutes: raw.cookMinutes }),
      tags: raw.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      ingredients: raw.ingredients.map(({ quantity, unit, name }) => ({
        name,
        ...(quantity != null && { quantity }),
        ...(unit.trim() && { unit: unit.trim() }),
      })),
      steps: raw.steps,
    };
  }

  protected onSubmit(): void {
    if (this.form.invalid) return;
    this.submitting.set(true);
    this.serverError.set(null);
    this.serverDetails.set({});

    const payload = this._toRecipeInput();
    const id = this.id();
    const req$ = id ? this._recipesSrv.update(id, payload) : this._recipesSrv.create(payload);

    req$.subscribe({
      next: (recipe) => this._router.navigate(['/recipes', recipe.id]),
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        this.serverError.set(errorMessage(err));
        if (err.status === 400) {
          this.serverDetails.set(err.error?.error?.details ?? {});
        }
      },
    });
  }
}
