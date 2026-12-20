export const EXPENSE_CATEGORIES = [
  'food',
  'groceries',
  'transport',
  'travel',
  'accommodation',
  'utilities',
  'rent',
  'entertainment',
  'shopping',
  'healthcare',
  'subscriptions',
  'other',
];

export const GROUP_CATEGORIES = ['home', 'trip', 'food', 'utilities', 'event', 'other'];

export const SPLIT_TYPES = ['equal', 'exact', 'percentage', 'unequal'];

export const SETTLEMENT_METHODS = ['upi', 'cash', 'bank_transfer', 'card', 'other'];

export const AVATAR_COLORS = [
  '#10B981',
  '#0EA5E9',
  '#6366F1',
  '#F59E0B',
  '#EC4899',
  '#14B8A6',
  '#8B5CF6',
  '#0F766E',
];

export function pickAvatarColor(seed = '') {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
