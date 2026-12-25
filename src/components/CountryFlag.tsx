import React from 'react';
import { Globe } from 'lucide-react';

interface CountryFlagProps {
  country: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-4 h-3',
  md: 'w-5 h-3.5',
  lg: 'w-6 h-4',
};

function renderSingleFlag(name: string, className: string) {
  const key = name.trim().toLowerCase();

  if (key.includes('việt nam') || key.includes('vietnam')) {
    return (
      <svg viewBox="0 0 30 20" className={`${className} rounded-[2px] shrink-0 ring-1 ring-black/15`} aria-hidden="true">
        <rect width="30" height="20" fill="#DA251D" />
        <polygon
          points="15,4 16.47,8.53 21.23,8.53 17.38,11.33 18.85,15.86 15,13.06 11.15,15.86 12.62,11.33 8.77,8.53 13.53,8.53"
          fill="#FFCD00"
        />
      </svg>
    );
  }

  if (key.includes('campuchia') || key.includes('cambodia')) {
    return (
      <svg viewBox="0 0 30 20" className={`${className} rounded-[2px] shrink-0 ring-1 ring-black/15`} aria-hidden="true">
        <rect width="30" height="5" fill="#032EA1" />
        <rect y="5" width="30" height="10" fill="#E00025" />
        <rect y="15" width="30" height="5" fill="#032EA1" />
        {/* Biểu tượng Angkor Wat tối giản */}
        <path
          d="M9.5 13.5h11v-1.2h-1.1V10.4h-1.1V8.6l-.7-.8-.7.8v1.8h-.9V7.5L15 6l-1 1.5v2.9h-.9V8.6l-.7-.8-.7.8v1.8h-1.1v1.9H9.5v1.2z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (key.includes('singapore')) {
    return (
      <svg viewBox="0 0 30 20" className={`${className} rounded-[2px] shrink-0 ring-1 ring-black/15`} aria-hidden="true">
        <rect width="30" height="10" fill="#EF3340" />
        <rect y="10" width="30" height="10" fill="#FFFFFF" />
        <circle cx="6.2" cy="5" r="3" fill="#FFFFFF" />
        <circle cx="7.2" cy="5" r="2.55" fill="#EF3340" />
        <circle cx="8.9" cy="3.5" r="0.55" fill="#FFFFFF" />
        <circle cx="10.4" cy="4.4" r="0.55" fill="#FFFFFF" />
        <circle cx="9.9" cy="6.2" r="0.55" fill="#FFFFFF" />
        <circle cx="8.1" cy="6.2" r="0.55" fill="#FFFFFF" />
        <circle cx="7.6" cy="4.4" r="0.55" fill="#FFFFFF" />
      </svg>
    );
  }

  if (key.includes('hoa kỳ') || key.includes('usa') || key.includes('mỹ')) {
    return (
      <svg viewBox="0 0 30 20" className={`${className} rounded-[2px] shrink-0 ring-1 ring-black/15`} aria-hidden="true">
        <rect width="30" height="20" fill="#FFFFFF" />
        {[0, 2, 4, 6, 8, 10, 12].map((i) => (
          <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#B22234" />
        ))}
        <rect width="12.5" height={(7 * 20) / 13} fill="#3C3B6E" />
        {[2.2, 4.7, 7.2, 9.7].map((cx) =>
          [2.2, 5.2, 8.2].map((cy) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.55" fill="#FFFFFF" />
          ))
        )}
      </svg>
    );
  }

  if (key.includes('sri lanka')) {
    return (
      <svg viewBox="0 0 30 20" className={`${className} rounded-[2px] shrink-0 ring-1 ring-black/15`} aria-hidden="true">
        <rect width="30" height="20" fill="#FFBE29" />
        <rect x="1.5" y="1.5" width="4" height="17" fill="#00534E" />
        <rect x="5.5" y="1.5" width="4" height="17" fill="#EB7400" />
        <rect x="11" y="1.5" width="17.5" height="17" fill="#8D153A" />
        <rect x="16.5" y="6.2" width="6.5" height="7.6" rx="1.2" fill="#FFBE29" />
        <circle cx="19.8" cy="9.2" r="1.6" fill="#8D153A" />
      </svg>
    );
  }

  if (key.includes('philippines') || key.includes('phi-líp-pin')) {
    return (
      <svg viewBox="0 0 30 20" className={`${className} rounded-[2px] shrink-0 ring-1 ring-black/15`} aria-hidden="true">
        <rect width="30" height="10" fill="#0038A8" />
        <rect y="10" width="30" height="10" fill="#CE1126" />
        <polygon points="0,0 13,10 0,20" fill="#FFFFFF" />
        <circle cx="4.5" cy="10" r="2.1" fill="#FCD116" />
        <circle cx="1.8" cy="3.6" r="0.7" fill="#FCD116" />
        <circle cx="1.8" cy="16.4" r="0.7" fill="#FCD116" />
        <circle cx="10.2" cy="10" r="0.7" fill="#FCD116" />
      </svg>
    );
  }

  return <Globe className={`${className} text-[var(--text-muted)] shrink-0`} aria-hidden="true" />;
}

export const CountryFlag: React.FC<CountryFlagProps> = ({ country, size = 'md' }) => {
  const parts = country
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const className = SIZE_CLASSES[size];

  if (parts.length <= 1) {
    return renderSingleFlag(country, className);
  }

  return (
    <span className="inline-flex items-center gap-1 shrink-0">
      {parts.map((part) => (
        <span key={part} className="inline-flex items-center" title={part}>
          {renderSingleFlag(part, className)}
        </span>
      ))}
    </span>
  );
};
