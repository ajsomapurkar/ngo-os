/**
 * Community posts must never identify the people an NGO serves.
 * This checker blocks the obvious leaks before a post can be sent. It is a safety net,
 * not a guarantee: admins still review posts before they are published.
 */
export type PrivacyIssueKind = 'case_code' | 'phone' | 'email' | 'id_number';

export interface PrivacyIssue {
  kind: PrivacyIssueKind;
  match: string;
  message: string;
}

const RULES: { kind: PrivacyIssueKind; pattern: RegExp; message: string }[] = [
  {
    kind: 'id_number',
    // 12-digit ID numbers written as 1234 5678 9012 or 123456789012
    pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    message: 'Remove ID numbers.',
  },
  {
    kind: 'case_code',
    pattern: /\b[A-Z]{2,4}-\d{3,6}\b/g,
    message: 'Remove case codes: they identify a beneficiary.',
  },
  {
    kind: 'phone',
    // Indian mobile numbers, with or without +91 / 0, spaced or not
    pattern: /(?:\+91[\s-]?|\b0|\b)[6-9]\d{4}[\s-]?\d{5}\b/g,
    message: 'Remove phone numbers.',
  },
  {
    kind: 'email',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    message: 'Remove email addresses.',
  },
];

export function findPrivacyIssues(text: string): PrivacyIssue[] {
  const issues: PrivacyIssue[] = [];
  const taken: [number, number][] = [];
  for (const rule of RULES) {
    for (const m of text.matchAll(rule.pattern)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      // An ID number also looks like a phone number: report each span once.
      if (taken.some(([s, e]) => start < e && end > s)) continue;
      taken.push([start, end]);
      issues.push({ kind: rule.kind, match: m[0], message: rule.message });
    }
  }
  return issues;
}
