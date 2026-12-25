/**
 * White-label settings. Each NGO deployment sets these in apps/web/.env.local;
 * nothing in the UI hard-codes a product name, logo or colour.
 */
const HEX = /^#[0-9a-f]{6}$/i;

export const brand = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || 'NGO OS',
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE || 'Casework and verified impact for NGOs',
  /** Main colour as #RRGGBB; falls back to the default indigo. */
  color: HEX.test(process.env.NEXT_PUBLIC_BRAND_COLOR ?? '') ? process.env.NEXT_PUBLIC_BRAND_COLOR! : '',
  /** Optional logo image URL (square works best). */
  logoUrl: process.env.NEXT_PUBLIC_BRAND_LOGO_URL || '',
};

export const ROLE_LABEL: Record<string, string> = {
  field_worker: 'Field worker',
  supervisor: 'Supervisor',
  program_manager: 'Program manager',
  org_admin: 'NGO admin',
};
