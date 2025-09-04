import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ExpenseService } from '../../services/expense.service';

@Component({
  selector: 'app-budgets',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  template: `
    <div class="stack">
      <div class="spread">
        <h1 style="margin:0;">Monthly Budgets</h1>
        <a routerLink="/" class="btn">Back</a>
      </div>

      <form class="card" [formGroup]="form" (ngSubmit)="save()">
        <div style="display:grid; gap: .9rem; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));">
          <div class="field" *ngFor="let c of svc.categories">
            <label>{{ c }} (per month)</label>
            <input type="number" min="0" step="0.01" [formControlName]="c">
          </div>
        </div>

        <div class="spread" style="margin-top:.5rem;">
          <div></div>
          <div class="toolbar">
            <button class="btn primary" [disabled]="form.invalid">Save Budgets</button>
          </div>
        </div>
      </form>
    </div>
  `,
  styles: []
})
export class BudgetsComponent {
  svc = inject(ExpenseService);
  fb = inject(FormBuilder);

  form = this.fb.group({
    Food: [this.svc.getBudget('Food'), [Validators.min(0)]],
    Transport: [this.svc.getBudget('Transport'), [Validators.min(0)]],
    Housing: [this.svc.getBudget('Housing'), [Validators.min(0)]],
    Utilities: [this.svc.getBudget('Utilities'), [Validators.min(0)]],
    Health: [this.svc.getBudget('Health'), [Validators.min(0)]],
    Entertainment: [this.svc.getBudget('Entertainment'), [Validators.min(0)]],
    Shopping: [this.svc.getBudget('Shopping'), [Validators.min(0)]],
    Other: [this.svc.getBudget('Other'), [Validators.min(0)]],
  });

  save() {
    for (const c of this.svc.categories) {
      this.svc.setBudget(c, Number(this.form.get(c)!.value) || 0);
    }
    // keep it simple: remain on page; budgets auto-persist
    alert('Budgets saved.');
  }
}
