import { Routes } from '@angular/router';
import { ExpenseListComponent } from './pages/expense-list/expense-list.component';
import { ExpenseFormComponent } from './pages/expense-form/expense-form.component';
import { BudgetsComponent } from './pages/budgets/budgets.component';

export const routes: Routes = [
  { path: '', component: ExpenseListComponent, title: 'Expenses' },
  { path: 'new', component: ExpenseFormComponent, title: 'Add Expense' },
  { path: 'edit/:id', component: ExpenseFormComponent, title: 'Edit Expense' },
  { path: 'budgets', component: BudgetsComponent, title: 'Budgets' },
  { path: '**', redirectTo: '' },
];
