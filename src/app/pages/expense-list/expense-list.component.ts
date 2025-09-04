import { Component, computed } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ExpenseService } from '../../services/expense.service';
import { Expense } from '../../models/expense.model';

type Monthly = { key: string; label: string; total: number };

@Component({
  selector: 'app-expense-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, CurrencyPipe, DatePipe],
  template: `
    <div class="stack">

      <!-- Summary cards -->
      <section class="grid-cards">
        <div class="card metric">
          <div class="label">Total Spent</div>
          <div class="value">{{ svc.totalAmount() | currency }}</div>
          <div class="label">All-time total.</div>
        </div>

        <div class="card metric">
          <div class="label">Visible Items</div>
          <div class="value">{{ filtered().length }}</div>
          <div class="label">After filters.</div>
        </div>

        <div class="card metric">
          <div class="label">Filtered Total</div>
          <div class="value">{{ filteredTotal() | currency }}</div>
          <div class="label">Sum of filtered rows.</div>
        </div>
      </section>

      <!-- Monthly chart -->
      <section class="card">
        <div class="spread" style="margin-bottom:.5rem;">
          <h2 style="margin:0;">Monthly Spend</h2>
          <small class="label">Reflects current filters</small>
        </div>

        <div class="barchart" *ngIf="monthly().length; else noMonths">
          <div class="bar" *ngFor="let m of monthly()">
            <div class="bar-rect"
                 [style.height.%]="heightPct(m.total)"
                 [attr.title]="m.label + ' • ' + (m.total | currency)">
            </div>
            <div class="bar-x">{{ m.label }}</div>
          </div>
        </div>

        <ng-template #noMonths>
          <p class="label" style="margin:0;">No data for the selected filters.</p>
        </ng-template>
      </section>

      <!-- Filters + CSV -->
      <section class="card">
        <div class="toolbar" style="justify-content: space-between;">
          <div class="toolbar" style="flex: 1 1 auto;">
            <div class="field" style="min-width: 180px;">
              <label>Category</label>
              <select [(ngModel)]="categoryFilter">
                <option value="">All</option>
                <option *ngFor="let c of svc.categories" [value]="c">{{ c }}</option>
              </select>
            </div>

            <div class="field" style="min-width: 180px;">
              <label>Month</label>
              <input type="month" [(ngModel)]="monthFilter">
            </div>

            <button class="btn" (click)="resetFilters()">Reset</button>
          </div>

          <div class="toolbar">
            <button class="btn" (click)="exportCSV()">Export CSV</button>
            <label class="btn" style="cursor:pointer;">
              Import CSV
              <input #fileInput type="file" accept=".csv,text/csv"
                     (change)="importCSV($event)"
                     style="display:none;">
            </label>
            <a routerLink="/budgets" class="btn">Budgets</a>
            <a routerLink="/new" class="btn primary">+ Add Expense</a>
          </div>
        </div>
      </section>

      <!-- Budgets vs this month -->
      <section class="card">
        <div class="spread" style="margin-bottom:.5rem;">
          <h2 style="margin:0;">This Month vs Budget</h2>
          <small class="label">{{ visibleMonthLabel() }}</small>
        </div>

        <div class="stack" *ngIf="hasAnyBudget(); else noBudgets">
          <div *ngFor="let c of svc.categories">
            <ng-container *ngIf="budget(c) > 0">
              <div class="spread" style="margin-bottom:.25rem;">
                <div><span [class]="categoryClass(c)">{{ c }}</span></div>
                <small class="label">{{ monthlyTotals()[c] | currency }} / {{ budget(c) | currency }}</small>
              </div>
              <div class="progress" [class.over]="monthlyTotals()[c] > budget(c)">
                <div class="progress__bar"
                     [style.width.%]="pct(monthlyTotals()[c], budget(c))"></div>
              </div>
            </ng-container>
          </div>
        </div>

        <ng-template #noBudgets>
          <p class="label" style="margin:0;">
            No budgets set. <a routerLink="/budgets">Create budgets</a> to track monthly progress.
          </p>
        </ng-template>
      </section>

      <!-- Table -->
      <section class="table-wrap" *ngIf="filtered().length; else empty">
        <table class="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Amount</th>
              <th>Category</th>
              <th>Date</th>
              <th>Note</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let e of filtered()">
              <td>{{ e.title }}</td>
              <td>{{ e.amount | currency }}</td>
              <td><span [class]="categoryClass(e.category)">{{ e.category }}</span></td>
              <td>{{ e.date | date:'mediumDate' }}</td>
              <td>{{ e.note || '—' }}</td>
              <td style="white-space: nowrap;">
                <a [routerLink]="['/edit', e.id]" class="btn">Edit</a>
                <button class="btn danger" (click)="svc.remove(e.id)">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <ng-template #empty>
        <div class="card" style="text-align:center;">
          <p style="margin: .25rem 0 1rem;">No expenses yet.</p>
          <a routerLink="/new" class="btn primary">Add your first expense</a>
        </div>
      </ng-template>

    </div>
  `,
  styles: []
})
export class ExpenseListComponent {
  constructor(public svc: ExpenseService) {}

  categoryFilter = '';
  monthFilter = ''; // yyyy-mm

  // Filters for table/chart
  filtered = computed(() => {
    const list = this.svc.expenses();
    const cat = this.categoryFilter;
    const month = this.monthFilter;
    return list.filter(e => {
      const byCat = !cat || e.category === cat;
      const byMonth = !month || (e.date?.slice(0,7) === month);
      return byCat && byMonth;
    });
  });

  filteredTotal = computed(() =>
    this.filtered().reduce((sum, e) => sum + e.amount, 0)
  );

  // Category chip class
  categoryClass(cat: Expense['category']) { return `chip chip--${cat}`; }

  // ----- Monthly chart (based on filtered) -----
  monthly = computed<Monthly[]>(() => {
    const map = new Map<string, number>();
    for (const e of this.filtered()) {
      if (!e.date) continue;
      const key = e.date.slice(0, 7);
      map.set(key, (map.get(key) ?? 0) + e.amount);
    }
    const keys = Array.from(map.keys()).sort();
    return keys.map(k => ({
      key: k, label: this.formatMonth(k), total: map.get(k)!
    }));
  });
  monthlyMax = computed(() => Math.max(0, ...this.monthly().map(m => m.total)));
  heightPct(total: number) { const max = this.monthlyMax(); return max > 0 ? Math.round((total / max) * 100) : 0; }

  private formatMonth(ym: string) {
    const d = new Date(ym + '-01T00:00:00');
    return new Intl.DateTimeFormat('en', { month: 'short', year: '2-digit' }).format(d);
  }

  resetFilters() { this.categoryFilter = ''; this.monthFilter = ''; }

  // ----- Budgets vs visible month -----
  visibleMonthKey = computed(() => this.monthFilter || new Date().toISOString().slice(0,7));
  visibleMonthLabel = computed(() => this.formatMonth(this.visibleMonthKey()));
  monthlyTotals = computed(() => this.svc.monthTotalsByCategory(this.visibleMonthKey()));
  budget = (c: Expense['category']) => this.svc.getBudget(c);
  pct(total: number, budget: number) { return Math.min(100, Math.round((total / Math.max(1, budget)) * 100)); }
  hasAnyBudget() { return Object.values(this.svc.budgets()).some(v => (v || 0) > 0); }

  // ----- CSV -----
  exportCSV() {
    const csv = this.svc.toCSV();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'expenses.csv';
    document.body.appendChild(a); a.click();
    a.remove(); URL.revokeObjectURL(url);
  }

  importCSV(e: Event) {
    const input = e.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const rows = this.svc.fromCSV(text);
      if (!rows.length) { alert('No rows found in CSV.'); return; }
      this.svc.addMany(rows);
      alert(`Imported ${rows.length} rows.`);
      input.value = ''; // reset
    };
    reader.readAsText(file);
  }
}
