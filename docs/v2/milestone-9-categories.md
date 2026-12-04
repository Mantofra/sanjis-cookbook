# Milestone 9 — Categories

**You write all the code.** Same rules as the v1 guide (`docs/v1/learners-guide.md`): follow "How each task
works", and every v1 "Global constraint" still applies. Ask Claude to _"review task 9.2"_ when you're done or
stuck.

**Design:** `docs/v2/design.md`, Part C. Read it first, especially **The list**: every id and name in this
milestone comes from that table, in that order.

Branch: `feat/categories`.

## Global constraints (this milestone)

- **The server owns the list.** The client never has its own copy of category ids or names: it gets them
  from `GET /api/categories`. (Exception: test files may write ids like `'primi/pasta'` by hand.)
- **Ids never change** once written. Names can be fixed later; ids can't, because recipes store them.
- **The database always holds parents too.** A recipe with `primi/pasta` is stored as
  `["primi", "primi/pasta"]`. The server's service does this, on create **and** on update, whatever the
  client sends.
- Order is always the order of the table in the design (Antipasti first, Colazione last; subcategories in
  table order), both in the stored array and on screen.
- User-visible text is Italian (milestone 8). Code, comments and commits stay English.
- Filtering by category is **not** in this milestone (it's milestone 10, with search).

## Review focus

1. **Parents on update** — create a recipe with `primi`, then PATCH it to `["dolci/torte"]` → stored as
   `["dolci", "dolci/torte"]` (no leftover `primi`, and the parent is added). Normalizing only in
   `createRecipe` is the easy mistake. [9.2]
2. **PATCH rules** — PATCH `{ title: 'x' }` keeps the categories; PATCH `{ categories: [] }` → 400 with
   `details.categories`. [9.2]
3. **The 404 trap** — `GET /api/categories` must be mounted **before** the `/api` "Non trovato" handler in
   `app.ts`, and must work **without** being logged in. [9.1]
4. **Picker logic** — ticking "Pasta" ticks "Primi piatti"; unticking "Primi piatti" unticks every Primi
   subcategory. Unticking "Pasta" leaves "Primi piatti" ticked (a main category alone is valid). [9.3, 9.4]
5. **Groups that close under your finger** — a group that starts open because something is ticked must
   **not** snap shut when you untick its last box. "Starts open" is decided once, when the form is filled,
   not live. [9.4]
6. **Chips** — `["primi", "primi/pasta"]` shows **one** chip, "Primi piatti · Pasta"; `["colazione"]`
   shows "Colazione e merenda"; an old recipe with no categories shows no chips and doesn't crash. [9.3,
   9.5]
7. **Offline** — in a production build, after one online visit, chips still show their names offline
   (`/api/categories` is in the service worker's cache). [9.3, 9.5]

---

### Task 9.1: The category list on the server

**Files:** new `server/src/modules/categories/categories.ts`, new
`server/src/modules/categories/categories.routes.ts`, `server/src/app.ts`; new test file
`server/tests/categories.test.ts`

**Concepts:** a typed constant (data written once in code, with an `interface` describing its shape);
`Array.prototype.flatMap`; a `Set` for fast "is this id valid?" checks; design Part C _The list_ and
_Design → Server — the list_.

**Interfaces — produces:**

```ts
// categories.ts
export interface Subcategory {
  id: string;
  name: string;
} // id is the full 'parent/child'
export interface Category {
  id: string;
  name: string;
  subcategories: Subcategory[];
}

export const CATEGORIES: Category[]; // the table, in display order
export const ALL_CATEGORY_IDS: string[]; // every main id followed by its sub ids, in display order
export function normalizeCategories(ids: string[]): string[];
```

- `GET /api/categories` → `200`, body is `CATEGORIES` exactly (an array of 10 main categories). No login
  needed.
- `normalizeCategories` adds each subcategory's parent, removes duplicates, and sorts by position in
  `ALL_CATEGORY_IDS`. It assumes the ids are already valid (zod checks that before it's called, in 9.2).

Steps:

- [x] Tests first, in `categories.test.ts`, a `describe('normalizeCategories')` block (plain unit tests, no
      `request(app)`):
  - `['primi/pasta']` → `['primi', 'primi/pasta']`
  - `['colazione']` → `['colazione']` (a main category alone stays alone)
  - `['primi/pasta', 'primi/pasta', 'primi']` → `['primi', 'primi/pasta']` (duplicates collapse)
  - `['dolci/torte', 'antipasti']` → `['antipasti', 'dolci', 'dolci/torte']` (list order, not input order)
  - `['salse/calde', 'bevande/calde']` → `['salse', 'salse/calde', 'bevande', 'bevande/calde']` (same
    suffix, different parents: why the ids are full paths)
- [x] Tests first, a `describe('GET /api/categories')` block: no cookie → `200`; `res.body` has length 10;
      `res.body[0].id` is `'antipasti'`; the `primi` entry's subcategories include
      `{ id: 'primi/pasta', name: 'Pasta' }`; `colazione` has `subcategories: []`. Run `npm test -w server` →
      they fail.
- [x] Write `CATEGORIES` by copying the design table carefully (ids **and** names; subcategory ids get the
      `parent/` prefix). Derive `ALL_CATEGORY_IDS` from it with `flatMap`; never type the ids a second
      time.
- [x] Write `normalizeCategories`. Hint: a subcategory's parent is the part before the `/`; a `Set` removes
      duplicates; sort with `ALL_CATEGORY_IDS.indexOf(...)`.
- [x] `categories.routes.ts`: `createCategoriesRouter()` with one `GET /` that sends `CATEGORIES`. Mount it
      in `app.ts` at `/api/categories`, next to the other routers (Review focus 3).
- [x] Run `npm test -w server` → green.
- [x] **Check yourself:** Why is this route public when every recipe route uses `requireAuth`? What would
      the test get if you mounted it _after_ the `app.use('/api', …)` 404 handler?
- [x] Commit: `feat(server): category list and GET /api/categories`

### Task 9.2: Recipes require and store categories

**Files:** `server/src/modules/recipes/{recipe.model,recipes.schemas,recipes.service}.ts`; tests in
`server/tests/recipes.test.ts` and `server/tests/sharing.test.ts`

**Concepts:** `z.enum` with a list built at runtime; `.min(1, message)` on an array; why a `.partial()`
schema still applies the inner rules when the field _is_ sent; design Part C _Design → Server — recipes_.

**Interfaces — consumes:** `ALL_CATEGORY_IDS`, `normalizeCategories` (9.1). **Produces:**

- `recipeInputSchema.categories`: `z.array(z.enum(ALL_CATEGORY_IDS)).min(1, 'Scegli almeno una categoria')`
- `RecipeDto.categories: string[]` (normalized ids; `[]` for an old recipe that has none)
- Model field `categories: { type: [String], required: true }`, no index.

Steps:

- [x] Fix the existing tests first: add `categories: ['primi/pasta']` to `validRecipe` in both
      `recipes.test.ts` and `sharing.test.ts`, and `categories: ['colazione']` to the "accepts a recipe
      without the optional fields" body. (They still pass today, because the server ignores the unknown
      field. That's fine.)
- [x] Tests first, new cases in `recipes.test.ts`:
  - create with `categories: ['primi/pasta']` → `201`, `res.body.categories` is `['primi', 'primi/pasta']`
    **and** a fresh `GET` of the recipe says the same (it's stored, not just returned)
  - create **without** `categories` → `400`, `error.details.categories` exists
  - create with `categories: []` → `400`, `error.details.categories[0]` is `'Scegli almeno una categoria'`
  - create with `categories: ['primi/pizza']` (not in the list) → `400`, `error.details.categories` exists
  - create with `categories: ['colazione']` → `201`, `['colazione']`
  - create with duplicates `['primi/pasta', 'primi/pasta']` → `['primi', 'primi/pasta']`
  - PATCH `{ title: 'x' }` → categories unchanged (Review focus 2)
  - PATCH `{ categories: [] }` → `400` (Review focus 2)
  - PATCH `{ categories: ['dolci/torte'] }` → `['dolci', 'dolci/torte']` (Review focus 1)
- [x] Run `npm test -w server` → the new ones fail.
- [x] Model: add the field to the `Recipe` interface and the schema.
- [x] Schema: add `categories` to `recipeInputSchema`; add `categories: string[]` to `RecipeDto`.
- [x] Service: `createRecipe` saves `normalizeCategories(input.categories)`. `updateRecipe` does the same
      **only when `categories` was sent** (otherwise you'd overwrite them). While you're there, change
      `updateRecipe`'s `input: object` to the real `RecipeUpdate` type so TypeScript can see
      `input.categories`. `toRecipeDto` returns `categories: doc.categories ?? []`.
- [x] Run `npm test -w server` → green.
- [x] **Check yourself:** Milestone 10 will find "every Primi recipe" with
      `recipe.categories.includes('primi')`. Which recipes would it miss if the service trusted the client
      to add parents, and the client forgot? Why is the server the right place for this rule?
- [x] Commit: `feat(server): recipes require categories`

### Task 9.3: Categories on the client: service and helpers

**Files:** `client/src/app/core/models.ts`, `client/ngsw-config.json`, new folder
`client/src/app/features/recipes/categories/` with `categories.ts` + `categories.spec.ts` (pure
functions) and `categories.service.ts`

**Concepts:** keeping logic in **pure functions** (input → output, no Angular) so it can be unit-tested
like `scaling.ts`; a service that loads data once into a `signal`; service worker `dataGroups`.

**Interfaces — produces:**

```ts
// models.ts
export interface Category { id: string; name: string; subcategories: { id: string; name: string }[] }
// Recipe gets `categories: string[]`, RecipeInput gets `categories: string[]`

// categories.ts (pure)
export function mostSpecific(ids: string[]): string[];
export function toggleCategory(selected: string[], id: string, checked: boolean): string[];
export function categoryLabel(list: Category[], id: string): string;

// categories.service.ts
categories: Signal<Category[]>; // [] until loaded
label(id: string): string;      // categoryLabel(this.categories(), id)
```

- `mostSpecific` drops a main id when one of its subcategories is also there:
  `['primi', 'primi/pasta']` → `['primi/pasta']`; `['colazione']` → `['colazione']`.
- `toggleCategory(selected, id, true)` adds `id`, and its parent if `id` is a subcategory.
  `toggleCategory(selected, id, false)` removes `id`, and, if `id` is a main category, every
  `id/…` subcategory too. It never mutates `selected`; it returns a new array. Order doesn't matter here
  (the server sorts).
- `categoryLabel`: main → its name (`'Colazione e merenda'`); subcategory → `'Parent · Sub'`
  (`'Primi piatti · Pasta'`, `'Bevande · Calde'`); unknown id or empty list → the id itself, so the page
  never shows an empty chip while the list is loading.

Steps:

- [x] Tests first, `categories.spec.ts`, with a small hand-written `Category[]` fixture (two or three
      categories are enough, e.g. Primi with Pasta, Bevande with Calde, Colazione):
  - `mostSpecific`: the two examples above; `[]` → `[]`; two branches
    `['primi', 'primi/pasta', 'bevande']` → `['primi/pasta', 'bevande']`
  - `toggleCategory`: tick `primi/pasta` on `[]` → contains `primi` and `primi/pasta`; untick `primi` on
    `['primi', 'primi/pasta', 'bevande']` → `['bevande']`; untick `primi/pasta` on
    `['primi', 'primi/pasta']` → `['primi']`; ticking something already ticked doesn't duplicate it; the
    input array is unchanged afterwards
  - `categoryLabel`: main, subcategory, unknown id, empty list
  - Run `npm test -w client` → they fail.
- [x] Write the three functions. Hint: "is `x` a sub of `main`?" is `x.startsWith(main + '/')`.
- [x] `models.ts`: add `Category`, and `categories: string[]` to `Recipe` and `RecipeInput`.
- [x] `CategoriesService` (same `@Service()` style as `RecipesService`): fetch `GET /api/categories` once,
      the first time the service is created, into a private `signal<Category[]>([])` exposed read-only.
      If the request fails, keep `[]`. Labels then fall back to ids, and nothing breaks.
- [x] `ngsw-config.json`: add `"/api/categories"` to the `api-read` dataGroup's `urls`.
- [x] Run `npm test -w client` → green. (`npm run build -w client` too: a wrong field type in `models.ts`
      shows up as compile errors in the pages.)
- [x] **Check yourself:** Offline, with `/api/categories` **not** in `ngsw-config.json`, what would a recipe
      card show where the chips are? Why is that better than a crash, and why still not good enough?
- [x] Commit: `feat(client): category helpers and service`

### Task 9.4: The category picker in the form

**Files:** `client/src/app/features/recipes/recipe-form/recipe-form.page.{ts,html,scss}`

**Concepts:** one `FormControl<string[]>` holding the whole selection (instead of ~50 boolean controls);
`Validators.required` on an array (an empty array counts as "missing"); driving checkboxes with
`[checked]` + `(change)` instead of `formControlName`; the HTML `<details>`/`<summary>` element (a
collapsible box with no JavaScript).

**Interfaces — consumes:** `CategoriesService.categories()`, `toggleCategory` (9.3). **Produces:** the form
sends `categories` in every create and edit request.

- [x] Add `categories: this._fb.nonNullable.control<string[]>([], Validators.required)` to the form. In
      `_fillForm`, set it from `recipe.categories ?? []` (an old dev recipe has none → the user must pick
      one before saving). `_toRecipeInput` sends it as-is.
- [x] Template: a "Categorie" section after the tags field. One `<details>` per main category; inside, a
      checkbox for the main category itself, then one per subcategory (Colazione has only its own). Each
      checkbox: `[checked]="…includes(id)"` and `(change)` → `toggleCategory(...)` →
      `setValue(...)` + `markAsTouched()`.
- [x] Start-open groups (Review focus 5): compute **once** which groups contain a ticked id, right after
      `_fillForm` (and none for a new recipe), and bind `[open]` to that saved value, not to a live
      `computed` over the selection.
- [x] Errors under the section, same style as the other fields: when touched and empty,
      `"Scegli almeno una categoria."`; and `serverDetails()['categories']` like every other field.
- [x] The "Salva" button is disabled while the form is invalid, and the picker is only "touched" once a box
      is clicked. So a user who fills in everything else sees a grey button and no reason why. Pick a way
      to show the message in that case too (e.g. show it whenever the selection is empty, or as soon as
      the title is touched); your call, as long as the reason is visible.
- [x] **Verify:** `npm run dev`. New recipe, every other field filled in → "Salva" is grey and the
      categories message says why. Tick "Pasta" →
      "Primi piatti" ticks too. Untick "Primi piatti" → Pasta unticks. Save, edit again → the Primi group
      starts open with both ticked, the others closed. Untick everything in it → the group stays open. On a
      phone-width window (DevTools device mode) the list is usable with a thumb.
- [x] **Check yourself:** Why one control holding a `string[]` instead of a `FormGroup` of ~50 boolean
      checkboxes? What would `_toRecipeInput` have to do with the boolean version?
- [x] Commit: `feat(client): category picker in the recipe form`

### Task 9.5: Chips on cards and the detail page, then ship

**Files:** `client/src/app/features/recipes/recipe-list/recipe-list.page.{ts,html,scss}`,
`client/src/app/features/recipes/recipe-detail/recipe-detail.page.{ts,html,scss}`

**Interfaces — consumes:** `mostSpecific` (9.3), `CategoriesService.label` (9.3).

- [ ] On each card and on the detail page, show `mostSpecific(recipe.categories)` as chips, each with
      `label(id)`. Put them near the existing tags but styled differently (Review focus 6: a reader must tell
      a category from a free-text tag at a glance). No categories → no chip row at all, not an empty one.
- [ ] **Verify (Review focus 6):** recipes with `primi/pasta`, with only `colazione`, with two branches
      (`dolci/torte` + `dolci/cioccolato`, which is two chips, both "Dolci e dessert · …"), and a shared
      recipe seen by the friend (same chips).
- [ ] **Verify offline (Review focus 7):** production build (`npm run build`, then `npm start`, then
      `http://localhost:3000`, as in milestone 7), open the list and a recipe online, DevTools → Offline, reload → chips still show names,
      not ids.
- [ ] **Check yourself:** Why "Bevande · Calde" instead of just "Calde"? Find two other subcategory names in
      the list that would be confusing alone.
- [ ] Commit: `feat(client): category chips`
- [ ] **Ship it:** lint/format/test/build, PR, CI green, merge, wait for Render. On the phone, after the app
      updates (two restarts, milestone 7's update behaviour), create a recipe with a category and see its
      chip. 🎉
