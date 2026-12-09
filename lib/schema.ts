import type { Dish, Location } from './content/types';
import { SITE, schemaDay } from './site';

/** schema.org builders. Country as a two letter code, a logo made for it (gestion SV6). */

export const orgId = `${SITE.url}/#organization`;

export function organization() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': orgId,
    name: SITE.name,
    url: SITE.url,
    logo: `${SITE.url}/logo-schema.png`,
    email: SITE.email,
    address: { '@type': 'PostalAddress', addressCountry: 'US' },
  };
}

export function website() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    url: SITE.url,
    publisher: { '@id': orgId },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE.url}/search?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function restaurant(l: Location, imageUrl?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    '@id': `${SITE.url}/locations/${l.slug}#restaurant`,
    name: l.title,
    url: `${SITE.url}/locations/${l.slug}`,
    parentOrganization: { '@id': orgId },
    ...(imageUrl ? { image: imageUrl } : {}),
    telephone: `+1 ${l.phone}`,
    email: l.email,
    servesCuisine: l.cuisine,
    priceRange: l.priceRange,
    acceptsReservations: 'True',
    menu: `${SITE.url}/menu`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: l.street,
      addressLocality: l.city,
      addressRegion: l.region,
      postalCode: l.postalCode,
      addressCountry: 'US',
    },
    geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng },
    openingHoursSpecification: l.hours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.days.map(schemaDay),
      opens: h.opens,
      closes: h.closes,
    })),
  };
}

export function menu(dishes: Dish[]) {
  const sections = new Map<string, { name: string; order: number; items: Dish[] }>();
  for (const d of dishes) {
    const s = sections.get(d.section.slug) ?? { name: d.section.name, order: d.section.order, items: [] };
    s.items.push(d);
    sections.set(d.section.slug, s);
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    name: `${SITE.name} menu`,
    url: `${SITE.url}/menu`,
    inLanguage: 'en-US',
    hasMenuSection: [...sections.values()]
      .sort((a, b) => a.order - b.order)
      .map((s) => ({
        '@type': 'MenuSection',
        name: s.name,
        hasMenuItem: s.items.map((d) => ({
          '@type': 'MenuItem',
          name: d.title,
          description: d.description,
          offers: { '@type': 'Offer', price: d.price.toFixed(2), priceCurrency: 'USD' },
          ...(d.dietary.length
            ? {
                suitableForDiet: d.dietary
                  .map((t) => ({ vegan: 'VeganDiet', vegetarian: 'VegetarianDiet', 'gluten-free': 'GlutenFreeDiet' })[t])
                  .filter(Boolean)
                  .map((t) => `https://schema.org/${t}`),
              }
            : {}),
        })),
      })),
  };
}

export function breadcrumbs(trail: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...trail].map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.name,
      item: `${SITE.url}${t.path}`,
    })),
  };
}
