import type { Metadata } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import { brand } from '../lib/brand';
import './globals.css';
import { Rail } from './rail';

export const metadata: Metadata = {
  title: brand.name,
  description: brand.tagline,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  // White-label colour: overrides the default primary colour in light and dark mode.
  const style = brand.color ? ({ '--primary': brand.color } as CSSProperties) : undefined;
  return (
    <html lang="en">
      <body style={style}>
        <div className="shell">
          <Rail />
          {children}
        </div>
      </body>
    </html>
  );
}
