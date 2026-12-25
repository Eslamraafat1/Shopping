import { expect, it } from 'vitest';
import ar from '../../messages/ar.json';
import en from '../../messages/en.json';

const flat = (o: object, prefix = ''): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v !== null ? flat(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
it('has the same message keys in both languages', () => { expect(flat(ar).sort()).toEqual(flat(en).sort()); });
