import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { normalizeCategories, parentOf } from '../src/modules/categories/categories.js';

describe('parentOf', () => {
  it('gives the main id of a subcategory', () => {
    expect(parentOf('primi/pasta')).toBe('primi');
  });

  it('gives a main id back unchanged', () => {
    expect(parentOf('colazione')).toBe('colazione');
  });
});

describe('normalizeCategories', () => {
  it('adds the parent of a subcategory', () => {
    expect(normalizeCategories(['primi/pasta'])).toEqual(['primi', 'primi/pasta']);
  });

  it('leaves a main category alone', () => {
    expect(normalizeCategories(['colazione'])).toEqual(['colazione']);
  });

  it('removes duplicates', () => {
    expect(normalizeCategories(['primi/pasta', 'primi/pasta', 'primi'])).toEqual([
      'primi',
      'primi/pasta',
    ]);
  });

  it('sorts in list order, not input order', () => {
    expect(normalizeCategories(['dolci/torte', 'antipasti'])).toEqual([
      'antipasti',
      'dolci',
      'dolci/torte',
    ]);
  });

  it('keeps subcategories with the same suffix under their own parents', () => {
    expect(normalizeCategories(['salse/calde', 'bevande/calde'])).toEqual([
      'salse',
      'salse/calde',
      'bevande',
      'bevande/calde',
    ]);
  });
});

describe('GET /api/categories', () => {
  let app: Express;

  beforeEach(() => {
    app = createApp();
  });

  it('returns the 10 main categories without a login', async () => {
    const res = await request(app).get('/api/categories');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(10);
    expect(res.body[0].id).toBe('antipasti');
  });

  it('lists subcategories with their full id', async () => {
    const res = await request(app).get('/api/categories');

    const primi = res.body.find((category: { id: string }) => category.id === 'primi');
    expect(primi.subcategories).toContainEqual({ id: 'primi/pasta', name: 'Pasta' });
  });

  it('gives Colazione no subcategories', async () => {
    const res = await request(app).get('/api/categories');

    const colazione = res.body.find((category: { id: string }) => category.id === 'colazione');
    expect(colazione.subcategories).toEqual([]);
  });
});
