import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { Post, PostMedia, PostType, SAMPLE_POSTS } from '../data/sample';
import { validateMedia } from '../lib/media';
import { findPrivacyIssues } from '../lib/privacy';

interface NewPost {
  type: PostType;
  text: string;
  impact?: string;
  author: string;
  initials: string;
  media?: PostMedia[];
  /** The poster confirmed the photos/videos show no one we serve and nothing identifying. */
  mediaConfirmed?: boolean;
}

interface CommunityCtx {
  posts: Post[];
  liked: Record<string, boolean>;
  toggleLike: (id: string) => void;
  /** Returns an error message, or null when the post was added. */
  addPost: (post: NewPost) => string | null;
  getPost: (id: string) => Post | undefined;
}

const Ctx = createContext<CommunityCtx | null>(null);

export function CommunityProvider({ children, initialPosts = SAMPLE_POSTS }: { children: ReactNode; initialPosts?: Post[] }) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [liked, setLiked] = useState<Record<string, boolean>>({});

  const toggleLike = useCallback((id: string) => setLiked((l) => ({ ...l, [id]: !l[id] })), []);

  const addPost = useCallback((p: NewPost) => {
    const text = p.text.trim();
    const media = p.media ?? [];
    // A photo or video can stand on its own, like any social feed; text-only posts need a few words.
    if (!media.length && text.length < 3) return 'Write a little more before posting.';
    if (text.length > 1000) return 'Posts can be up to 1,000 characters.';
    // Enforced here too, not only in the screen: no path can publish identifying details.
    if (findPrivacyIssues(text).length) return 'Remove the private details highlighted below.';
    const mediaError = validateMedia(media);
    if (mediaError) return mediaError;
    if (media.length && !p.mediaConfirmed) return 'Confirm your photos and videos keep the people you serve private.';
    setPosts((list) => [
      {
        id: `local-${Date.now()}`,
        author: p.author,
        initials: p.initials,
        color: '#92F5DD',
        verified: true,
        type: p.type,
        category: 'Your NGO',
        time: 'now',
        text,
        impact: p.impact,
        media: media.length ? media : undefined,
        likes: 0,
        comments: 0,
        following: true,
      },
      ...list,
    ]);
    return null;
  }, []);

  const getPost = useCallback((id: string) => posts.find((p) => p.id === id), [posts]);

  const value = useMemo(() => ({ posts, liked, toggleLike, addPost, getPost }), [posts, liked, toggleLike, addPost, getPost]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCommunity(): CommunityCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCommunity must be used inside CommunityProvider');
  return ctx;
}
