import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Post, SAMPLE_STORIES } from '../../data/sample';
import { useLayout } from '../../lib/responsive';
import { useAuth } from '../../state/auth';
import { useCommunity } from '../../state/community';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon } from '../../ui/Icon';
import { Avatar, Card, Chips, IconButton, SampleTag, T } from '../../ui/kit';
import { Screen, TAB_BAR_SPACE } from '../../ui/Screen';
import { initialsOf } from '../home/parts';
import { MediaCarousel } from './MediaCarousel';
import { describeMedia } from '../../lib/media';

type Feed = 'discover' | 'following' | 'grants';

export function filterFeed(posts: Post[], feed: Feed): Post[] {
  if (feed === 'following') return posts.filter((p) => p.following);
  if (feed === 'grants') return posts.filter((p) => p.type === 'Opportunity');
  return posts;
}

function PostCard({ post, liked, onLike, width, mediaWidth }: { post: Post; liked: boolean; onLike: () => void; width: string; mediaWidth: number }) {
  const { c } = useTheme();
  const likes = post.likes + (liked ? 1 : 0);
  return (
    <Card style={[styles.post, { width: width as `${number}%` }]}>
      <View style={styles.author}>
        <Avatar initials={post.initials} bg={post.color} size={42} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T weight="700" numberOfLines={1} style={{ flexShrink: 1 }}>{post.author}</T>
            {post.verified ? <View accessible accessibilityLabel="Verified NGO"><Icon name="shield" size={16} color={c.verified} strokeWidth={2.2} /></View> : null}
          </View>
          <T v="caption" color={c.textMuted}>{post.type} · {post.category} · {post.time}{post.media?.length ? ` · ${describeMedia(post.media)}` : ''}</T>
        </View>
      </View>
      {post.text ? <T style={{ lineHeight: 22 }}>{post.text}</T> : null}
      {post.media?.length ? (
        <MediaCarousel
          media={post.media}
          author={post.author}
          estimatedWidth={mediaWidth}
          onOpen={(i) => router.push({ pathname: '/media/[postId]', params: { postId: post.id, i: String(i) } })}
          onDoubleTap={() => { if (!liked) onLike(); }}
        />
      ) : null}
      {post.impact ? (
        <View style={[styles.impact, { backgroundColor: c.mintSoft }]}>
          <Icon name="shield" size={16} color={c.verified} strokeWidth={2.2} />
          <T v="small" weight="700">{post.impact}</T>
          <T v="caption" color={c.mintInk}>· verified from records</T>
        </View>
      ) : null}
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={liked ? `Unlike, ${likes} likes` : `Like, ${likes} likes`} accessibilityState={{ selected: liked }} onPress={onLike} hitSlop={8} style={styles.act}>
          <Icon name="heart" size={20} color={liked ? '#FF6B6B' : c.textMuted} filled={liked} />
          <T v="small" color={c.textMuted}>{likes}</T>
        </Pressable>
        <View style={styles.act} accessible accessibilityLabel={`${post.comments} comments`}>
          <Icon name="comment" size={20} color={c.textMuted} />
          <T v="small" color={c.textMuted}>{post.comments}</T>
        </View>
      </View>
    </Card>
  );
}

export function CommunityScreen() {
  const { c } = useTheme();
  const { workspace } = useAuth();
  const { posts, liked, toggleLike } = useCommunity();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const [feed, setFeed] = useState<Feed>('discover');
  const shown = useMemo(() => filterFeed(posts, feed), [posts, feed]);
  const width = layout.columns === 1 ? '100%' : layout.columns === 2 ? '48.5%' : '32%';
  const { width: winW } = useWindowDimensions();
  const columnW = (Math.min(winW - (layout.useRail ? 96 : 0), layout.contentMaxWidth) - layout.gutter * 2 - 12 * (layout.columns - 1)) / layout.columns;
  const mediaWidth = Math.max(160, columnW - 32);

  return (
    <View style={{ flex: 1 }}>
      <Screen tabBar testID="community">
        <View style={styles.header}>
          <IconButton icon="bell" label="Activity" badge={3} onPress={() => router.push('/activity')} />
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Your NGO profile" onPress={() => router.navigate('/profile')}>
            <Avatar initials={initialsOf(workspace?.org_name ?? 'NGO')} bg="#14112B" fg="#92F5DD" />
          </Pressable>
        </View>

        <Chips label="Feed" value={feed} onChange={setFeed} options={[{ value: 'discover', label: 'Discover' }, { value: 'following', label: 'Following' }, { value: 'grants', label: 'Grants' }]} />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Add your story" onPress={() => router.push('/post/new')} style={[styles.story, { backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', gap: 8 }]}>
            <Avatar initials={initialsOf(workspace?.org_name ?? 'NGO')} bg="#14112B" fg="#92F5DD" size={50} />
            <T v="caption" weight="600" color={c.textMuted}>Your story</T>
          </Pressable>
          {SAMPLE_STORIES.map((s) => (
            <View key={s.id} accessible accessibilityLabel={`Story: ${s.label}`} style={[styles.story, { backgroundColor: s.bg }]}>
              <View style={[styles.storyBadge, { backgroundColor: s.color }]}><T v="caption" weight="800" color="#14112B">{s.initials}</T></View>
              <T v="caption" weight="700" color="#14112B">{s.label}</T>
            </View>
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T v="small" weight="600" color={c.textMuted}>Recently posted</T>
          <SampleTag />
        </View>

        <View style={styles.grid}>
          {shown.length ? shown.map((p) => <PostCard key={p.id} post={p} liked={!!liked[p.id]} onLike={() => toggleLike(p.id)} width={width} mediaWidth={mediaWidth} />) : (
            <Card style={{ padding: 16, width: '100%' }}><T color={c.textMuted}>No posts here yet.</T></Card>
          )}
        </View>
      </Screen>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New post"
        onPress={() => router.push('/post/new')}
        style={({ pressed }) => [styles.fab, { backgroundColor: c.mint, bottom: (layout.useRail ? 24 : TAB_BAR_SPACE) + insets.bottom, right: layout.gutter, opacity: pressed ? 0.85 : 1 }]}
      >
        <Icon name="plus" size={28} color="#14112B" strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  story: { width: 96, height: 132, borderRadius: 22, padding: 10, justifyContent: 'flex-end' },
  storyBadge: { position: 'absolute', top: 8, left: 8, width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
  post: { padding: 16, gap: 12, borderRadius: 28 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  impact: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 14, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', gap: 20 },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40 },
  fab: { position: 'absolute', width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#12D8AE', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
});
