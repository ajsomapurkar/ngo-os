import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { manipulateAsync } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect } from 'react';
import { PostMedia, SAMPLE_POSTS } from '../src/data/sample';
import { CommunityScreen } from '../src/features/community/CommunityScreen';
import { MediaViewerScreen } from '../src/features/community/MediaViewerScreen';
import { NewPostScreen, Pickers } from '../src/features/community/NewPostScreen';
import { addAssets, assetToMedia, describeMedia, feedAspect, fitWithin, formatDuration, MEDIA_LIMITS, PickedAsset, validateMedia } from '../src/lib/media';
import { captureWithCamera, pickFromLibrary } from '../src/lib/pickMedia';
import { CommunityProvider, useCommunity } from '../src/state/community';
import { renderApp } from './helpers';

const photo = (n: number): PickedAsset => ({ uri: `file:///p${n}.jpg`, width: 1200, height: 900, type: 'image' });
const video = (sec: number, bytes = 5_000_000): PickedAsset => ({ uri: 'file:///v.mp4', width: 720, height: 1280, type: 'video', duration: sec * 1000, fileSize: bytes });
const isDisabled = (id: string) => !!screen.getByTestId(id).props.accessibilityState?.disabled;

/** Waits past the single-tap delay so a tap counts as a single tap. */
const afterTap = () => act(async () => { await new Promise((r) => setTimeout(r, 320)); });

describe('media rules', () => {
  it('keeps feed shapes between portrait 4:5 and wide 1.91:1', () => {
    expect(feedAspect([{ width: 1000, height: 3000 }])).toBeCloseTo(0.8);
    expect(feedAspect([{ width: 4000, height: 1000 }])).toBeCloseTo(1.91);
    expect(feedAspect([{ width: 1080, height: 1080 }])).toBe(1);
    expect(feedAspect([])).toBe(1);
  });

  it('shrinks large photos without stretching small ones', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it('formats video lengths', () => {
    expect(formatDuration(7)).toBe('0:07');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(undefined)).toBe('0:00');
  });

  it('accepts photos and short videos', () => {
    const p = assetToMedia(photo(1), 0);
    expect(p.ok && p.media.kind).toBe('photo');
    const v = assetToMedia(video(30), 1);
    expect(v.ok && v.media.kind).toBe('video');
    expect(v.ok && v.media.durationSec).toBe(30);
  });

  it('rejects long or huge videos and other files', () => {
    expect(assetToMedia(video(90), 0)).toEqual({ ok: false, error: expect.stringContaining('60 seconds') });
    expect(assetToMedia(video(20, 200 * 1024 * 1024), 0)).toEqual({ ok: false, error: expect.stringContaining('100 MB') });
    expect(assetToMedia({ uri: '', width: 1, height: 1 }, 0).ok).toBe(false);
  });

  it('caps a post at 10 items and reports what was left out', () => {
    const r = addAssets([], Array.from({ length: 12 }, (_, i) => photo(i)));
    expect(r.media).toHaveLength(MEDIA_LIMITS.maxItems);
    expect(r.error).toContain('up to 10');
  });

  it('keeps good files when one is rejected', () => {
    const r = addAssets([], [photo(1), video(120), photo(2)]);
    expect(r.media).toHaveLength(2);
    expect(r.error).toContain('60 seconds');
  });

  it('validates and describes media', () => {
    const m = addAssets([], [photo(1), photo(2), video(10)]).media;
    expect(validateMedia(m)).toBeNull();
    expect(describeMedia(m)).toBe('2 photos and 1 video');
    expect(validateMedia([{ ...m[2]!, durationSec: 300 }])).toContain('60 seconds');
  });
});

describe('device pickers', () => {
  it('re-encodes gallery photos to strip location data, and passes videos through', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [
        { uri: 'file:///big.jpg', width: 4000, height: 3000, type: 'image' },
        { uri: 'file:///clip.mp4', width: 720, height: 1280, type: 'video', duration: 12000, fileSize: 1000 },
      ],
    });
    const out = await pickFromLibrary(10);
    expect(manipulateAsync).toHaveBeenCalledWith('file:///big.jpg', [{ resize: { width: 1600, height: 1200 } }], expect.objectContaining({ format: 'jpeg' }));
    expect(out.assets[0]).toMatchObject({ uri: 'file:///big.jpg.clean.jpg', width: 1600, height: 1200, type: 'image' });
    expect(out.assets[1]).toMatchObject({ uri: 'file:///clip.mp4', type: 'video', duration: 12000 });
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(expect.objectContaining({ exif: false, selectionLimit: 10 }));
  });

  it('returns nothing when the person cancels', async () => {
    expect(await pickFromLibrary(3)).toEqual({ assets: [] });
  });

  it('explains when camera access is off', async () => {
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false });
    const out = await captureWithCamera('photo');
    expect(out.error).toContain('Camera access is off');
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('refuses to open the gallery when the post is full', async () => {
    expect((await pickFromLibrary(0)).error).toContain('up to 10');
  });
});

describe('community store', () => {
  function Probe({ run }: { run: (ctx: ReturnType<typeof useCommunity>) => void }) {
    const ctx = useCommunity();
    useEffect(() => run(ctx), []); // eslint-disable-line react-hooks/exhaustive-deps
    return null;
  }
  const media = addAssets([], [photo(1)]).media;
  const base = { type: 'Update' as const, author: 'Demo Seva Trust', initials: 'DS' };

  it('needs the privacy confirmation before publishing media', async () => {
    let result: string | null = 'unset';
    await render(<CommunityProvider><Probe run={(c) => { result = c.addPost({ ...base, text: '', media }); }} /></CommunityProvider>);
    expect(result).toContain('Confirm');
  });

  it('publishes a photo-only post once confirmed', async () => {
    let result: string | null = 'unset';
    let first: string | undefined;
    function Check() { first = useCommunity().posts[0]?.media?.[0]?.id; return null; }
    await render(<CommunityProvider><Probe run={(c) => { result = c.addPost({ ...base, text: '', media, mediaConfirmed: true }); }} /><Check /></CommunityProvider>);
    expect(result).toBeNull();
    expect(first).toBe(media[0]!.id);
  });

  it('still blocks private details in the caption of a media post', async () => {
    let result: string | null = 'unset';
    await render(<CommunityProvider><Probe run={(c) => { result = c.addPost({ ...base, text: 'Visit to DS-0014', media, mediaConfirmed: true }); }} /></CommunityProvider>);
    expect(result).toContain('private details');
  });
});

describe('feed media', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows photos and videos with a counter on multi-item posts', async () => {
    await renderApp(<CommunityScreen />);
    expect(screen.getAllByTestId('media-carousel')).toHaveLength(SAMPLE_POSTS.filter((p) => p.media?.length).length);
    expect(screen.getByText('1/3')).toBeTruthy();
    expect(screen.getByText('0:06')).toBeTruthy();
    expect(screen.getByText(/2 photos and 1 video/)).toBeTruthy();
  });

  it('opens a photo full screen on a single tap', async () => {
    await renderApp(<CommunityScreen />);
    await fireEvent.press(screen.getByTestId('photo-m1'));
    await afterTap();
    expect(router.push).toHaveBeenCalledWith({ pathname: '/media/[postId]', params: { postId: 'p1', i: '0' } });
  });

  it('likes a post on a double tap, and a second double tap does not unlike it', async () => {
    await renderApp(<CommunityScreen />);
    await fireEvent.press(screen.getByTestId('photo-m1'));
    await fireEvent.press(screen.getByTestId('photo-m1'));
    expect(screen.getByLabelText('Unlike, 129 likes')).toBeTruthy();
    await afterTap();
    await fireEvent.press(screen.getByTestId('photo-m1'));
    await fireEvent.press(screen.getByTestId('photo-m1'));
    expect(screen.getByLabelText('Unlike, 129 likes')).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('plays and pauses a video on tap, muted until sound is turned on', async () => {
    await renderApp(<CommunityScreen />);
    const tile = () => screen.getByTestId('video-m3');
    expect(tile().props.accessibilityLabel).toContain('Play video');
    await fireEvent.press(tile());
    await afterTap();
    expect(tile().props.accessibilityLabel).toContain('Pause video');
    await fireEvent.press(screen.getByLabelText('Turn sound on'));
    expect(screen.getByLabelText('Turn sound off')).toBeTruthy();
    await fireEvent.press(tile());
    await afterTap();
    expect(tile().props.accessibilityLabel).toContain('Play video');
  });
});

describe('new post with media', () => {
  const pickers = (assets: PickedAsset[], error?: string): Pickers => ({
    library: jest.fn(async () => (error ? { assets: [] as [], error } : { assets })),
    camera: jest.fn(async () => (error ? { assets: [] as [], error } : { assets })),
  });

  it('attaches media, then posts only after the privacy confirmation', async () => {
    const onDone = jest.fn();
    const p = pickers([photo(1), video(20)]);
    await renderApp(<NewPostScreen onDone={onDone} pickers={p} />);
    await fireEvent.press(screen.getByLabelText('Gallery'));
    expect(p.library).toHaveBeenCalledWith(10);
    expect(screen.getByTestId('media-previews')).toBeTruthy();
    expect(screen.getByText('2/10 · videos up to 60s')).toBeTruthy();
    expect(screen.getByText('0:20')).toBeTruthy();
    // No caption is fine for a media post, but the confirmation is not optional.
    expect(isDisabled('post-submit')).toBe(true);
    await fireEvent(screen.getByTestId('media-confirm'), 'valueChange', true);
    expect(isDisabled('post-submit')).toBe(false);
    await fireEvent.press(screen.getByTestId('post-submit'));
    expect(onDone).toHaveBeenCalled();
  });

  it('removes an attachment', async () => {
    await renderApp(<NewPostScreen onDone={jest.fn()} pickers={pickers([photo(1), photo(2)])} />);
    await fireEvent.press(screen.getByLabelText('Photo'));
    expect(screen.getByText('Cover')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Remove photo 1'));
    expect(screen.getByText('1/10 · videos up to 60s')).toBeTruthy();
    expect(screen.queryByText('Cover')).toBeNull();
  });

  it('records video from the camera and shows why a long one was refused', async () => {
    const p = pickers([video(75)]);
    await renderApp(<NewPostScreen onDone={jest.fn()} pickers={p} />);
    await fireEvent.press(screen.getByLabelText('Video'));
    expect(p.camera).toHaveBeenCalledWith('video');
    expect(screen.getByText(/Videos can be up to 60 seconds/)).toBeTruthy();
    expect(screen.queryByTestId('media-previews')).toBeNull();
  });

  it('shows picker errors such as camera access being off', async () => {
    await renderApp(<NewPostScreen onDone={jest.fn()} pickers={pickers([], 'Camera access is off. Turn it on for this app in your phone settings.')} />);
    await fireEvent.press(screen.getByLabelText('Photo'));
    expect(screen.getByText(/Camera access is off/)).toBeTruthy();
  });
});

describe('full-screen viewer', () => {
  it('opens at the tapped item with a counter and caption', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ postId: 'p4', i: '1' });
    const onClose = jest.fn();
    await renderApp(<MediaViewerScreen onClose={onClose} />);
    expect(screen.getByText('2 / 3')).toBeTruthy();
    expect(screen.getByText('Hasiru Belagavi')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Close'));
    expect(onClose).toHaveBeenCalled();
  });

  it('handles a post that no longer exists', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ postId: 'gone' });
    await renderApp(<MediaViewerScreen onClose={jest.fn()} />);
    expect(screen.getByText('This post is no longer available.')).toBeTruthy();
  });

  afterAll(() => (useLocalSearchParams as jest.Mock).mockReturnValue({}));
});

// Keeps the type import used even if a test above is removed.
export type _M = PostMedia;
