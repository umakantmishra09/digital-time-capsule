export type CapsuleStatus = 'collecting' | 'sealed' | 'unlocked';

export type OccasionType =
  | 'new_year_2027'
  | 'birthday'
  | 'anniversary'
  | 'friendship'
  | 'farewell'
  | 'graduation'
  | 'wedding'
  | 'family'
  | 'long_distance'
  | 'milestone'
  | 'self_future';

export type ThemePresetId =
  | 'midnight_gold'
  | 'warm_ivory'
  | 'autumn_amber'
  | 'twilight_rose';

export type DisplayIdentityMode = 'real' | 'anonymous';

export type MemoryType =
  | 'written'
  | 'photo'
  | 'voice'
  | 'video'
  | 'promise'
  | 'inside_joke';

export type MemoryStatus = 'draft' | 'submitted';

export type MediaKind = 'photo' | 'audio' | 'video';

export type MemoryCategory =
  | 'Friendship'
  | 'Love'
  | 'Family'
  | 'Adventure'
  | 'Funny moments'
  | 'Gratitude'
  | 'Growth'
  | 'Memories'
  | 'Future'
  | 'Other';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  timezone: string;
  createdAt: string;
}

export interface Capsule {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  occasionType: OccasionType;
  editionLabel: string;
  themePreset: ThemePresetId;
  coverUrl?: string;
  coverStoragePath?: string;
  invitationMessage: string;
  inviteSlug: string;
  status: CapsuleStatus;
  timezone: string;
  sealAt: string; // UTC ISO
  revealAt: string; // UTC ISO
  maxMemoriesPerContributor: number;
  allowPostRevealContributions: boolean;
  sealedAt?: string | null;
  unlockedAt?: string | null;
  firstOpenedAt?: string | null;
  revealOrderSeed: number;
  deletedAt?: string | null;
  purgeAfter?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Contributor {
  id: string;
  capsuleId: string;
  realName: string; // ALWAYS stored privately
  displayMode: DisplayIdentityMode;
  email?: string | null;
  relationshipNote?: string | null;
  createdAt: string;
}

/**
 * Owner-safe contributor summary shown BEFORE reveal.
 * Strictly contains NO memory content, captions, media, or previews.
 */
export interface OwnerContributorSummary {
  id: string;
  realName: string;
  displayMode: DisplayIdentityMode;
  relationshipNote?: string | null;
  joinedAt: string;
  submittedCount: number;
  draftCount: number;
}

export interface OwnerCapsuleStats {
  contributorCount: number;
  submittedMemoryCount: number;
  draftCount: number;
  contributors: OwnerContributorSummary[];
  isUnlocked: boolean;
  serverTime: string;
}

export interface PublicCapsuleSummary {
  id: string;
  ownerName: string;
  title: string;
  occasionType: OccasionType;
  editionLabel: string;
  themePreset: ThemePresetId;
  coverUrl?: string;
  invitationMessage: string;
  inviteSlug: string;
  status: CapsuleStatus;
  timezone: string;
  sealAt: string;
  revealAt: string;
  maxMemoriesPerContributor: number;
  allowPostRevealContributions: boolean;
  contributorCount: number;
  submittedMemoryCount: number;
  serverTime: string;
}

export interface MemoryMediaItem {
  id: string;
  memoryId?: string;
  mediaType: MediaKind;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds?: number | null;
  caption?: string | null;
  displayOrder: number;
  storagePath?: string;
  /** Live object URL or signed URL (only available to contributor owner or post-reveal) */
  url?: string;
  /** Optional local IndexedDB key in Sandbox Mode */
  localBlobKey?: string;
}

export interface MemoryRecord {
  id: string;
  capsuleId: string;
  contributorId: string;
  memoryType: MemoryType;
  category: MemoryCategory;
  title: string;
  promptUsed?: string | null;
  body: string;
  punchline?: string | null;
  promiseDate?: string | null;
  memoryDate?: string | null;
  status: MemoryStatus;
  isPostReveal: boolean;
  media: MemoryMediaItem[];
  submittedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RevealedMemory extends MemoryRecord {
  displayAuthor: string;
  isAnonymous: boolean;
  isFavorite: boolean;
}

export interface AppNotification {
  id: string;
  capsuleId?: string | null;
  kind:
    | 'capsule_created'
    | 'contributor_joined'
    | 'memory_submitted'
    | 'capsule_sealed'
    | 'capsule_unlocked'
    | 'post_reveal_memory';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface CapsuleEvent {
  id: string;
  capsuleId: string;
  actorType: 'owner' | 'contributor' | 'system';
  eventType: string;
  summary: string;
  createdAt: string;
}

export interface ContributorSessionPayload {
  continuationToken: string;
  contributor: Contributor;
  capsule: PublicCapsuleSummary;
  memories: MemoryRecord[];
  canEdit: boolean;
}

export type BackendMode = 'supabase' | 'sandbox';
