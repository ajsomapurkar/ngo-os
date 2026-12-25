import { canViewAllCases } from '../src/auth/request-context';
import { requestHash } from '../src/common/idempotency';

describe('requestHash', () => {
  it('ignores key order', () => {
    expect(requestHash({ a: 1, b: { c: 2, d: 3 } })).toBe(requestHash({ b: { d: 3, c: 2 }, a: 1 }));
  });
  it('changes when a value changes', () => {
    expect(requestHash({ a: 1 })).not.toBe(requestHash({ a: 2 }));
  });
});

describe('canViewAllCases', () => {
  it('limits field workers to their own cases', () => {
    expect(canViewAllCases('field_worker')).toBe(false);
    expect(canViewAllCases('supervisor')).toBe(true);
    expect(canViewAllCases('org_admin')).toBe(true);
  });
});
