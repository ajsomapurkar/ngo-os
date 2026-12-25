import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'home' | 'community' | 'map' | 'profile' | 'bell' | 'search' | 'plus' | 'back' | 'chevron'
  | 'clock' | 'sync' | 'shield' | 'heart' | 'comment' | 'bookmark' | 'pin' | 'navigate' | 'locate'
  | 'filter' | 'settings' | 'menu' | 'doc' | 'lock' | 'users' | 'list' | 'check' | 'alert' | 'drop' | 'photo' | 'at' | 'camera' | 'close' | 'share' | 'play' | 'video' | 'volume' | 'mute';

interface Props {
  name: IconName;
  size?: number;
  color: string;
  filled?: boolean;
  strokeWidth?: number;
}

/** Stroke icons drawn from the design canvas. Decorative: give the parent an accessibilityLabel. */
export function Icon({ name, size = 22, color, filled = false, strokeWidth = 1.9 }: Props) {
  const p = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const f = { fill: color };
  const body = () => {
    switch (name) {
      case 'home':
        return <Path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" {...(filled ? f : p)} />;
      case 'community':
        return (
          <>
            <Circle cx={9} cy={8} r={3.5} {...(filled ? f : p)} />
            <Path d="M2.5 20a6.5 6.5 0 0 1 13 0" {...(filled ? f : p)} />
            <Path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 20a6.5 6.5 0 0 0-3-5.5" {...p} />
          </>
        );
      case 'map':
        return (<><Path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z" {...p} strokeWidth={filled ? 2.3 : strokeWidth} /><Path d="M9 4v14M15 6v14" {...p} /></>);
      case 'profile':
        return (<><Circle cx={12} cy={8} r={4} {...(filled ? f : p)} /><Path d="M4 21a8 8 0 0 1 16 0" {...(filled ? f : p)} /></>);
      case 'bell':
        return (<><Path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" {...(filled ? f : p)} /><Path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" {...p} /></>);
      case 'search':
        return (<><Circle cx={11} cy={11} r={7} {...p} /><Path d="m20 20-3.5-3.5" {...p} /></>);
      case 'plus':
        return <Path d="M12 5v14M5 12h14" {...p} />;
      case 'back':
        return <Path d="M15 18l-6-6 6-6" {...p} />;
      case 'chevron':
        return <Path d="M9 6l6 6-6 6" {...p} />;
      case 'clock':
        return (<><Circle cx={12} cy={12} r={9} {...p} /><Path d="M12 7v5l3 2" {...p} /></>);
      case 'sync':
        return (<><Path d="M21 12a9 9 0 1 1-3-6.7L21 8" {...p} /><Path d="M21 3v5h-5" {...p} /></>);
      case 'shield':
        return (<><Path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" {...p} /><Path d="m9 12 2 2 4-4" {...p} /></>);
      case 'heart':
        return <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" {...(filled ? f : p)} />;
      case 'comment':
        return <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" {...p} />;
      case 'bookmark':
        return <Path d="M6 3h12v18l-6-4-6 4z" {...(filled ? f : p)} />;
      case 'pin':
        return (<><Path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" {...p} /><Circle cx={12} cy={9} r={2.5} {...p} /></>);
      case 'drop':
        return <Path d="M12 2s7 7.5 7 13a7 7 0 0 1-14 0c0-5.5 7-13 7-13z" {...f} />;
      case 'navigate':
        return <Path d="M3 11 21 3l-8 18-2-8z" {...f} />;
      case 'locate':
        return (<><Circle cx={12} cy={12} r={4} {...p} /><Circle cx={12} cy={12} r={8.5} {...p} /><Path d="M12 1v3M12 20v3M1 12h3M20 12h3" {...p} /></>);
      case 'filter':
        return <Path d="M4 6h16M7 12h10M10 18h4" {...p} />;
      case 'menu':
        return <Path d="M4 9h16M4 15h16" {...p} />;
      case 'settings':
        return (<><Circle cx={12} cy={12} r={3} {...p} /><Path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" {...p} /></>);
      case 'doc':
        return (<><Path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" {...p} /><Path d="M14 3v6h6M8 13h8M8 17h5" {...p} /></>);
      case 'lock':
        return (<><Rect x={4} y={10} width={16} height={11} rx={2} {...p} /><Path d="M8 10V7a4 4 0 0 1 8 0v3" {...p} /></>);
      case 'users':
        return (<><Circle cx={9} cy={8} r={4} {...p} /><Path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6" {...p} /></>);
      case 'list':
        return <Path d="M4 6h16M4 12h16M4 18h10" {...p} />;
      case 'check':
        return <Path d="m5 12 5 5 9-10" {...p} />;
      case 'alert':
        return (<><Circle cx={12} cy={12} r={9} {...p} /><Path d="M12 8v5M12 16.5v.01" {...p} /></>);
      case 'photo':
        return (<><Rect x={3} y={5} width={18} height={14} rx={3} {...p} /><Circle cx={9} cy={10} r={1.6} {...p} /><Path d="m21 16-5-5-8 8" {...p} /></>);
      case 'camera':
        return (<><Path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" {...p} /><Circle cx={12} cy={13.5} r={3.5} {...p} /></>);
      case 'close':
        return <Path d="M6 6l12 12M18 6 6 18" {...p} />;
      case 'share':
        return <Path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" {...p} />;
      case 'play':
        return <Path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" {...(filled ? f : p)} />;
      case 'video':
        return (<><Rect x={3} y={6} width={13} height={12} rx={3} {...p} /><Path d="m16 10.5 5-3v9l-5-3" {...p} /></>);
      case 'volume':
        return (<><Path d="M4 9.5h3l4.5-4v13L7 14.5H4z" {...p} /><Path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" {...p} /></>);
      case 'mute':
        return (<><Path d="M4 9.5h3l4.5-4v13L7 14.5H4z" {...p} /><Path d="m16 9.5 5 5M21 9.5l-5 5" {...p} /></>);
      case 'at':
        return (<><Circle cx={12} cy={12} r={4} {...p} /><Path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" {...p} /></>);
    }
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      {body()}
    </Svg>
  );
}
