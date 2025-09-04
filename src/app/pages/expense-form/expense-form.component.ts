import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { ExpenseService } from '../../services/expense.service';

@Component({
  selector: 'app-expense-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="stack">
      <div class="spread">
        <h1 style="margin:0;">{{ isEdit ? 'Edit Expense' : 'Add Expense' }}</h1>
        <a routerLink="/" class="btn">Back</a>
      </div>

      <form class="card" [formGroup]="form" (ngSubmit)="save()">
        <div style="display:grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));">

          <div class="field">
            <label>Title</label>
            <input formControlName="title" placeholder="e.g. Groceries">
          </div>

          <div class="field">
            <label>Amount</label>
            <input type="number" formControlName="amount" step="0.01" min="0">
          </div>

          <div class="field">
            <label>Category</label>
            <select formControlName="category">
              <option *ngFor="let c of svc.categories" [value]="c">{{ c }}</option>
            </select>
          </div>

          <div class="field">
            <label>Date</label>
            <input type="date" formControlName="date">
          </div>

          <div class="field" style="grid-column: 1 / -1;">
            <label>Note</label>
            <textarea formControlName="note" rows="3" placeholder="Optional note"></textarea>
          </div>
        </div>

        <div class="spread" style="margin-top: .5rem;">
          <div></div>
          <div class="toolbar">
            <button type="button" class="btn" (click)="cancel()">Cancel</button>
            <button class="btn primary" [disabled]="form.invalid">{{ isEdit ? 'Update' : 'Create' }}</button>
          </div>
        </div>
      </form>
    </div>
  `,
  styles: []
})
export class ExpenseFormComponent implements OnInit {
  svc = inject(ExpenseService);
  fb = inject(FormBuilder);
  router = inject(Router);
  route = inject(ActivatedRoute);

  isEdit = false;
  editingId: string | null = null;

  form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(60)]],
    amount: [0, [Validators.required, Validators.min(0)]],
    category: [this.svc.categories[0], [Validators.required]],
    date: [new Date().toISOString().slice(0,10), [Validators.required]],
    note: [''],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      const existing = this.svc.getById(id);
      if (existing) {
        this.isEdit = true;
        this.editingId = id;
        this.form.patchValue(existing);
      } else {
        this.router.navigateByUrl('/');
      }
    }
  }

  save() {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const payload = {
      title: v.title!, amount: Number(v.amount),
      category: v.category!, date: v.date!, note: v.note || ''
    };
    if (this.isEdit && this.editingId) this.svc.update(this.editingId, payload);
    else this.svc.add(payload);
    this.router.navigateByUrl('/');
  }

  cancel() { this.router.navigateByUrl('/'); }
}
