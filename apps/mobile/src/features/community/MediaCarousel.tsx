import { useEvent } from 'expo';
import { useFocusEffect } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Image, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { PostMedia } from '../../data/sample';
import { feedAspect, formatDuration } from '../../lib/media';
import { Icon } from '../../ui/Icon';
import { T } from '../../ui/kit';

const DOUBLE_TAP_MS = 280;

/** Tells single taps from double taps without delaying the double tap. */
function useTaps(onSingle: () => void, onDouble: () => void) {
  const last = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return useCallback(() => {
    const now = Date.now();
    if (now - last.current < DOUBLE_TAP_MS) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      last.current = 0;
      onDouble();
      return;
    }
    last.current = now;
    timer.current = setTimeout(() => { timer.current = null; onSingle(); }, DOUBLE_TAP_MS);
  }, [onSingle, onDouble]);
}

interface VideoProps {
  item: PostMedia;
  width: number;
  height: number;
  active: boolean;
  onDoubleTap: () => void;
  label: string;
}

/** Feed video: muted and paused until tapped, so scrolling never spends data on its own. */
function FeedVideo({ item, width, height, active, onDoubleTap, label }: VideoProps) {
  const player = useVideoPlayer(item.source, (p) => {
    p.loop = true;
    p.muted = true;
  });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const [muted, setMuted] = useState(true);

  // Stop when swiped away or when the screen loses focus (another tab, the composer).
  useEffect(() => { if (!active) player.pause(); }, [active, player]);
  useFocusEffect(useCallback(() => () => player.pause(), [player]));

  const toggle = useCallback(() => (player.playing ? player.pause() : player.play()), [player]);
  const onPress = useTaps(toggle, onDoubleTap);
  const toggleMute = () => {
    player.muted = !player.muted;
    setMuted(player.muted);
  };

  return (
    <View style={{ width, height }}>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      <Pressable
        testID={`video-${item.id}`}
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${isPlaying ? 'Pause' : 'Play'} video`}
        accessibilityHint="Double tap quickly to like"
        onPress={onPress}
        style={StyleSheet.absoluteFill}
      >
        {!isPlaying ? (
          <View style={styles.center}>
            <View style={styles.playBtn}><Icon name="play" size={30} color="#fff" filled /></View>
          </View>
        ) : null}
      </Pressable>
      {!isPlaying && item.durationSec ? (
        <View style={[styles.pill, { left: 12, bottom: 12 }]} pointerEvents="none">
          <Icon name="video" size={14} color="#fff" />
          <T v="caption" weight="700" color="#fff">{formatDuration(item.durationSec)}</T>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={muted ? 'Turn sound on' : 'Turn sound off'}
        onPress={toggleMute}
        hitSlop={10}
        style={[styles.round, { right: 12, bottom: 12 }]}
      >
        <Icon name={muted ? 'mute' : 'volume'} size={18} color="#fff" />
      </Pressable>
    </View>
  );
}

interface Props {
  media: PostMedia[];
  /** Opens the full-screen viewer at this item. */
  onOpen: (index: number) => void;
  onDoubleTap: () => void;
  author: string;
  /** Starting width before layout is measured (avoids a blank first frame). */
  estimatedWidth?: number;
}

export function MediaCarousel({ media, onOpen, onDoubleTap, author, estimatedWidth }: Props) {
  const window = useWindowDimensions();
  const [width, setWidth] = useState(Math.round(estimatedWidth ?? window.width - 72));
  const [index, setIndex] = useState(0);
  const heart = useRef(new Animated.Value(0)).current;
  const height = Math.round(width / feedAspect(media));

  const like = useCallback(() => {
    onDoubleTap();
    heart.setValue(0);
    Animated.sequence([
      Animated.spring(heart, { toValue: 1, useNativeDriver: true, friction: 4 }),
      Animated.timing(heart, { toValue: 0, duration: 250, delay: 350, useNativeDriver: true }),
    ]).start();
  }, [heart, onDoubleTap]);

  const openCurrent = useCallback(() => onOpen(index), [onOpen, index]);
  const onPhotoPress = useTaps(openCurrent, like);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== width) setWidth(w);
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
    if (i !== index && i >= 0 && i < media.length) setIndex(i);
  };

  const many = media.length > 1;
  return (
    <View onLayout={onLayout} style={styles.wrap} testID="media-carousel">
      <View style={[styles.frame, { height }]}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScroll}
          scrollEventThrottle={32}
          scrollEnabled={many}
        >
          {media.map((m, i) => {
            const label = `${m.kind === 'video' ? 'Video' : 'Photo'} ${i + 1} of ${media.length} from ${author}: ${m.alt}`;
            return m.kind === 'video' ? (
              <FeedVideo key={m.id} item={m} width={width} height={height} active={i === index} onDoubleTap={like} label={label} />
            ) : (
              <Pressable key={m.id} testID={`photo-${m.id}`} accessibilityRole="imagebutton" accessibilityLabel={label} accessibilityHint="Opens full screen. Double tap quickly to like" onPress={onPhotoPress}>
                <Image source={m.source} style={{ width, height }} resizeMode="cover" />
              </Pressable>
            );
          })}
        </ScrollView>

        {many ? (
          <View style={[styles.pill, { right: 12, top: 12 }]} pointerEvents="none" accessible={false}>
            <T v="caption" weight="700" color="#fff">{index + 1}/{media.length}</T>
          </View>
        ) : null}

        <Animated.View pointerEvents="none" style={[styles.center, { opacity: heart, transform: [{ scale: heart.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>
          <Icon name="heart" size={96} color="#fff" filled />
        </Animated.View>
      </View>

      {many ? (
        <View style={styles.dots} accessible={false}>
          {media.map((m, i) => <View key={m.id} style={[styles.dot, i === index ? styles.dotOn : null]} />)}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  frame: { borderRadius: 22, overflow: 'hidden', backgroundColor: '#0F172A' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  playBtn: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(20,17,43,0.55)', alignItems: 'center', justifyContent: 'center', paddingLeft: 4 },
  pill: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(20,17,43,0.6)' },
  round: { position: 'absolute', width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(20,17,43,0.6)', alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#CBD5E1' },
  dotOn: { width: 16, backgroundColor: '#12D8AE' },
});
