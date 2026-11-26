import { escapeCsvCell, toCsv } from './csv';
import { paginate, sortRows } from './pagination';
import { matchRoute } from './route-match';

describe('csv (02 §7.2)', () => {
  it('escapes formula prefixes and quotes', () => {
    expect(escapeCsvCell('=cmd()')).toBe("'=cmd()");
    expect(escapeCsvCell('+1')).toBe("'+1");
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
  });
  it('writes BOM + header row', () => {
    const out = toCsv([{ header: 'Name', value: (r: { n: string }) => r.n }], [{ n: 'A' }]);
    expect(out.startsWith('﻿Name\r\nA')).toBe(true);
  });
});

describe('pagination', () => {
  it('slices and reports meta', () => {
    const page = paginate([1, 2, 3, 4, 5], { page: 2, pageSize: 2 });
    expect(page.data).toEqual([3, 4]);
    expect(page.meta).toEqual({ page: 2, pageSize: 2, total: 5, totalPages: 3 });
  });
  it('sorts deterministically with id tiebreaker', () => {
    const rows = [
      { id: 2, v: 'b' },
      { id: 1, v: 'b' },
      { id: 3, v: 'a' },
    ];
    expect(sortRows(rows, '-v', { v: (r) => r.v }, 'v').map((r) => r.id)).toEqual([2, 1, 3]);
  });
});

describe('route matching', () => {
  it('prefers literal segments over params', () => {
    expect(matchRoute('GET', '/patients/lookup')?.id).toBe('patientLookup');
    expect(matchRoute('GET', '/patients/1618001')?.id).toBe('patientDetail');
    expect(matchRoute('GET', '/staff/doctors/options')?.id).toBe('doctorOptions');
    expect(matchRoute('GET', '/master/options/villages')?.params).toEqual({ entity: 'villages' });
    expect(matchRoute('DELETE', '/patients/1')).toBeNull();
  });
});
