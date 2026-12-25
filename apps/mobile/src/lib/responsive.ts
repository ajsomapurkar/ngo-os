import { useWindowDimensions } from 'react-native';

export type SizeClass = 'compact' | 'medium' | 'expanded';

export interface LayoutInfo {
  width: number;
  height: number;
  size: SizeClass;
  /** Columns for card grids. */
  columns: number;
  /** Max width for reading content, so lines never get too long on tablets. */
  contentMaxWidth: number;
  /** Side rail instead of the bottom pill bar. */
  useRail: boolean;
  /** Horizontal page padding. */
  gutter: number;
}

/** Material 3 window size classes: compact < 600 ≤ medium < 840 ≤ expanded. */
export function layoutFor(width: number, height = 800): LayoutInfo {
  const size: SizeClass = width < 600 ? 'compact' : width < 840 ? 'medium' : 'expanded';
  return {
    width,
    height,
    size,
    columns: size === 'compact' ? 1 : size === 'medium' ? 2 : 3,
    contentMaxWidth: size === 'compact' ? width : size === 'medium' ? 720 : 1040,
    useRail: size === 'expanded',
    gutter: width < 360 ? 14 : size === 'compact' ? 20 : 28,
  };
}

export function useLayout(): LayoutInfo {
  const { width, height } = useWindowDimensions();
  return layoutFor(width, height);
}
