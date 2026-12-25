import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { PostMedia, PostType } from '../../data/sample';
import { addAssets, formatDuration, MEDIA_LIMITS } from '../../lib/media';
import { captureWithCamera, pickFromLibrary, PickOutcome } from '../../lib/pickMedia';
import { findPrivacyIssues } from '../../lib/privacy';
import { useAuth } from '../../state/auth';
import { useCommunity } from '../../state/community';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon } from '../../ui/Icon';
import { Banner, Button, Card, Chips, IconButton, T } from '../../ui/kit';
import { Screen } from '../../ui/Screen';
import { initialsOf } from '../home/parts';

const TYPES: PostType[] = ['Update', 'Poll', 'Event', 'Opportunity', 'Idea'];
const HINTS: Record<PostType, string> = {
  Update: 'Share what your NGO did this week…',
  Poll: 'Ask other NGOs a question…',
  Event: 'Name the event, date and place…',
  Opportunity: 'Describe the grant, role or partnership…',
  Idea: 'Pitch an idea for NGOs to work on together…',
};
export const MAX_POST = 1000;

export interface Pickers {
  library: (remaining: number) => Promise<PickOutcome>;
  camera: (kind: 'photo' | 'video') => Promise<PickOutcome>;
}
const DEVICE_PICKERS: Pickers = { library: pickFromLibrary, camera: captureWithCamera };

function MediaButton({ icon, label, onPress, disabled }: { icon: 'photo' | 'camera' | 'video'; label: string; onPress: () => void; disabled: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.mediaBtn, { backgroundColor: c.surface, borderColor: c.border, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }]}
    >
      <Icon name={icon} size={20} color={c.mintInk} />
      <T v="small" weight="700">{label}</T>
    </Pressable>
  );
}

export function NewPostScreen({ onDone = () => router.back(), pickers = DEVICE_PICKERS }: { onDone?: () => void; pickers?: Pickers }) {
  const { c } = useTheme();
  const { workspace } = useAuth();
  const { addPost } = useCommunity();
  const [type, setType] = useState<PostType>('Update');
  const [text, setText] = useState('');
  const [impactOn, setImpactOn] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [media, setMedia] = useState<PostMedia[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  const issues = useMemo(() => findPrivacyIssues(text), [text]);
  const tooShort = text.trim().length < 3;
  const hasMedia = media.length > 0;
  const full = media.length >= MEDIA_LIMITS.maxItems;
  const canPost = (hasMedia || !tooShort) && !issues.length && text.length <= MAX_POST && (!hasMedia || confirmed) && !busy;
  const org = workspace?.org_name ?? 'Your NGO';

  const attach = async (pick: () => Promise<PickOutcome>) => {
    setError(null);
    setBusy(true);
    try {
      const out = await pick();
      if (out.error) return setError(out.error);
      if (!out.assets.length) return;
      const next = addAssets(media, out.assets);
      setMedia(next.media);
      if (next.error) setError(next.error);
    } finally {
      setBusy(false);
    }
  };
  const remove = (id: string) => setMedia((list) => list.filter((m) => m.id !== id));

  const submit = () => {
    const err = addPost({ type, text, impact: impactOn ? '38 home visits completed' : undefined, author: org, initials: initialsOf(org), media, mediaConfirmed: confirmed });
    if (err) return setError(err);
    onDone();
  };

  return (
    <Screen testID="new-post">
      <View style={styles.header}>
        <IconButton icon="back" label="Back" onPress={onDone} />
        <T v="title" weight="700" role="header" style={{ flex: 1, textAlign: 'center' }}>New post</T>
        <Button testID="post-submit" label="Post" onPress={submit} disabled={!canPost} style={{ minHeight: 44, paddingHorizontal: 18 }} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={[styles.mark, { backgroundColor: c.ink }]}><T v="small" weight="800" color="#92F5DD">{initialsOf(org)}</T></View>
        <View style={{ flex: 1 }}>
          <T weight="700">{org}</T>
          <T v="caption" color={c.textMuted}>Posting as your NGO · an admin reviews it first</T>
        </View>
      </View>

      <Chips label="Post type" value={type} onChange={setType} options={TYPES.map((v) => ({ value: v, label: v }))} />

      <Card style={{ padding: 16, gap: 8 }}>
        <TextInput
          testID="post-text"
          accessibilityLabel="Post text"
          multiline
          value={text}
          onChangeText={(v) => { setText(v); setError(null); }}
          placeholder={HINTS[type]}
          placeholderTextColor={c.textMuted}
          maxLength={MAX_POST + 50}
          style={{ minHeight: 120, fontSize: 16, lineHeight: 24, color: c.text, textAlignVertical: 'top' }}
        />
        <T v="caption" color={text.length > MAX_POST ? c.danger : c.textMuted} style={{ textAlign: 'right' }}>{text.length}/{MAX_POST}</T>
      </Card>

      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T weight="700">Photos and videos</T>
          <T v="caption" color={c.textMuted}>{media.length}/{MEDIA_LIMITS.maxItems} · videos up to {MEDIA_LIMITS.maxVideoSec}s</T>
        </View>
        <View style={styles.mediaRow}>
          <MediaButton icon="photo" label="Gallery" disabled={busy || full} onPress={() => attach(() => pickers.library(MEDIA_LIMITS.maxItems - media.length))} />
          <MediaButton icon="camera" label="Photo" disabled={busy || full} onPress={() => attach(() => pickers.camera('photo'))} />
          <MediaButton icon="video" label="Video" disabled={busy || full} onPress={() => attach(() => pickers.camera('video'))} />
        </View>
        {busy ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityLiveRegion="polite">
            <ActivityIndicator color={c.mintInk} />
            <T v="small" color={c.textMuted}>Preparing your media…</T>
          </View>
        ) : null}
        {hasMedia ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }} testID="media-previews">
            {media.map((m, n) => (
              <View key={m.id} style={styles.thumb}>
                {m.kind === 'photo' ? (
                  <Image source={m.source} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel={`Photo ${n + 1}`} />
                ) : (
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: c.ink }]} accessible accessibilityLabel={`Video ${n + 1}`} />
                )}
                {m.kind === 'video' ? (
                  <View style={styles.thumbVideo} pointerEvents="none">
                    <Icon name="play" size={22} color="#fff" filled />
                    {m.durationSec ? <T v="caption" weight="700" color="#fff">{formatDuration(m.durationSec)}</T> : null}
                  </View>
                ) : null}
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${m.kind} ${n + 1}`} onPress={() => remove(m.id)} hitSlop={8} style={styles.thumbX}>
                  <Icon name="close" size={14} color="#fff" strokeWidth={2.6} />
                </Pressable>
                {n === 0 && media.length > 1 ? <View style={styles.cover} pointerEvents="none"><T v="caption" weight="700" color="#14112B">Cover</T></View> : null}
              </View>
            ))}
          </ScrollView>
        ) : null}
        {hasMedia ? (
          <Card style={styles.impact}>
            <View style={[styles.impactIcon, { backgroundColor: '#FFF7E6' }]}><Icon name="shield" size={18} color={c.warning} /></View>
            <View style={{ flex: 1 }}>
              <T weight="700">Nobody we serve can be identified</T>
              <T v="caption" color={c.textMuted}>No faces, names, case papers, house numbers or home locations in these photos and videos. Location data is removed from photos.</T>
            </View>
            <Switch testID="media-confirm" accessibilityLabel="I confirm nobody we serve can be identified" value={confirmed} onValueChange={setConfirmed} trackColor={{ true: c.mint, false: c.border }} thumbColor="#fff" />
          </Card>
        ) : null}
      </View>

      {issues.length ? (
        <View testID="privacy-issues" style={{ gap: 6 }}>
          {issues.map((i, idx) => <Banner key={idx} tone="error" text={`${i.message} Found: “${i.match}”`} />)}
        </View>
      ) : null}
      {error ? <Banner tone="error" text={error} /> : null}

      <Card style={styles.impact}>
        <View style={[styles.impactIcon, { backgroundColor: c.mintSoft }]}><Icon name="shield" size={18} color={c.mintInk} /></View>
        <View style={{ flex: 1 }}>
          <T weight="700">Attach verified impact</T>
          <T v="caption" color={c.textMuted}>{impactOn ? '38 home visits completed · last 30 days' : 'Counted from records, never names'}</T>
        </View>
        <Switch accessibilityLabel="Attach verified impact" value={impactOn} onValueChange={setImpactOn} trackColor={{ true: c.mint, false: c.border }} thumbColor="#fff" />
      </Card>

      <Banner tone="warning" text="Keep the people you serve private: no names, faces, case codes, phone numbers or home locations." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  impact: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  mediaRow: { flexDirection: 'row', gap: 10 },
  mediaBtn: { flex: 1, minHeight: 48, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  thumb: { width: 96, height: 120, borderRadius: 16, overflow: 'hidden' },
  thumbVideo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: 'rgba(20,17,43,0.35)' },
  thumbX: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(20,17,43,0.7)', alignItems: 'center', justifyContent: 'center' },
  cover: { position: 'absolute', left: 6, bottom: 6, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, backgroundColor: '#92F5DD' },
  impactIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
