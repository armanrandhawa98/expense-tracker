export interface Expense {
  id: string;
  title: string;
  amount: number; // positive number in your currency
  category: 'Food' | 'Transport' | 'Housing' | 'Utilities' | 'Health' | 'Entertainment' | 'Shopping' | 'Other';
  date: string;   // ISO yyyy-mm-dd (from <input type="date">)
  note?: string;
}
