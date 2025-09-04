import { Injectable, computed, effect, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Expense } from '../models/expense.model';

const STORAGE_KEY = 'expenses-v1';
const STORAGE_BUDGETS = 'budgets-v1';

type Category = Expense['category'];
type BudgetMap = Partial<Record<Category, number>>;

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  // ---- state ----
  private _expenses = signal<Expense[]>(this.isBrowser ? this.load() : []);
  readonly expenses = computed(() =>
    [...this._expenses()].sort((a, b) => (a.date < b.date ? 1 : -1))
  );
  readonly totalAmount = computed(() =>
    this._expenses().reduce((sum, e) => sum + e.amount, 0)
  );

  private _budgets = signal<BudgetMap>(this.isBrowser ? this.loadBudgets() : {});
  readonly budgets = computed(() => this._budgets());

  readonly categories: Expense['category'][] = [
    'Food', 'Transport', 'Housing', 'Utilities',
    'Health', 'Entertainment', 'Shopping', 'Other',
  ];

  constructor() {
    // persist expenses
    if (this.isBrowser) {
      effect(() => {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this._expenses())); } catch {}
      });
      // persist budgets
      effect(() => {
        try { localStorage.setItem(STORAGE_BUDGETS, JSON.stringify(this._budgets())); } catch {}
      });
    }
  }

  // ---- storage ----
  private load(): Expense[] {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as Expense[]; } catch { return []; }
  }
  private loadBudgets(): BudgetMap {
    try { return JSON.parse(localStorage.getItem(STORAGE_BUDGETS) || '{}') as BudgetMap; } catch { return {}; }
  }

  // ---- CRUD ----
  getById(id: string) { return this._expenses().find(e => e.id === id); }

  add(data: Omit<Expense, 'id'>) {
    const id = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
      ? crypto.randomUUID() : Math.random().toString(36).slice(2);
    this._expenses.set([{ id, ...data }, ...this._expenses()]);
  }

  addMany(rows: Expense[]) {
    const next = [...rows, ...this._expenses()];
    // Dedup by id (keep first seen)
    const seen = new Set<string>();
    const dedup: Expense[] = [];
    for (const e of next) {
      if (e.id && !seen.has(e.id)) { seen.add(e.id); dedup.push(e); }
    }
    this._expenses.set(dedup);
  }

  update(id: string, patch: Partial<Omit<Expense, 'id'>>) {
    this._expenses.set(this._expenses().map(e => (e.id === id ? { ...e, ...patch } : e)));
  }

  remove(id: string) { this._expenses.set(this._expenses().filter(e => e.id !== id)); }
  clearAll() { this._expenses.set([]); }

  // ---- budgets ----
  setBudget(category: Category, amount: number) {
    const next = { ...this._budgets() };
    next[category] = Math.max(0, Number(amount) || 0);
    this._budgets.set(next);
  }
  getBudget(category: Category): number { return Number(this._budgets()[category] || 0); }

  monthTotalsByCategory(monthKey: string): Record<Category, number> {
    const totals: Record<Category, number> = {
      Food: 0, Transport: 0, Housing: 0, Utilities: 0,
      Health: 0, Entertainment: 0, Shopping: 0, Other: 0
    };
    for (const e of this._expenses()) {
      if (!e.date) continue;
      if (e.date.slice(0, 7) === monthKey) {
        totals[e.category] += e.amount;
      }
    }
    return totals;
  }

  // ---- CSV helpers ----
  toCSV(): string {
    const esc = (s: string) => `"${(s ?? '').replace(/"/g, '""')}"`;
    const header = 'id,title,amount,category,date,note';
    const lines = this._expenses().map(e =>
      [e.id, e.title, String(e.amount), e.category, e.date, e.note ?? ''].map(esc).join(',')
    );
    return [header, ...lines].join('\n');
  }

  fromCSV(csvText: string): Expense[] {
    const lines = csvText.split(/\r?\n/).filter(l => l.trim().length);
    if (lines.length <= 1) return [];
    const header = this.parseCSVLine(lines[0]);
    const idx = (k: string) => header.findIndex(h => h.toLowerCase() === k);
    const idI = idx('id'), titleI = idx('title'), amountI = idx('amount'),
          catI = idx('category'), dateI = idx('date'), noteI = idx('note');
    const out: Expense[] = [];
    for (let i = 1; i < lines.length; i++) {
      const row = this.parseCSVLine(lines[i]);
      const id = row[idI] || (crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));
      const amount = Number(row[amountI] || 0);
      const category = (row[catI] as Category) || 'Other';
      const date = row[dateI] || new Date().toISOString().slice(0,10);
      out.push({
        id,
        title: row[titleI] || '',
        amount: isNaN(amount) ? 0 : amount,
        category,
        date,
        note: row[noteI] || '',
      });
    }
    return out;
  }

  private parseCSVLine(line: string): string[] {
    const res: string[] = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQ) {
        if (ch === '"') {
          if (line[i + 1] === '"') { cur += '"'; i++; } else { inQ = false; }
        } else { cur += ch; }
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ',') { res.push(cur); cur = ''; }
        else cur += ch;
      }
    }
    res.push(cur);
    return res;
  }
}
