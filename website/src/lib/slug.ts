export const slug = (s: string): string => s.trim().toLowerCase().replace(/[\u064b-\u065f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
