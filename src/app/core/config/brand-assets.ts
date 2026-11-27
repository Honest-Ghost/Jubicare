/**
 * Bundled brand assets (public/brand). Used before sign-in (login) and as a fallback when the
 * partner config has no logo. After sign-in the backend's partner/sponsor logoUrl wins.
 */
export const BRAND_ASSETS = {
  sponsor: { name: 'New Holland Agriculture', logo: '/brand/new-holland.png' },
  partner: { name: 'Medihelp Foundation', logo: '/brand/medihelp.png' },
} as const;
