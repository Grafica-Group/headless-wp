import type { Location } from '@/lib/content/types';

/**
 * A drawn map in the brand's colours (checklist: H&L map with custom colours and pin; directions button at the
 * bottom). No tile service: a map key is a credential to provision per client, and none exists for a fictional one.
 */
export function MapCard({ location }: { location: Location }) {
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`;
  return (
    <figure className="map" style={{ margin: 0 }}>
      <svg viewBox="0 0 480 300" role="img" aria-label={`Drawn map of ${location.neighborhood}, ${location.city}, not to scale, with a pin on ${location.street}`}>
        <rect width="480" height="300" fill="#ece2d3" />
        <g stroke="#d6c8b5" strokeWidth="10" strokeLinecap="round">
          <path d="M-10 70H490M-10 150H490M60 -10V310M190 -10V310M330 -10V310M430 -10V310" />
        </g>
        <path d="M-20 250C80 210 140 280 240 240S400 190 500 225V320H-20Z" fill="#b9c7c4" />
        <path d="M-20 250C80 210 140 280 240 240S400 190 500 225" fill="none" stroke="#8fa5a1" strokeWidth="3" />
        <text x="372" y="275" fontFamily="Georgia, serif" fontSize="15" fill="#2f4a46" fontStyle="italic">Ohio River</text>
        <g transform="translate(260 128)">
          <ellipse cx="0" cy="36" rx="12" ry="4" fill="#201915" opacity="0.25" />
          <path d="M0 36C-14 18-20 8-20-2a20 20 0 0 1 40 0c0 10-6 20-20 38Z" fill="#9c3a12" />
          <circle cx="0" cy="-2" r="7.5" fill="#f6f0e7" />
        </g>
      </svg>
      <figcaption className="map__foot">
        <p>
          {location.street}
          <br />
          {location.city}, {location.region} {location.postalCode}
        </p>
        <a className="btn" href={directions} target="_blank" rel="noopener">
          Directions<span className="sr-only"> to {location.title} (opens a new tab)</span>
        </a>
      </figcaption>
    </figure>
  );
}
