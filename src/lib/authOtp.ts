export function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.trim().split('@');
  if (!local || !domain) return '';
  const visibleLocal = local.length > 1 ? `${local[0]}•••••` : `${local}•••••`;
  return `${visibleLocal}@${domain}`;
}
