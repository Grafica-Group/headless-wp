/** The site's public routes, read by every e2e check. */
export const PAGES = ['/', '/about', '/menu', '/locations', '/private-events', '/contact'] as const;
export const LOCATIONS = ['/locations/cincinnati', '/locations/louisville', '/locations/madison', '/locations/huntington'] as const;
export const UTILITY = ['/search?q=trout', '/credits'] as const;
export const ALL = [...PAGES, ...LOCATIONS, ...UTILITY] as const;
/** gestion BU1 and the Design Reviewer Checklist breakpoints, each side of them. */
export const WIDTHS = [375, 390, 768, 769, 770, 991, 992, 1024, 1025, 1440] as const;
