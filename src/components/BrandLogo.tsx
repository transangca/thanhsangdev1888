import React from 'react';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'h-7 w-auto',
  alt = 'V79',
}) => {
  return (
    <img
      src="/assets/aistudio/image_f1a7d1ad.png"
      alt={alt}
      draggable={false}
      className={`block select-none object-contain ${className}`}
    />
  );
};
