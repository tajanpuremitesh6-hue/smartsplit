export const EXPENSE_CATEGORIES = [
  { value: 'food', label: 'Food & Dining', color: '#10B981', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  { value: 'groceries', label: 'Groceries', color: '#059669', bg: 'bg-emerald-50', text: 'text-emerald-800' },
  { value: 'transport', label: 'Transport', color: '#0EA5E9', bg: 'bg-sky-50', text: 'text-sky-700' },
  { value: 'travel', label: 'Travel', color: '#6366F1', bg: 'bg-indigo-50', text: 'text-indigo-700' },
  { value: 'accommodation', label: 'Stay & Hotels', color: '#8B5CF6', bg: 'bg-violet-50', text: 'text-violet-700' },
  { value: 'utilities', label: 'Utilities & Bills', color: '#F59E0B', bg: 'bg-amber-50', text: 'text-amber-700' },
  { value: 'rent', label: 'Rent & Housing', color: '#0F172A', bg: 'bg-slate-100', text: 'text-slate-700' },
  { value: 'entertainment', label: 'Entertainment', color: '#EC4899', bg: 'bg-pink-50', text: 'text-pink-700' },
  { value: 'shopping', label: 'Shopping', color: '#F43F5E', bg: 'bg-rose-50', text: 'text-rose-700' },
  { value: 'healthcare', label: 'Healthcare', color: '#14B8A6', bg: 'bg-teal-50', text: 'text-teal-700' },
  { value: 'subscriptions', label: 'Subscriptions', color: '#3B82F6', bg: 'bg-blue-50', text: 'text-blue-700' },
  { value: 'other', label: 'Other', color: '#64748B', bg: 'bg-slate-100', text: 'text-slate-600' },
];

export const CATEGORY_MAP = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.value, c])
);

export const GROUP_CATEGORIES = [
  { value: 'home', label: 'Home & Flatmates' },
  { value: 'trip', label: 'Trip & Travel' },
  { value: 'food', label: 'Dining & Hangouts' },
  { value: 'utilities', label: 'Bills & Utilities' },
  { value: 'event', label: 'Events & Parties' },
  { value: 'other', label: 'Other' },
];

export const SPLIT_TYPES = [
  { value: 'equal', label: 'Equal', short: 'Equal', description: 'Split evenly among selected members' },
  { value: 'exact', label: 'Exact Amount', short: 'Exact', description: 'Enter exact ₹ amounts per person' },
  { value: 'percentage', label: 'Percentage', short: '%', description: 'Split by percentages summing to 100%' },
  { value: 'unequal', label: 'Weighted Shares', short: 'Shares', description: 'Split proportionally by shares (e.g. 2:1:1)' },
];

export const SPLIT_TYPE_MAP = Object.fromEntries(
  SPLIT_TYPES.map((s) => [s.value, s])
);

export const SETTLEMENT_METHODS = [
  { value: 'upi', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'other', label: 'Other' },
];

export const SETTLEMENT_METHOD_MAP = Object.fromEntries(
  SETTLEMENT_METHODS.map((m) => [m.value, m.label])
);

export const CHART_COLORS = [
  '#10B981',
  '#0EA5E9',
  '#6366F1',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
  '#F43F5E',
  '#0F172A',
  '#3B82F6',
  '#64748B',
  '#059669',
];
