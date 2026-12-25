import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { Image, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PostMedia } from '../../data/sample';
import { useCommunity } from '../../state/community';
import { Icon } from '../../ui/Icon';
import { T } from '../../ui/kit';

function ViewerVideo({ item, width, height, active }: { item: PostMedia; width: number; height: number; active: boolean }) {
  const player = useVideoPlayer(item.source, (p) => { p.loop = true; });
  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);
  return <VideoView player={player} style={{ width, height }} contentFit="contain" nativeControls accessibilityLabel={item.alt} />;
}

/** Full-screen photos and videos for one post. Swipe sideways to move between them. */
export function MediaViewerScreen({ onClose = () => router.back() }: { onClose?: () => void }) {
  const { postId, i } = useLocalSearchParams<{ postId: string; i?: string }>();
  const { getPost } = useCommunity();
  const post = postId ? getPost(postId) : undefined;
  const media = post?.media ?? [];
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const start = Math.min(Math.max(0, Number(i) || 0), Math.max(0, media.length - 1));
  const [index, setIndex] = useState(start);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);

  // Rotating the phone changes the page width: keep the same item in view.
  useEffect(() => {
    scroller.current?.scrollTo({ x: index * width, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const n = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
    if (n !== index && n >= 0 && n < media.length) setIndex(n);
  };

  return (
    <View style={styles.fill} testID="media-viewer">
      <StatusBar style="light" />
      {media.length ? (
        <ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: start * width, y: 0 }}
          onMomentumScrollEnd={onScroll}
        >
          {media.map((m, n) => (
            <View key={m.id} style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
              {m.kind === 'video' ? (
                <ViewerVideo item={m} width={width} height={height * 0.8} active={n === index} />
              ) : (
                <Image source={m.source} style={{ width, height }} resizeMode="contain" accessibilityLabel={m.alt} />
              )}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.fill, { alignItems: 'center', justifyContent: 'center', padding: 24 }]}>
          <T color="#fff">This post is no longer available.</T>
        </View>
      )}

      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={10} style={styles.close}>
          <Icon name="close" size={22} color="#fff" strokeWidth={2.2} />
        </Pressable>
        <View style={{ flex: 1 }}>
          {post ? <T weight="700" color="#fff" numberOfLines={1}>{post.author}</T> : null}
        </View>
        {media.length > 1 ? <T weight="700" color="#fff">{index + 1} / {media.length}</T> : null}
      </View>

      {post?.text ? (
        <View style={[styles.caption, { paddingBottom: insets.bottom + 16 }]} pointerEvents="none">
          <T color="#fff" numberOfLines={3}>{post.text}</T>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#000' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: 'rgba(0,0,0,0.35)' },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 16, backgroundColor: 'rgba(0,0,0,0.45)' },
});
