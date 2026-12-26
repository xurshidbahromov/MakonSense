const CATEGORY_LABELS: Record<string, string> = {
  cafe: 'Kafe',
  pharmacy: 'Dorixona',
  supermarket: 'Supermarket',
  school: 'Ta’lim',
  retail: 'Chakana',
};

export function getCategoryLabelUz(category?: string): string {
  if (!category) return 'Biznes';
  return CATEGORY_LABELS[category.toLowerCase()] || category;
}
