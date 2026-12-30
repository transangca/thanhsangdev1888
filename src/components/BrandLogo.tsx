import React, { createContext, useContext } from 'react';

const LogoVisibilityContext = createContext<boolean>(false);

export const LogoVisibilityProvider: React.FC<{
  hidden: boolean;
  children: React.ReactNode;
}> = ({ hidden, children }) => (
  <LogoVisibilityContext.Provider value={hidden}>
    {children}
  </LogoVisibilityContext.Provider>
);

export function useLogoHidden(): boolean {
  return useContext(LogoVisibilityContext);
}

interface BrandLogoProps {
  className?: string;
  alt?: string;
  forceShow?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'h-7 w-auto',
  alt = 'V79',
  forceShow = false,
}) => {
  const hidden = useLogoHidden();
  if (hidden && !forceShow) return null;

  return (
    <img
      src="/assets/aistudio/image_f1a7d1ad.png"
      alt={alt}
      draggable={false}
      className={`block select-none object-contain ${className}`}
    />
  );
};
