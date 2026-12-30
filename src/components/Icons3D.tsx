import React from 'react';

export interface Icon3DProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

export type Icon3DTone =
  | 'crimson'
  | 'dark-glass'
  | 'gold'
  | 'emerald'
  | 'sky'
  | 'rose'
  | 'slate';

export interface Icon3DBadgeProps {
  tone?: Icon3DTone;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  children: React.ReactNode;
}

const BADGE_SIZE_CLASS: Record<NonNullable<Icon3DBadgeProps['size']>, string> = {
  xs: 'w-6 h-6 rounded-[8px]',
  sm: 'w-7 h-7 rounded-[10px]',
  md: 'w-9 h-9 rounded-[12px]',
  lg: 'w-11 h-11 rounded-[14px]',
  xl: 'w-14 h-14 rounded-[18px]',
};

/**
 * Khung icon 3D bóng (squircle) với ánh sáng viền trên, độ sâu khối dưới và bóng màu mềm.
 */
export const Icon3DBadge: React.FC<Icon3DBadgeProps> = ({
  tone = 'dark-glass',
  size = 'md',
  className = '',
  children,
}) => {
  return (
    <span
      className={`icon-3d-badge icon-3d-badge--${tone} ${BADGE_SIZE_CLASS[size]} inline-flex items-center justify-center shrink-0 relative overflow-hidden ${className}`}
    >
      <span aria-hidden="true" className="icon-3d-badge-gloss" />
      <span className="relative z-10 inline-flex items-center justify-center">{children}</span>
    </span>
  );
};

/**
 * Tạo SVG 3D có độ nổi khối (layered volumetric vector) giữ nguyên kích thước & màu theo Tailwind className.
 */
function makeIcon(
  viewBox: string,
  body: React.ReactNode,
  defaultClass = 'w-4 h-4'
): React.FC<Icon3DProps> {
  const Component: React.FC<Icon3DProps> = ({ className, ...props }) => (
    <svg
      viewBox={viewBox}
      fill="none"
      aria-hidden="true"
      className={`icon-3d-glyph shrink-0 ${className ?? defaultClass}`}
      {...props}
    >
      {body}
    </svg>
  );
  return Component;
}

/* =====================================================================
   ICON 3D KHỐI NỔI (DUOTONE / VOLUMETRIC FILLED) — ĐẦY ĐỦ 67+ BIỂU TƯỢNG
   ===================================================================== */

/** Biểu tượng nhà 3D kiểu Dashboard trong ảnh mẫu */
export const Home3D = makeIcon(
  '0 0 24 24',
  <>
    <path
      d="M4.2 11.4L10.75 4.95a1.8 1.8 0 0 1 2.5 0l6.55 6.45a1.5 1.5 0 0 1 .45 1.07V18.6A2.4 2.4 0 0 1 17.85 21H6.15a2.4 2.4 0 0 1-2.4-2.4v-6.13c0-.4.16-.79.45-1.07Z"
      fill="currentColor"
      opacity="0.58"
    />
    <path
      d="M5.4 12.1L11.15 6.4a1.22 1.22 0 0 1 1.7 0l5.75 5.7c.25.25.4.59.4.95V18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4.95c0-.36.15-.7.4-.95Z"
      fill="currentColor"
    />
    <path
      d="M9.6 20v-4.2A1.4 1.4 0 0 1 11 14.4h2a1.4 1.4 0 0 1 1.4 1.4V20H9.6Z"
      fill="white"
      opacity="0.34"
    />
  </>
);

export const LayoutGrid = makeIcon(
  '0 0 24 24',
  <>
    <rect x="3" y="3" width="8.2" height="8.2" rx="2.6" fill="currentColor" />
    <rect x="3" y="3" width="8.2" height="4" rx="2" fill="white" opacity="0.28" />
    <rect x="12.8" y="3" width="8.2" height="8.2" rx="2.6" fill="currentColor" opacity="0.62" />
    <rect x="3" y="12.8" width="8.2" height="8.2" rx="2.6" fill="currentColor" opacity="0.62" />
    <rect x="12.8" y="12.8" width="8.2" height="8.2" rx="2.6" fill="currentColor" />
    <rect x="12.8" y="12.8" width="8.2" height="3.8" rx="1.9" fill="white" opacity="0.26" />
  </>
);

export const Search = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="10.7" cy="10.7" r="7.2" fill="currentColor" opacity="0.35" />
    <circle cx="10.7" cy="10.7" r="5" fill="currentColor" opacity="0.88" />
    <ellipse cx="9.1" cy="8.7" rx="2" ry="1.2" transform="rotate(-32 9.1 8.7)" fill="white" opacity="0.45" />
    <path d="M16.1 16.1l4.3 4.3" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M15.8 15.8l4.1 4.1" stroke="white" strokeOpacity="0.25" strokeWidth="1.1" strokeLinecap="round" />
  </>
);

export const UserCheck = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="9.6" cy="7.4" r="4.1" fill="currentColor" />
    <ellipse cx="8.6" cy="6" rx="1.6" ry="0.9" fill="white" opacity="0.35" />
    <path
      d="M2.6 18.6c0-3.2 3.1-5.6 7-5.6s7 2.4 7 5.6v.4a2 2 0 0 1-2 2H4.6a2 2 0 0 1-2-2v-.4Z"
      fill="currentColor"
      opacity="0.7"
    />
    <circle cx="18.2" cy="16.2" r="4.1" fill="currentColor" />
    <path d="M16.4 16.3l1.25 1.3 2.55-2.6" stroke="white" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const Users = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="16.6" cy="8.5" r="3.2" fill="currentColor" opacity="0.52" />
    <path d="M14.2 14.3c.7-.3 1.5-.5 2.4-.5 2.9 0 5.1 1.8 5.1 4.2v.6a1.4 1.4 0 0 1-1.4 1.4h-3.6v-2.1c0-1.4-.9-2.8-2.5-3.6Z" fill="currentColor" opacity="0.48" />
    <circle cx="9.2" cy="7.8" r="4" fill="currentColor" />
    <ellipse cx="8.2" cy="6.4" rx="1.4" ry="0.85" fill="white" opacity="0.36" />
    <path d="M2.4 18.6c0-3 3-5.3 6.8-5.3s6.8 2.3 6.8 5.3v.4a1.8 1.8 0 0 1-1.8 1.8H4.2a1.8 1.8 0 0 1-1.8-1.8v-.4Z" fill="currentColor" opacity="0.88" />
  </>
);

export const Database = makeIcon(
  '0 0 24 24',
  <>
    <path d="M4 13.8v3.7c0 2.04 3.58 3.7 8 3.7s8-1.66 8-3.7v-3.7c-1.7 1.33-4.65 2.1-8 2.1s-6.3-.77-8-2.1Z" fill="currentColor" opacity="0.55" />
    <path d="M4 8.7v3.7c0 2.04 3.58 3.7 8 3.7s8-1.66 8-3.7V8.7c-1.7 1.33-4.65 2.1-8 2.1S5.7 10.03 4 8.7Z" fill="currentColor" opacity="0.78" />
    <ellipse cx="12" cy="6.7" rx="8" ry="3.7" fill="currentColor" />
    <ellipse cx="10.4" cy="5.6" rx="4.2" ry="1.35" fill="white" opacity="0.34" />
  </>
);

export const ArrowLeftRight = makeIcon(
  '0 0 24 24',
  <>
    <rect x="2.4" y="4.2" width="19.2" height="7" rx="3.5" fill="currentColor" opacity="0.22" />
    <rect x="2.4" y="12.8" width="19.2" height="7" rx="3.5" fill="currentColor" opacity="0.22" />
    <path d="M4.6 7.7h12.8l-2.6-2.5a1.25 1.25 0 0 1 1.77-1.77l4.7 4.7a1.25 1.25 0 0 1 0 1.77l-4.7 4.7a1.25 1.25 0 0 1-1.77-1.77l2.6-2.5H4.6a1.3 1.3 0 1 1 0-2.6Z" fill="currentColor" opacity="0.92" />
    <path d="M19.4 16.3H6.6l2.6 2.5a1.25 1.25 0 1 1-1.77 1.77l-4.7-4.7a1.25 1.25 0 0 1 0-1.77l4.7-4.7a1.25 1.25 0 0 1 1.77 1.77l-2.6 2.5h12.8a1.3 1.3 0 0 1 0 2.6Z" fill="currentColor" opacity="0.62" />
  </>
);

export const Clapperboard = makeIcon(
  '0 0 24 24',
  <>
    <rect x="3" y="9.2" width="18" height="11.3" rx="2.8" fill="currentColor" opacity="0.88" />
    <path d="M3 10.6h18v2.2H3z" fill="white" opacity="0.22" />
    <path d="M4 5.2l14.7-2.4a1.6 1.6 0 0 1 1.84 1.32l.65 3.9L3.4 10.95l-.66-3.92A1.6 1.6 0 0 1 4 5.2Z" fill="currentColor" opacity="0.62" />
    <path d="M6.4 4.8l2.5 3.8M11.6 4l2.5 3.8M16.8 3.1l2.2 3.4" stroke="white" strokeOpacity="0.45" strokeWidth="1.9" strokeLinecap="round" />
    <polygon points="10.4,12.7 15.6,15.3 10.4,17.9" fill="white" opacity="0.82" />
  </>
);

export const History = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="12.5" cy="12" r="8.2" fill="currentColor" opacity="0.34" />
    <path d="M12.5 4.2a7.8 7.8 0 1 1-7.54 9.75 1.3 1.3 0 1 1 2.52-.64A5.2 5.2 0 1 0 8.8 8.3l1.65 1.65H4.8V4.3l2.15 2.15A7.76 7.76 0 0 1 12.5 4.2Z" fill="currentColor" />
    <path d="M12.4 8.2v4.2l2.9 1.7" stroke="white" strokeOpacity="0.92" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const SlidersHorizontal = makeIcon(
  '0 0 24 24',
  <>
    <rect x="2.5" y="4.5" width="19" height="3.2" rx="1.6" fill="currentColor" opacity="0.35" />
    <rect x="2.5" y="10.4" width="19" height="3.2" rx="1.6" fill="currentColor" opacity="0.35" />
    <rect x="2.5" y="16.3" width="19" height="3.2" rx="1.6" fill="currentColor" opacity="0.35" />
    <circle cx="15.2" cy="6.1" r="3.1" fill="currentColor" />
    <circle cx="14.4" cy="5.2" r="1" fill="white" opacity="0.45" />
    <circle cx="8.2" cy="12" r="3.1" fill="currentColor" />
    <circle cx="7.4" cy="11.1" r="1" fill="white" opacity="0.45" />
    <circle cx="16.2" cy="17.9" r="3.1" fill="currentColor" />
    <circle cx="15.4" cy="17" r="1" fill="white" opacity="0.45" />
  </>
);

export const ShieldCheck = makeIcon(
  '0 0 24 24',
  <>
    <path d="M12 2.4l7.8 2.95c.56.21.93.75.93 1.35v5.35c0 4.65-3.15 8.15-8.18 9.73a1.75 1.75 0 0 1-1.1 0C6.42 20.2 3.27 16.7 3.27 12.05V6.7c0-.6.37-1.14.93-1.35L12 2.4Z" fill="currentColor" />
    <path d="M12 3.8v16.5c3.92-1.36 6.8-4.3 6.8-8.25V7.15L12 4.55V3.8Z" fill="white" opacity="0.2" />
    <path d="M8.5 12.2l2.4 2.45 4.9-5" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const ShieldAlert = makeIcon(
  '0 0 24 24',
  <>
    <path d="M12 2.4l7.8 2.95c.56.21.93.75.93 1.35v5.35c0 4.65-3.15 8.15-8.18 9.73a1.75 1.75 0 0 1-1.1 0C6.42 20.2 3.27 16.7 3.27 12.05V6.7c0-.6.37-1.14.93-1.35L12 2.4Z" fill="currentColor" />
    <path d="M12 3.8v16.5c3.92-1.36 6.8-4.3 6.8-8.25V7.15L12 4.55V3.8Z" fill="white" opacity="0.18" />
    <rect x="10.8" y="7.5" width="2.4" height="5.8" rx="1.2" fill="white" />
    <circle cx="12" cy="15.8" r="1.4" fill="white" />
  </>
);

export const OctagonAlert = makeIcon(
  '0 0 24 24',
  <>
    <path d="M7.85 2.5h8.3l5.35 5.35v8.3l-5.35 5.35h-8.3L2.5 16.15v-8.3L7.85 2.5Z" fill="currentColor" />
    <path d="M8.4 4.1h7.2l4.3 4.3v4L4.1 12.4v-4L8.4 4.1Z" fill="white" opacity="0.2" />
    <rect x="10.75" y="6.8" width="2.5" height="6.2" rx="1.25" fill="white" />
    <circle cx="12" cy="15.8" r="1.45" fill="white" />
  </>
);

export const AlertTriangle = makeIcon(
  '0 0 24 24',
  <>
    <path d="M10.42 3.65a1.82 1.82 0 0 1 3.16 0l7.95 14A1.82 1.82 0 0 1 19.95 20.4H4.05a1.82 1.82 0 0 1-1.58-2.75l7.95-14Z" fill="currentColor" />
    <path d="M12 4.4l7.2 12.7H12V4.4Z" fill="white" opacity="0.18" />
    <rect x="10.8" y="8.4" width="2.4" height="5.6" rx="1.2" fill="white" />
    <circle cx="12" cy="16.6" r="1.35" fill="white" />
  </>
);

export const AlertCircle = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="12" cy="12" r="9.4" fill="currentColor" />
    <ellipse cx="9.6" cy="7.5" rx="4.4" ry="2.2" transform="rotate(-18 9.6 7.5)" fill="white" opacity="0.24" />
    <rect x="10.75" y="6.9" width="2.5" height="6.1" rx="1.25" fill="white" />
    <circle cx="12" cy="15.8" r="1.45" fill="white" />
  </>
);

export const CheckCircle2 = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="12" cy="12" r="9.4" fill="currentColor" />
    <ellipse cx="9.6" cy="7.4" rx="4.4" ry="2.2" transform="rotate(-18 9.6 7.4)" fill="white" opacity="0.25" />
    <path d="M8.1 12.2l2.65 2.7L16.2 9.4" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const Info = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="12" cy="12" r="9.4" fill="currentColor" />
    <ellipse cx="9.6" cy="7.4" rx="4.4" ry="2.2" transform="rotate(-18 9.6 7.4)" fill="white" opacity="0.25" />
    <circle cx="12" cy="7.8" r="1.45" fill="white" />
    <rect x="10.75" y="10.8" width="2.5" height="6.1" rx="1.25" fill="white" />
  </>
);

export const Check = makeIcon(
  '0 0 24 24',
  <>
    <path d="M4.6 12.7l4.6 4.7L19.4 7.1" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.6 12.1l4.6 4.7L19.4 6.5" stroke="white" strokeOpacity="0.25" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const X = makeIcon(
  '0 0 24 24',
  <>
    <path d="M6.2 6.2l11.6 11.6M17.8 6.2L6.2 17.8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M6.2 5.6l11.6 11.6M17.8 5.6L6.2 17.2" stroke="white" strokeOpacity="0.22" strokeWidth="1" strokeLinecap="round" />
  </>
);

export const TrendingUp = makeIcon(
  '0 0 24 24',
  <>
    <rect x="2.5" y="14.5" width="4" height="6.5" rx="1.4" fill="currentColor" opacity="0.4" />
    <rect x="8.2" y="11.5" width="4" height="9.5" rx="1.4" fill="currentColor" opacity="0.6" />
    <rect x="14" y="8" width="4" height="13" rx="1.4" fill="currentColor" opacity="0.82" />
    <path d="M3.2 13.5l5.4-5.2 4 3.5 7.2-6.8" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15.4 4.8h5.2V10" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const TrendingDown = makeIcon(
  '0 0 24 24',
  <>
    <rect x="2.5" y="5" width="4" height="12" rx="1.4" fill="currentColor" opacity="0.38" />
    <rect x="8.2" y="8.5" width="4" height="10" rx="1.4" fill="currentColor" opacity="0.58" />
    <rect x="14" y="12.5" width="4" height="8" rx="1.4" fill="currentColor" opacity="0.8" />
    <path d="M3.2 7.5l5.4 5.2 4-3.5 7.2 6.8" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15.4 16.2h5.2V11" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const Zap = makeIcon(
  '0 0 24 24',
  <>
    <path d="M13.6 2.2L4.6 13.1a.9.9 0 0 0 .7 1.47h5.35l-1.1 7.23a.9.9 0 0 0 1.6.7L19.4 10.9a.9.9 0 0 0-.7-1.47h-5.35l1.1-7.23a.9.9 0 0 0-1.6-.7Z" fill="currentColor" />
    <path d="M12.7 4.4l-6.4 8.2h4.9l1.5-8.2Z" fill="white" opacity="0.28" />
  </>
);

export const Sparkles = makeIcon(
  '0 0 24 24',
  <>
    <path d="M10.4 3l1.75 4.85L17 9.6l-4.85 1.75L10.4 16.2l-1.75-4.85L3.8 9.6l4.85-1.75L10.4 3Z" fill="currentColor" />
    <path d="M10.4 5.4l1.1 3.1 3.1 1.1-3.1 1.1-1.1 3.1V5.4Z" fill="white" opacity="0.28" />
    <path d="M18.2 13.4l.95 2.55 2.55.95-2.55.95-.95 2.55-.95-2.55-2.55-.95 2.55-.95.95-2.55Z" fill="currentColor" opacity="0.72" />
    <circle cx="5.2" cy="18.2" r="1.5" fill="currentColor" opacity="0.55" />
  </>
);

export const Lock = makeIcon(
  '0 0 24 24',
  <>
    <path d="M7.6 10V7.5a4.4 4.4 0 0 1 8.8 0V10" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" opacity="0.75" />
    <rect x="4" y="10" width="16" height="11.2" rx="3.4" fill="currentColor" />
    <rect x="4.5" y="10.4" width="15" height="4.4" rx="2.4" fill="white" opacity="0.22" />
    <circle cx="12" cy="14.9" r="1.7" fill="white" opacity="0.92" />
    <rect x="11.25" y="15.7" width="1.5" height="2.8" rx="0.75" fill="white" opacity="0.92" />
  </>
);

export const KeyRound = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="8.2" cy="12" r="5.5" fill="currentColor" />
    <ellipse cx="7.1" cy="9.7" rx="2.2" ry="1.15" fill="white" opacity="0.32" />
    <circle cx="7.6" cy="12" r="2" fill="white" opacity="0.88" />
    <path d="M12.6 10.6h8.2a1.4 1.4 0 0 1 0 2.8h-1.4v2a1.2 1.2 0 0 1-2.4 0v-2h-1.3v1.5a1.2 1.2 0 0 1-2.4 0v-1.5h-.7v-2.8Z" fill="currentColor" opacity="0.84" />
  </>
);

export const Eye = makeIcon(
  '0 0 24 24',
  <>
    <path d="M2.2 12c1.85-4.3 5.5-7 9.8-7s7.95 2.7 9.8 7c-1.85 4.3-5.5 7-9.8 7s-7.95-2.7-9.8-7Z" fill="currentColor" opacity="0.36" />
    <path d="M3.8 12c1.6-3.3 4.65-5.35 8.2-5.35S18.6 8.7 20.2 12c-1.6 3.3-4.65 5.35-8.2 5.35S5.4 15.3 3.8 12Z" fill="currentColor" opacity="0.65" />
    <circle cx="12" cy="12" r="3.6" fill="currentColor" />
    <circle cx="13.2" cy="10.7" r="1.2" fill="white" opacity="0.85" />
  </>
);

export const EyeOff = makeIcon(
  '0 0 24 24',
  <>
    <path d="M2.2 12c1.85-4.3 5.5-7 9.8-7s7.95 2.7 9.8 7c-1.85 4.3-5.5 7-9.8 7s-7.95-2.7-9.8-7Z" fill="currentColor" opacity="0.34" />
    <circle cx="12" cy="12" r="3.3" fill="currentColor" opacity="0.68" />
    <path d="M4.2 4.2l15.6 15.6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M4.2 3.5l15.6 15.6" stroke="white" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round" />
  </>
);

export const Globe = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="12" cy="12" r="9.4" fill="currentColor" opacity="0.85" />
    <ellipse cx="9.6" cy="7.8" rx="4.4" ry="2.2" transform="rotate(-18 9.6 7.8)" fill="white" opacity="0.28" />
    <ellipse cx="12" cy="12" rx="4.2" ry="9" stroke="white" strokeOpacity="0.52" strokeWidth="1.5" />
    <path d="M3 12h18M4.6 8.2h14.8M4.6 15.8h14.8" stroke="white" strokeOpacity="0.45" strokeWidth="1.35" />
  </>
);

export const Clock = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="12" cy="12" r="9.4" fill="currentColor" />
    <ellipse cx="9.6" cy="7.5" rx="4.2" ry="2.1" transform="rotate(-18 9.6 7.5)" fill="white" opacity="0.26" />
    <path d="M12 6.8v5.5l3.6 2.1" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const Sun = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="12" cy="12" r="5.1" fill="currentColor" />
    <ellipse cx="10.7" cy="10.4" rx="2" ry="1.1" fill="white" opacity="0.42" />
    <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.78">
      <path d="M12 2.4v2.3M12 19.3v2.3M2.4 12h2.3M19.3 12h2.3M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" />
    </g>
  </>
);

export const Moon = makeIcon(
  '0 0 24 24',
  <>
    <path d="M20.4 14.3A8.5 8.5 0 0 1 9.7 3.6a8.8 8.8 0 1 0 10.7 10.7Z" fill="currentColor" />
    <path d="M9.6 5.2a7.1 7.1 0 0 0-3 6.2 7.2 7.2 0 0 0 7.2 7.2c1.8 0 3.4-.65 4.7-1.7-4.5.2-8.4-3.3-8.9-8.1-.1-.9-.1-2.2 0-3.6Z" fill="white" opacity="0.2" />
    <circle cx="17.8" cy="6.2" r="1.4" fill="currentColor" opacity="0.72" />
    <circle cx="19.8" cy="9.4" r="0.9" fill="currentColor" opacity="0.52" />
  </>
);

export const Download = makeIcon(
  '0 0 24 24',
  <>
    <rect x="3" y="14.5" width="18" height="6.2" rx="2.6" fill="currentColor" opacity="0.48" />
    <path d="M10.4 3.4h3.2v7.2h2.8a.9.9 0 0 1 .65 1.52l-4.4 4.55a.9.9 0 0 1-1.3 0l-4.4-4.55a.9.9 0 0 1 .65-1.52h2.8V3.4Z" fill="currentColor" />
    <rect x="10.8" y="4.1" width="1.1" height="6.5" rx="0.55" fill="white" opacity="0.34" />
  </>
);

export const Upload = makeIcon(
  '0 0 24 24',
  <>
    <rect x="3" y="14.5" width="18" height="6.2" rx="2.6" fill="currentColor" opacity="0.48" />
    <path d="M13.6 15.6h-3.2V8.4H7.6a.9.9 0 0 1-.65-1.52l4.4-4.55a.9.9 0 0 1 1.3 0l4.4 4.55a.9.9 0 0 1-.65 1.52h-2.8v7.2Z" fill="currentColor" />
    <rect x="10.8" y="8" width="1.1" height="6.5" rx="0.55" fill="white" opacity="0.34" />
  </>
);

export const Trash2 = makeIcon(
  '0 0 24 24',
  <>
    <path d="M5.4 8.2h13.2l-1 11.4A2.4 2.4 0 0 1 15.2 21.8H8.8a2.4 2.4 0 0 1-2.4-2.2L5.4 8.2Z" fill="currentColor" opacity="0.88" />
    <rect x="3.5" y="4.8" width="17" height="2.8" rx="1.4" fill="currentColor" />
    <path d="M9 4.8v-1a1.6 1.6 0 0 1 1.6-1.6h2.8A1.6 1.6 0 0 1 15 3.8v1" stroke="currentColor" strokeWidth="2.1" opacity="0.72" />
    <path d="M9.8 11.6v6.2M14.2 11.6v6.2" stroke="white" strokeOpacity="0.65" strokeWidth="1.9" strokeLinecap="round" />
  </>
);

export const Copy = makeIcon(
  '0 0 24 24',
  <>
    <rect x="8.2" y="3" width="12.2" height="13.2" rx="3" fill="currentColor" opacity="0.46" />
    <rect x="3.6" y="7.8" width="12.2" height="13.2" rx="3" fill="currentColor" />
    <rect x="3.8" y="8" width="11.8" height="4.4" rx="2.4" fill="white" opacity="0.26" />
  </>
);

export const Plus = makeIcon(
  '0 0 24 24',
  <>
    <rect x="4" y="10.2" width="16" height="3.6" rx="1.8" fill="currentColor" opacity="0.78" />
    <rect x="10.2" y="4" width="3.6" height="16" rx="1.8" fill="currentColor" />
    <rect x="10.7" y="4.5" width="1.2" height="10" rx="0.6" fill="white" opacity="0.34" />
  </>
);

export const Save = makeIcon(
  '0 0 24 24',
  <>
    <path d="M4.2 5.4A2.4 2.4 0 0 1 6.6 3h9.8l4.4 4.4V18.6a2.4 2.4 0 0 1-2.4 2.4H6.6a2.4 2.4 0 0 1-2.4-2.4V5.4Z" fill="currentColor" />
    <rect x="7.4" y="3.6" width="7.8" height="5.2" rx="1.2" fill="white" opacity="0.78" />
    <rect x="6.8" y="12.6" width="10.4" height="6.8" rx="1.6" fill="white" opacity="0.28" />
  </>
);

export const RefreshCw = makeIcon(
  '0 0 24 24',
  <>
    <path d="M4.6 12A7.4 7.4 0 0 1 17.5 7.1l1.9-1.9v5.6h-5.6l1.9-1.9A4.8 4.8 0 0 0 7.2 12a1.3 1.3 0 1 1-2.6 0Z" fill="currentColor" />
    <path d="M19.4 12a7.4 7.4 0 0 1-12.9 4.9l-1.9 1.9v-5.6h5.6l-1.9 1.9A4.8 4.8 0 0 0 16.8 12a1.3 1.3 0 1 1 2.6 0Z" fill="currentColor" opacity="0.68" />
  </>
);

export const RotateCcw = makeIcon(
  '0 0 24 24',
  <>
    <path d="M12.2 4.3a7.7 7.7 0 1 1-7.44 9.65 1.35 1.35 0 0 1 2.62-.67 5 5 0 1 0 1.4-4.82l1.8 1.8H4.6V4.28l2.15 2.15a7.66 7.66 0 0 1 5.45-2.13Z" fill="currentColor" />
    <circle cx="12.2" cy="12" r="2.2" fill="currentColor" opacity="0.34" />
  </>
);

export const Link2 = makeIcon(
  '0 0 24 24',
  <>
    <path d="M10.2 16.5H7.6a4.5 4.5 0 0 1 0-9h2.6a1.4 1.4 0 1 1 0 2.8H7.6a1.7 1.7 0 0 0 0 3.4h2.6a1.4 1.4 0 1 1 0 2.8Z" fill="currentColor" />
    <path d="M13.8 16.5h2.6a4.5 4.5 0 0 0 0-9h-2.6a1.4 1.4 0 1 0 0 2.8h2.6a1.7 1.7 0 0 1 0 3.4h-2.6a1.4 1.4 0 1 0 0 2.8Z" fill="currentColor" opacity="0.72" />
    <rect x="8.2" y="10.6" width="7.6" height="2.8" rx="1.4" fill="currentColor" opacity="0.92" />
  </>
);

export const ExternalLink = makeIcon(
  '0 0 24 24',
  <>
    <path d="M6.4 5.4h5.1v2.6H7.2a1.2 1.2 0 0 0-1.2 1.2v7.6a1.2 1.2 0 0 0 1.2 1.2h7.6a1.2 1.2 0 0 0 1.2-1.2v-4.3h2.6v5.1A3 3 0 0 1 15.6 20.6H6.4a3 3 0 0 1-3-3V8.4a3 3 0 0 1 3-3Z" fill="currentColor" opacity="0.62" />
    <path d="M14.2 3.4h6.4v6.4h-2.5V7.6l-6.1 6.1a1.3 1.3 0 1 1-1.84-1.84l6.1-6.1h-2.06V3.4Z" fill="currentColor" />
  </>
);

export const ArrowRight = makeIcon(
  '0 0 24 24',
  <>
    <rect x="3" y="10.2" width="13.5" height="3.6" rx="1.8" fill="currentColor" opacity="0.72" />
    <path d="M13.2 5.4l6.8 6.6-6.8 6.6a1.4 1.4 0 0 1-2-2l4.8-4.6-4.8-4.6a1.4 1.4 0 0 1 2-2Z" fill="currentColor" />
  </>
);

export const ArrowLeft = makeIcon(
  '0 0 24 24',
  <>
    <rect x="7.5" y="10.2" width="13.5" height="3.6" rx="1.8" fill="currentColor" opacity="0.72" />
    <path d="M10.8 5.4L4 12l6.8 6.6a1.4 1.4 0 0 0 2-2L8 12l4.8-4.6a1.4 1.4 0 0 0-2-2Z" fill="currentColor" />
  </>
);

export const ArrowUp = makeIcon(
  '0 0 24 24',
  <>
    <rect x="10.2" y="7.5" width="3.6" height="13.5" rx="1.8" fill="currentColor" opacity="0.72" />
    <path d="M5.4 10.8L12 4l6.6 6.8a1.4 1.4 0 0 1-2 2L12 8l-4.6 4.8a1.4 1.4 0 0 1-2-2Z" fill="currentColor" />
  </>
);

export const ArrowDown = makeIcon(
  '0 0 24 24',
  <>
    <rect x="10.2" y="3" width="3.6" height="13.5" rx="1.8" fill="currentColor" opacity="0.72" />
    <path d="M5.4 13.2L12 20l6.6-6.8a1.4 1.4 0 0 0-2-2L12 16l-4.6-4.8a1.4 1.4 0 0 0-2 2Z" fill="currentColor" />
  </>
);

export const ArrowUpDown = makeIcon(
  '0 0 24 24',
  <>
    <path d="M8.5 4L4.2 8.4h2.9v8.4h2.8V8.4h2.9L8.5 4Z" fill="currentColor" />
    <path d="M15.5 20l4.3-4.4h-2.9V7.2h-2.8v8.4h-2.9L15.5 20Z" fill="currentColor" opacity="0.62" />
  </>
);

export const ChevronRight = makeIcon(
  '0 0 24 24',
  <>
    <path d="M9.1 5.6l6.4 6.4-6.4 6.4" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const ChevronLeft = makeIcon(
  '0 0 24 24',
  <>
    <path d="M14.9 5.6L8.5 12l6.4 6.4" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const Grid3x3 = makeIcon(
  '0 0 24 24',
  <>
    <rect x="3" y="3" width="5" height="5" rx="1.6" fill="currentColor" />
    <rect x="9.5" y="3" width="5" height="5" rx="1.6" fill="currentColor" opacity="0.65" />
    <rect x="16" y="3" width="5" height="5" rx="1.6" fill="currentColor" />
    <rect x="3" y="9.5" width="5" height="5" rx="1.6" fill="currentColor" opacity="0.65" />
    <rect x="9.5" y="9.5" width="5" height="5" rx="1.6" fill="currentColor" />
    <rect x="16" y="9.5" width="5" height="5" rx="1.6" fill="currentColor" opacity="0.65" />
    <rect x="3" y="16" width="5" height="5" rx="1.6" fill="currentColor" />
    <rect x="9.5" y="16" width="5" height="5" rx="1.6" fill="currentColor" opacity="0.65" />
    <rect x="16" y="16" width="5" height="5" rx="1.6" fill="currentColor" />
  </>
);

export const BookOpenCheck = makeIcon(
  '0 0 24 24',
  <>
    <path d="M2.6 6.2c0-1.2 1-2.2 2.2-2.2h3.4c1.6 0 3 .7 3.8 1.9V20c-.8-1-2.1-1.6-3.6-1.6H4.8a2.2 2.2 0 0 1-2.2-2.2v-10Z" fill="currentColor" opacity="0.72" />
    <path d="M21.4 6.2c0-1.2-1-2.2-2.2-2.2h-3.4c-1.6 0-3 .7-3.8 1.9V20c.8-1 2.1-1.6 3.6-1.6h3.6a2.2 2.2 0 0 0 2.2-2.2v-10Z" fill="currentColor" />
    <circle cx="17.8" cy="17.4" r="3.8" fill="currentColor" />
    <path d="M16.1 17.5l1.15 1.15 2.35-2.35" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const Layers = makeIcon(
  '0 0 24 24',
  <>
    <path d="M12 15.8l8.8-4.1c.6-.28.6-1.12 0-1.4l-.8-.37-8 3.74-8-3.74-.8.37c-.6.28-.6 1.12 0 1.4L12 15.8Z" fill="currentColor" opacity="0.65" />
    <path d="M12 20.2l8.8-4.1c.6-.28.6-1.12 0-1.4l-.8-.37-8 3.74-8-3.74-.8.37c-.6.28-.6 1.12 0 1.4L12 20.2Z" fill="currentColor" opacity="0.45" />
    <path d="M11.35 3.6L3.2 7.4c-.6.28-.6 1.12 0 1.4l8.15 3.8a1.5 1.5 0 0 0 1.3 0l8.15-3.8c.6-.28.6-1.12 0-1.4L12.65 3.6a1.5 1.5 0 0 0-1.3 0Z" fill="currentColor" />
    <path d="M12 4.4L6.2 7.1 12 9.8l5.8-2.7L12 4.4Z" fill="white" opacity="0.28" />
  </>
);

export const PanelLeftClose = makeIcon(
  '0 0 24 24',
  <>
    <rect x="3" y="3.8" width="18" height="16.4" rx="3.4" fill="currentColor" opacity="0.34" />
    <rect x="3" y="3.8" width="6.2" height="16.4" rx="2.8" fill="currentColor" opacity="0.92" />
    <path d="M16.2 9.2L13.2 12l3 2.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const PanelLeftOpen = makeIcon(
  '0 0 24 24',
  <>
    <rect x="3" y="3.8" width="18" height="16.4" rx="3.4" fill="currentColor" opacity="0.34" />
    <rect x="3" y="3.8" width="6.2" height="16.4" rx="2.8" fill="currentColor" opacity="0.92" />
    <path d="M13.2 9.2l3 2.8-3 2.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export const Loader2 = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="12" cy="12" r="8.6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3.2" />
    <path d="M12 3.4a8.6 8.6 0 0 1 8.6 8.6" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
  </>
);

export const Ban = makeIcon(
  '0 0 24 24',
  <>
    <circle cx="12" cy="12" r="8.8" fill="currentColor" opacity="0.26" />
    <circle cx="12" cy="12" r="8.2" stroke="currentColor" strokeWidth="2.8" />
    <path d="M6.4 6.4l11.2 11.2" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
  </>
);

export const Ticket = makeIcon(
  '0 0 24 24',
  <>
    <path d="M3 7.4A2.4 2.4 0 0 1 5.4 5h13.2A2.4 2.4 0 0 1 21 7.4v2.2a2.4 2.4 0 0 0 0 4.8v2.2a2.4 2.4 0 0 1-2.4 2.4H5.4A2.4 2.4 0 0 1 3 16.6v-2.2a2.4 2.4 0 0 0 0-4.8V7.4Z" fill="currentColor" />
    <rect x="3.5" y="5.5" width="17" height="3.2" rx="1.6" fill="white" opacity="0.22" />
    <path d="M13 8.2v7.6" stroke="white" strokeOpacity="0.65" strokeWidth="1.8" strokeDasharray="2 2" strokeLinecap="round" />
  </>
);

export const ImagePlus = makeIcon(
  '0 0 24 24',
  <>
    <rect x="2.8" y="4.2" width="16.4" height="15.2" rx="3.2" fill="currentColor" opacity="0.72" />
    <circle cx="8" cy="9.2" r="1.9" fill="white" opacity="0.82" />
    <path d="M4.2 16.4l4-4.2 3 2.8 3.6-3.8 3.4 4.8H4.2Z" fill="white" opacity="0.45" />
    <circle cx="18.6" cy="17.8" r="4.1" fill="currentColor" />
    <path d="M18.6 15.8v4M16.6 17.8h4" stroke="white" strokeWidth="1.9" strokeLinecap="round" />
  </>
);

export const Play = makeIcon(
  '0 0 24 24',
  <>
    <path d="M6.6 4.4l13 7.1a1.1 1.1 0 0 1 0 1.94l-13 7.1A1.1 1.1 0 0 1 5 19.57V5.37a1.1 1.1 0 0 1 1.6-.97Z" fill="currentColor" />
    <path d="M7.1 6.1l10.2 5.6-10.2.8V6.1Z" fill="white" opacity="0.24" />
  </>
);

export const Pause = makeIcon(
  '0 0 24 24',
  <>
    <rect x="5.4" y="4" width="5.2" height="16" rx="2.2" fill="currentColor" />
    <rect x="5.8" y="4.4" width="2" height="12" rx="1" fill="white" opacity="0.28" />
    <rect x="13.4" y="4" width="5.2" height="16" rx="2.2" fill="currentColor" opacity="0.85" />
    <rect x="13.8" y="4.4" width="2" height="12" rx="1" fill="white" opacity="0.24" />
  </>
);

export const SkipBack = makeIcon(
  '0 0 24 24',
  <>
    <rect x="4.2" y="5" width="3.2" height="14" rx="1.6" fill="currentColor" opacity="0.82" />
    <path d="M18.8 5.4L9.2 11.2a1 1 0 0 0 0 1.6l9.6 5.8a1 1 0 0 0 1.5-.85V6.25a1 1 0 0 0-1.5-.85Z" fill="currentColor" />
  </>
);

export const SkipForward = makeIcon(
  '0 0 24 24',
  <>
    <rect x="16.6" y="5" width="3.2" height="14" rx="1.6" fill="currentColor" opacity="0.82" />
    <path d="M5.2 5.4l9.6 5.8a1 1 0 0 1 0 1.6l-9.6 5.8a1 1 0 0 1-1.5-.85V6.25a1 1 0 0 1 1.5-.85Z" fill="currentColor" />
  </>
);

export const Maximize2 = makeIcon(
  '0 0 24 24',
  <>
    <path d="M14.2 3.5h6.3v6.3h-2.6V7.8l-3.8 3.8-1.9-1.9 3.8-3.8h-1.8V3.5Z" fill="currentColor" />
    <path d="M9.8 20.5H3.5v-6.3h2.6v2l3.8-3.8 1.9 1.9-3.8 3.8h1.8v2.4Z" fill="currentColor" opacity="0.72" />
  </>
);

export const Minimize2 = makeIcon(
  '0 0 24 24',
  <>
    <path d="M19.6 6.3l-3.8 3.8h2.1v2.5h-6.4V6.2H14v2.1l3.8-3.8 1.8 1.8Z" fill="currentColor" />
    <path d="M4.4 17.7l3.8-3.8H6.1v-2.5h6.4v6.4H10v-2.1l-3.8 3.8-1.8-1.8Z" fill="currentColor" opacity="0.72" />
  </>
);

export const Printer = makeIcon(
  '0 0 24 24',
  <>
    <rect x="6" y="3" width="12" height="5.5" rx="1.6" fill="currentColor" opacity="0.52" />
    <rect x="3" y="8" width="18" height="9" rx="2.8" fill="currentColor" />
    <rect x="3.6" y="8.6" width="16.8" height="3" rx="1.4" fill="white" opacity="0.22" />
    <rect x="6.2" y="13.8" width="11.6" height="7.2" rx="1.6" fill="currentColor" opacity="0.65" />
    <circle cx="17.2" cy="11.5" r="1.2" fill="white" opacity="0.88" />
  </>
);

export const Brain = makeIcon(
  '0 0 24 24',
  <>
    <path d="M11.4 4.2a3.3 3.3 0 0 0-5.8 1.9A3.5 3.5 0 0 0 4 12a3.4 3.4 0 0 0 1.4 6.2 3.3 3.3 0 0 0 6 1.5V4.2Z" fill="currentColor" />
    <path d="M12.6 4.2a3.3 3.3 0 0 1 5.8 1.9A3.5 3.5 0 0 1 20 12a3.4 3.4 0 0 1-1.4 6.2 3.3 3.3 0 0 1-6 1.5V4.2Z" fill="currentColor" opacity="0.68" />
    <path d="M8.5 9.2c1.2.4 1.6 1.4 1.1 2.4M15.5 9.2c-1.2.4-1.6 1.4-1.1 2.4" stroke="white" strokeOpacity="0.48" strokeWidth="1.5" strokeLinecap="round" />
  </>
);

export const MessageSquareWarning = makeIcon(
  '0 0 24 24',
  <>
    <path d="M5.2 3.4h13.6A2.8 2.8 0 0 1 21.6 6.2v8.4a2.8 2.8 0 0 1-2.8 2.8H9.2l-4.6 3.5c-.55.4-1.3 0-1.3-.68V6.2a2.8 2.8 0 0 1 2.8-2.8Z" fill="currentColor" />
    <rect x="4" y="4.2" width="16.8" height="3.8" rx="1.8" fill="white" opacity="0.2" />
    <rect x="10.9" y="6.8" width="2.2" height="4.8" rx="1.1" fill="white" />
    <circle cx="12" cy="14" r="1.25" fill="white" />
  </>
);

export const Type = makeIcon(
  '0 0 24 24',
  <>
    <rect x="3.5" y="4" width="17" height="4.2" rx="2.1" fill="currentColor" />
    <rect x="9.9" y="6.5" width="4.2" height="13.5" rx="1.8" fill="currentColor" opacity="0.88" />
    <rect x="7.4" y="17.8" width="9.2" height="2.8" rx="1.4" fill="currentColor" opacity="0.52" />
  </>
);

export const Shuffle = makeIcon(
  '0 0 24 24',
  <>
    <path d="M3.5 7.5h3.2c1.1 0 2.1.5 2.7 1.4l5.2 7.2c.6.9 1.6 1.4 2.7 1.4h3.2" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" opacity="0.62" />
    <path d="M3.5 16.5h3.2c1.1 0 2.1-.5 2.7-1.4l5.2-7.2c.6-.9 1.6-1.4 2.7-1.4h3.2" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M18 4l3 2.5-3 2.5M18 15l3 2.5-3 2.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </>
);
