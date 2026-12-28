/**
 * Local Sandbox Store (used ONLY when Supabase env credentials are absent).
 * Mirrors every backend rule strictly:
 *  - Owner cannot read memory contents or media before reveal
 *  - Max 6 memories per contributor per capsule (one for every memory type, including Inside Joke!)
 *  - Max 10 photos per memory with mandatory captions
 *  - Private continuation tokens stored hashed
 *  - Soft delete with 30-day recovery
 *  - Automatic lifecycle check on trusted time (plus explicit Sandbox Preview unlock)
 */

import {
  NEW_YEAR_2027_REVEAL_UTC,
  NEW_YEAR_2027_SEAL_UTC,
  NEW_YEAR_2027_TIMEZONE,
  UPLOAD_LIMITS,
} from '@/lib/constants';
import { deterministicShuffle, generateId, generateToken, slugifyTitle } from '@/lib/utils';
import type {
  AppNotification,
  Capsule,
  CapsuleEvent,
  Contributor,
  ContributorSessionPayload,
  DisplayIdentityMode,
  MemoryMediaItem,
  MemoryRecord,
  OwnerCapsuleStats,
  PublicCapsuleSummary,
  RevealedMemory,
  ThemePresetId,
  UserProfile,
} from '@/types';
import { deleteMediaBlob, putMediaBlob, resolveMediaBlobUrl } from './mediaBlobStore';

const STORAGE_KEY = 'dtc_sandbox_state_v1';
const SESSION_KEY = 'dtc_sandbox_session_v1';

interface SandboxUser extends UserProfile {
  passwordHash: string;
}

interface TokenEntry {
  tokenHash: string;
  contributorId: string;
  capsuleId: string;
  createdAt: string;
}

interface FavoriteEntry {
  ownerId: string;
  capsuleId: string;
  memoryId: string;
  createdAt: string;
}

interface SandboxState {
  users: SandboxUser[];
  capsules: Capsule[];
  contributors: Contributor[];
  tokens: TokenEntry[];
  memories: MemoryRecord[];
  favorites: FavoriteEntry[];
  notifications: (AppNotification & { recipientUserId: string })[];
  events: CapsuleEvent[];
}

const emptyState = (): SandboxState => ({
  users: [],
  capsules: [],
  contributors: [],
  tokens: [],
  memories: [],
  favorites: [],
  notifications: [],
  events: [],
});

async function hashText(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function loadState(): SandboxState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<SandboxState>;
    const capsules = (parsed.capsules ?? []).map((cap) => ({
      ...cap,
      maxMemoriesPerContributor: Math.max(6, cap.maxMemoriesPerContributor || 6),
    }));
    return {
      ...emptyState(),
      ...parsed,
      capsules,
    };
  } catch {
    return emptyState();
  }
}

function saveState(state: SandboxState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function syncLifecycle(state: SandboxState): boolean {
  const nowMs = Date.now();
  let changed = false;
  for (const cap of state.capsules) {
    if (cap.deletedAt) continue;
    if (cap.status === 'collecting' && nowMs >= new Date(cap.sealAt).getTime()) {
      cap.status = 'sealed';
      cap.sealedAt = new Date().toISOString();
      cap.updatedAt = cap.sealedAt;
      state.events.unshift({
        id: generateId('evt'),
        capsuleId: cap.id,
        actorType: 'system',
        eventType: 'capsule_sealed',
        summary: 'Capsule automatically sealed at collection deadline',
        createdAt: cap.sealedAt,
      });
      state.notifications.unshift({
        id: generateId('ntf'),
        capsuleId: cap.id,
        recipientUserId: cap.ownerId,
        kind: 'capsule_sealed',
        title: 'Your capsule is now sealed',
        message: `"${cap.title}" has closed its doors. The reveal is moments away.`,
        isRead: false,
        createdAt: cap.sealedAt,
      });
      changed = true;
    }
    if (cap.status === 'sealed' && nowMs >= new Date(cap.revealAt).getTime()) {
      cap.status = 'unlocked';
      cap.unlockedAt = new Date().toISOString();
      cap.updatedAt = cap.unlockedAt;
      state.events.unshift({
        id: generateId('evt'),
        capsuleId: cap.id,
        actorType: 'system',
        eventType: 'capsule_unlocked',
        summary: 'Capsule automatically unlocked at scheduled reveal time',
        createdAt: cap.unlockedAt,
      });
      state.notifications.unshift({
        id: generateId('ntf'),
        capsuleId: cap.id,
        recipientUserId: cap.ownerId,
        kind: 'capsule_unlocked',
        title: 'Your time capsule is ready to open',
        message: `The wait is over. "${cap.title}" is unlocked and waiting for you.`,
        isRead: false,
        createdAt: cap.unlockedAt,
      });
      changed = true;
    }
  }
  if (changed) saveState(state);
  return changed;
}

async function hydrateMediaUrls(memories: MemoryRecord[]): Promise<MemoryRecord[]> {
  return Promise.all(
    memories.map(async (m) => ({
      ...m,
      media: await Promise.all(
        m.media.map(async (item) => {
          if (item.localBlobKey) {
            const url = await resolveMediaBlobUrl(item.localBlobKey);
            return { ...item, url: url ?? item.url };
          }
          return item;
        })
      ),
    }))
  );
}

function makeKeepsakeArtworkDataUrl(title: string, hueA: string, hueB: string, accent: string): string {
  const safe = title.replace(/[<>&'"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${hueA}" />
        <stop offset="100%" stop-color="${hueB}" />
      </linearGradient>
      <radialGradient id="glow" cx="68%" cy="28%" r="48%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="560" fill="url(#g)"/>
    <rect width="800" height="560" fill="url(#glow)"/>
    <circle cx="560" cy="170" r="110" fill="none" stroke="${accent}" stroke-opacity="0.28" stroke-width="1.5"/>
    <circle cx="560" cy="170" r="148" fill="none" stroke="${accent}" stroke-opacity="0.16" stroke-width="1"/>
    <path d="M0 430 Q 220 350 460 420 T 800 385 L 800 560 L 0 560 Z" fill="#101522" fill-opacity="0.32"/>
    <circle cx="140" cy="120" r="2.2" fill="#F5F0E6" fill-opacity="0.7"/>
    <circle cx="290" cy="90" r="1.5" fill="#F5F0E6" fill-opacity="0.5"/>
    <circle cx="430" cy="150" r="2" fill="#F5F0E6" fill-opacity="0.55"/>
    <circle cx="690" cy="280" r="1.8" fill="#F5F0E6" fill-opacity="0.45"/>
    <text x="56" y="492" fill="#F5F0E6" fill-opacity="0.9" font-family="Georgia, serif" font-style="italic" font-size="30">${safe}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// =============================================================================
// Auth
// =============================================================================

export function getSandboxCurrentUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { userId } = JSON.parse(raw) as { userId: string };
    const state = loadState();
    const user = state.users.find((u) => u.id === userId);
    if (!user) return null;
    const { passwordHash: _p, ...profile } = user;
    return profile;
  } catch {
    return null;
  }
}

export async function sandboxSignUp(
  fullName: string,
  email: string,
  password: string
): Promise<UserProfile> {
  const state = loadState();
  const normalized = email.trim().toLowerCase();
  if (state.users.some((u) => u.email === normalized)) {
    throw new Error('An account with this email already exists in your local sandbox.');
  }
  const user: SandboxUser = {
    id: generateId('usr'),
    email: normalized,
    fullName: fullName.trim(),
    timezone: NEW_YEAR_2027_TIMEZONE,
    createdAt: new Date().toISOString(),
    passwordHash: await hashText(password),
  };
  state.users.push(user);
  saveState(state);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
  const { passwordHash: _p, ...profile } = user;
  return profile;
}

export async function sandboxSignIn(email: string, password: string): Promise<UserProfile> {
  const state = loadState();
  const normalized = email.trim().toLowerCase();
  const user = state.users.find((u) => u.email === normalized);
  if (!user || user.passwordHash !== (await hashText(password))) {
    throw new Error('Invalid email or password.');
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
  const { passwordHash: _p, ...profile } = user;
  return profile;
}

export function sandboxSignOut() {
  localStorage.removeItem(SESSION_KEY);
}

// =============================================================================
// Capsules (Owner)
// =============================================================================

export function sandboxListOwnerCapsules(ownerId: string, includeDeleted = false): Capsule[] {
  const state = loadState();
  syncLifecycle(state);
  return state.capsules
    .filter((c) => c.ownerId === ownerId && (includeDeleted ? Boolean(c.deletedAt) : !c.deletedAt))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function sandboxGetOwnerCapsule(ownerId: string, capsuleId: string): Capsule | null {
  const state = loadState();
  syncLifecycle(state);
  return state.capsules.find((c) => c.id === capsuleId && c.ownerId === ownerId) ?? null;
}

export async function sandboxCreateCapsule(
  ownerId: string,
  input: {
    ownerName: string;
    title: string;
    themePreset: ThemePresetId;
    invitationMessage: string;
    coverFile?: File | null;
  }
): Promise<Capsule> {
  const state = loadState();
  const now = new Date().toISOString();
  const id = generateId('cap');

  let coverUrl: string | undefined;
  if (input.coverFile) {
    const key = `cover_${id}`;
    await putMediaBlob(key, input.coverFile);
    coverUrl = await resolveMediaBlobUrl(key);
  }

  const capsule: Capsule = {
    id,
    ownerId,
    ownerName: input.ownerName.trim(),
    title: input.title.trim(),
    occasionType: 'new_year_2027',
    editionLabel: 'New Year 2027',
    themePreset: input.themePreset,
    coverUrl,
    coverStoragePath: input.coverFile ? `cover_${id}` : undefined,
    invitationMessage: input.invitationMessage.trim(),
    inviteSlug: slugifyTitle(input.title),
    status: 'collecting',
    timezone: NEW_YEAR_2027_TIMEZONE,
    sealAt: NEW_YEAR_2027_SEAL_UTC,
    revealAt: NEW_YEAR_2027_REVEAL_UTC,
    maxMemoriesPerContributor: UPLOAD_LIMITS.maxMemoriesPerContributor,
    allowPostRevealContributions: false,
    revealOrderSeed: Math.floor(Math.random() * 2147483647),
    createdAt: now,
    updatedAt: now,
  };

  state.capsules.unshift(capsule);
  state.events.unshift({
    id: generateId('evt'),
    capsuleId: capsule.id,
    actorType: 'owner',
    eventType: 'capsule_created',
    summary: `Created "${capsule.title}" for New Year 2027`,
    createdAt: now,
  });
  state.notifications.unshift({
    id: generateId('ntf'),
    capsuleId: capsule.id,
    recipientUserId: ownerId,
    kind: 'capsule_created',
    title: 'Your capsule is ready',
    message: `Share your invitation link so the people who matter can fill "${capsule.title}".`,
    isRead: false,
    createdAt: now,
  });
  saveState(state);
  return capsule;
}

export async function sandboxUpdateCapsule(
  ownerId: string,
  capsuleId: string,
  patch: Partial<Pick<Capsule, 'ownerName' | 'title' | 'themePreset' | 'invitationMessage' | 'allowPostRevealContributions'>> & {
    coverFile?: File | null;
  }
): Promise<Capsule> {
  const state = loadState();
  syncLifecycle(state);
  const cap = state.capsules.find((c) => c.id === capsuleId && c.ownerId === ownerId);
  if (!cap) throw new Error('Capsule not found');

  if (patch.allowPostRevealContributions && cap.status !== 'unlocked') {
    throw new Error('Post-reveal contributions can only be enabled after unlock.');
  }

  if (patch.coverFile) {
    const key = `cover_${cap.id}`;
    await putMediaBlob(key, patch.coverFile);
    cap.coverStoragePath = key;
    cap.coverUrl = await resolveMediaBlobUrl(key);
  }

  if (patch.ownerName !== undefined) cap.ownerName = patch.ownerName.trim();
  if (patch.title !== undefined) cap.title = patch.title.trim();
  if (patch.themePreset !== undefined) cap.themePreset = patch.themePreset;
  if (patch.invitationMessage !== undefined) cap.invitationMessage = patch.invitationMessage.trim();
  if (patch.allowPostRevealContributions !== undefined) {
    cap.allowPostRevealContributions = patch.allowPostRevealContributions;
  }
  cap.updatedAt = new Date().toISOString();
  saveState(state);
  return cap;
}

export function sandboxSoftDeleteCapsule(ownerId: string, capsuleId: string) {
  const state = loadState();
  const cap = state.capsules.find((c) => c.id === capsuleId && c.ownerId === ownerId);
  if (!cap) throw new Error('Capsule not found');
  const now = new Date();
  cap.deletedAt = now.toISOString();
  cap.purgeAfter = new Date(now.getTime() + 30 * 86400 * 1000).toISOString();
  state.events.unshift({
    id: generateId('evt'),
    capsuleId: cap.id,
    actorType: 'owner',
    eventType: 'deleted',
    summary: 'Capsule moved to recovery bin (30-day retention)',
    createdAt: cap.deletedAt,
  });
  saveState(state);
}

export function sandboxRestoreCapsule(ownerId: string, capsuleId: string) {
  const state = loadState();
  const cap = state.capsules.find((c) => c.id === capsuleId && c.ownerId === ownerId);
  if (!cap) throw new Error('Capsule not found');
  cap.deletedAt = null;
  cap.purgeAfter = null;
  state.events.unshift({
    id: generateId('evt'),
    capsuleId: cap.id,
    actorType: 'owner',
    eventType: 'restored',
    summary: 'Capsule restored from recovery bin',
    createdAt: new Date().toISOString(),
  });
  saveState(state);
}

export function sandboxPermanentlyDeleteCapsule(ownerId: string, capsuleId: string) {
  const state = loadState();
  const cap = state.capsules.find((c) => c.id === capsuleId && c.ownerId === ownerId);
  if (!cap) return;
  const mems = state.memories.filter((m) => m.capsuleId === capsuleId);
  for (const m of mems) {
    for (const item of m.media) {
      if (item.localBlobKey) void deleteMediaBlob(item.localBlobKey);
    }
  }
  state.capsules = state.capsules.filter((c) => c.id !== capsuleId);
  state.contributors = state.contributors.filter((c) => c.capsuleId !== capsuleId);
  state.tokens = state.tokens.filter((t) => t.capsuleId !== capsuleId);
  state.memories = state.memories.filter((m) => m.capsuleId !== capsuleId);
  state.favorites = state.favorites.filter((f) => f.capsuleId !== capsuleId);
  state.events = state.events.filter((e) => e.capsuleId !== capsuleId);
  state.notifications = state.notifications.filter((n) => n.capsuleId !== capsuleId);
  saveState(state);
}

/**
 * Resolve cover URL (including persisted IndexedDB cover blobs).
 */
export async function resolveCapsuleCover(capsule: Capsule): Promise<Capsule> {
  if (capsule.coverStoragePath && capsule.coverStoragePath.startsWith('cover_')) {
    const url = await resolveMediaBlobUrl(capsule.coverStoragePath);
    if (url) return { ...capsule, coverUrl: url };
  }
  return capsule;
}

/**
 * STRICT OWNER-BLIND STATS:
 * Returns contributor identities & counts only — ZERO memory text, titles, captions, or media.
 */
export function sandboxGetOwnerStats(ownerId: string, capsuleId: string): OwnerCapsuleStats {
  const state = loadState();
  syncLifecycle(state);
  const cap = state.capsules.find((c) => c.id === capsuleId && c.ownerId === ownerId);
  if (!cap) throw new Error('Capsule not found');

  const cts = state.contributors.filter((c) => c.capsuleId === capsuleId);
  const mems = state.memories.filter((m) => m.capsuleId === capsuleId);

  return {
    contributorCount: cts.length,
    submittedMemoryCount: mems.filter((m) => m.status === 'submitted').length,
    draftCount: mems.filter((m) => m.status === 'draft').length,
    contributors: cts
      .map((ct) => ({
        id: ct.id,
        realName: ct.realName,
        displayMode: ct.displayMode,
        relationshipNote: ct.relationshipNote,
        joinedAt: ct.createdAt,
        submittedCount: mems.filter((m) => m.contributorId === ct.id && m.status === 'submitted').length,
        draftCount: mems.filter((m) => m.contributorId === ct.id && m.status === 'draft').length,
      }))
      .sort((a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime()),
    isUnlocked: cap.status === 'unlocked' && Date.now() >= new Date(cap.revealAt).getTime(),
    serverTime: new Date().toISOString(),
  };
}

// =============================================================================
// Public Invite & Contributor Flows
// =============================================================================

export async function sandboxGetPublicSummary(slug: string): Promise<PublicCapsuleSummary | null> {
  const state = loadState();
  syncLifecycle(state);
  const cap = state.capsules.find(
    (c) => c.inviteSlug === slug.trim().toLowerCase() && !c.deletedAt
  );
  if (!cap) return null;
  const resolved = await resolveCapsuleCover(cap);
  return {
    id: resolved.id,
    ownerName: resolved.ownerName,
    title: resolved.title,
    occasionType: resolved.occasionType,
    editionLabel: resolved.editionLabel,
    themePreset: resolved.themePreset,
    coverUrl: resolved.coverUrl,
    invitationMessage: resolved.invitationMessage,
    inviteSlug: resolved.inviteSlug,
    status: resolved.status,
    timezone: resolved.timezone,
    sealAt: resolved.sealAt,
    revealAt: resolved.revealAt,
    maxMemoriesPerContributor: resolved.maxMemoriesPerContributor,
    allowPostRevealContributions: resolved.allowPostRevealContributions,
    contributorCount: state.contributors.filter((c) => c.capsuleId === cap.id).length,
    submittedMemoryCount: state.memories.filter((m) => m.capsuleId === cap.id && m.status === 'submitted').length,
    serverTime: new Date().toISOString(),
  };
}

export async function sandboxCreateContributorSession(input: {
  slug: string;
  realName: string;
  displayMode: DisplayIdentityMode;
  email?: string;
  relationshipNote?: string;
}): Promise<ContributorSessionPayload> {
  const state = loadState();
  syncLifecycle(state);
  const cap = state.capsules.find(
    (c) => c.inviteSlug === input.slug.trim().toLowerCase() && !c.deletedAt
  );
  if (!cap) throw new Error('Invitation link not found.');

  const canWrite =
    (cap.status === 'collecting' && Date.now() < new Date(cap.sealAt).getTime()) ||
    (cap.status === 'unlocked' && cap.allowPostRevealContributions);
  if (!canWrite) throw new Error('This capsule is sealed and no longer accepting contributions.');

  const now = new Date().toISOString();
  const contributor: Contributor = {
    id: generateId('ctr'),
    capsuleId: cap.id,
    realName: input.realName.trim(),
    displayMode: input.displayMode,
    email: input.email?.trim().toLowerCase() || null,
    relationshipNote: input.relationshipNote?.trim() || null,
    createdAt: now,
  };
  const rawToken = generateToken(20);
  const tokenHash = await hashText(rawToken);

  state.contributors.push(contributor);
  state.tokens.push({
    tokenHash,
    contributorId: contributor.id,
    capsuleId: cap.id,
    createdAt: now,
  });
  state.events.unshift({
    id: generateId('evt'),
    capsuleId: cap.id,
    actorType: 'contributor',
    eventType: 'contributor_joined',
    summary: `${contributor.realName} joined the capsule`,
    createdAt: now,
  });
  state.notifications.unshift({
    id: generateId('ntf'),
    capsuleId: cap.id,
    recipientUserId: cap.ownerId,
    kind: 'contributor_joined',
    title: 'Someone stepped into your capsule',
    message: `${contributor.realName} started crafting a memory for "${cap.title}".`,
    isRead: false,
    createdAt: now,
  });
  saveState(state);

  const summary = (await sandboxGetPublicSummary(cap.inviteSlug))!;
  return {
    continuationToken: rawToken,
    contributor,
    capsule: summary,
    memories: [],
    canEdit: canWrite,
  };
}

export async function sandboxGetContributorSession(rawToken: string): Promise<ContributorSessionPayload> {
  const state = loadState();
  syncLifecycle(state);
  const hash = await hashText(rawToken);
  const entry = state.tokens.find((t) => t.tokenHash === hash);
  if (!entry) throw new Error('Invalid or unrecognized continuation link.');

  const contributor = state.contributors.find((c) => c.id === entry.contributorId);
  const cap = state.capsules.find((c) => c.id === entry.capsuleId && !c.deletedAt);
  if (!contributor || !cap) throw new Error('Capsule or contributor record no longer exists.');

  const canEdit =
    (cap.status === 'collecting' && Date.now() < new Date(cap.sealAt).getTime()) ||
    (cap.status === 'unlocked' && cap.allowPostRevealContributions);

  const rawMemories = state.memories
    .filter((m) => m.capsuleId === cap.id && m.contributorId === contributor.id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  return {
    continuationToken: rawToken,
    contributor,
    capsule: (await sandboxGetPublicSummary(cap.inviteSlug))!,
    memories: await hydrateMediaUrls(rawMemories),
    canEdit,
  };
}

export async function sandboxSaveMemory(
  rawToken: string,
  memory: Omit<MemoryRecord, 'id' | 'capsuleId' | 'contributorId' | 'isPostReveal' | 'createdAt' | 'updatedAt' | 'media'> & {
    id?: string;
    media: Array<MemoryMediaItem & { file?: File | Blob }>;
  },
  targetStatus: 'draft' | 'submitted'
): Promise<MemoryRecord> {
  const state = loadState();
  syncLifecycle(state);
  const hash = await hashText(rawToken);
  const entry = state.tokens.find((t) => t.tokenHash === hash);
  if (!entry) throw new Error('Invalid continuation token.');

  const cap = state.capsules.find((c) => c.id === entry.capsuleId && !c.deletedAt);
  if (!cap) throw new Error('Capsule not found.');

  const isCollecting = cap.status === 'collecting' && Date.now() < new Date(cap.sealAt).getTime();
  const isPostReveal = cap.status === 'unlocked' && cap.allowPostRevealContributions;
  if (!isCollecting && !isPostReveal) {
    throw new Error('This capsule is sealed and cannot accept edits.');
  }

  const existingCount = state.memories.filter(
    (m) => m.capsuleId === cap.id && m.contributorId === entry.contributorId && m.id !== memory.id
  ).length;
  if (existingCount >= cap.maxMemoriesPerContributor) {
    throw new Error(`Maximum of ${cap.maxMemoriesPerContributor} memories per contributor reached.`);
  }

  if (targetStatus === 'submitted') {
    if (memory.memoryType === 'photo') {
      const photos = memory.media.filter((m) => m.mediaType === 'photo');
      if (photos.length === 0) throw new Error('Add at least one photograph before submitting.');
      if (photos.length > UPLOAD_LIMITS.maxPhotosPerMemory) {
        throw new Error(`Maximum ${UPLOAD_LIMITS.maxPhotosPerMemory} photographs allowed per memory.`);
      }
      if (photos.some((p) => !p.caption || !p.caption.trim())) {
        throw new Error('Every photograph requires a caption.');
      }
    }
    if (memory.memoryType === 'voice' && !memory.media.some((m) => m.mediaType === 'audio')) {
      throw new Error('Record or upload a voice note before submitting.');
    }
    if (memory.memoryType === 'video' && !memory.media.some((m) => m.mediaType === 'video')) {
      throw new Error('Upload a short video clip before submitting.');
    }
    if (
      (memory.memoryType === 'written' || memory.memoryType === 'promise' || memory.memoryType === 'inside_joke') &&
      !memory.body.trim()
    ) {
      throw new Error('Write your memory before submitting.');
    }
  }

  const now = new Date().toISOString();
  const memoryId = memory.id || generateId('mem');

  // Persist real uploaded/recorded blobs in IndexedDB
  const savedMedia: MemoryMediaItem[] = [];
  for (let i = 0; i < memory.media.length; i++) {
    const item = memory.media[i];
    let localBlobKey = item.localBlobKey;
    if (item.file) {
      localBlobKey = `media_${memoryId}_${item.id}`;
      await putMediaBlob(localBlobKey, item.file);
    }
    savedMedia.push({
      id: item.id,
      memoryId,
      mediaType: item.mediaType,
      fileName: item.fileName,
      mimeType: item.mimeType,
      sizeBytes: item.sizeBytes,
      durationSeconds: item.durationSeconds ?? null,
      caption: item.caption ?? null,
      displayOrder: i,
      localBlobKey,
      url: localBlobKey ? undefined : item.url,
    });
  }

  const existingIdx = state.memories.findIndex(
    (m) => m.id === memoryId && m.contributorId === entry.contributorId
  );

  const wasSubmitted = existingIdx >= 0 && state.memories[existingIdx].status === 'submitted';

  const record: MemoryRecord = {
    id: memoryId,
    capsuleId: cap.id,
    contributorId: entry.contributorId,
    memoryType: memory.memoryType,
    category: memory.category,
    title: memory.title.trim(),
    promptUsed: memory.promptUsed ?? null,
    body: memory.body,
    punchline: memory.punchline ?? null,
    promiseDate: memory.promiseDate ?? null,
    memoryDate: memory.memoryDate ?? null,
    status: targetStatus,
    isPostReveal: existingIdx >= 0 ? state.memories[existingIdx].isPostReveal : isPostReveal,
    media: savedMedia,
    submittedAt: targetStatus === 'submitted' ? (wasSubmitted ? state.memories[existingIdx].submittedAt : now) : null,
    createdAt: existingIdx >= 0 ? state.memories[existingIdx].createdAt : now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    state.memories[existingIdx] = record;
  } else {
    state.memories.push(record);
  }

  if (targetStatus === 'submitted' && !wasSubmitted) {
    state.events.unshift({
      id: generateId('evt'),
      capsuleId: cap.id,
      actorType: 'contributor',
      eventType: isPostReveal ? 'post_reveal_added' : 'memory_submitted',
      summary: isPostReveal ? 'A new memory joined the open archive' : 'A memory was tucked inside the capsule',
      createdAt: now,
    });
    state.notifications.unshift({
      id: generateId('ntf'),
      capsuleId: cap.id,
      recipientUserId: cap.ownerId,
      kind: isPostReveal ? 'post_reveal_memory' : 'memory_submitted',
      title: isPostReveal ? 'A new memory joined the archive' : 'A new memory was tucked inside',
      message: `Someone just contributed a memory to "${cap.title}". It stays sealed until reveal.`,
      isRead: false,
      createdAt: now,
    });
  }

  saveState(state);
  return (await hydrateMediaUrls([record]))[0];
}

export async function sandboxDeleteContributorMemory(rawToken: string, memoryId: string) {
  const state = loadState();
  syncLifecycle(state);
  const hash = await hashText(rawToken);
  const entry = state.tokens.find((t) => t.tokenHash === hash);
  if (!entry) throw new Error('Invalid continuation token.');
  const cap = state.capsules.find((c) => c.id === entry.capsuleId);
  if (!cap || cap.status !== 'collecting' || Date.now() >= new Date(cap.sealAt).getTime()) {
    throw new Error('Memories can only be deleted before the capsule seals.');
  }
  const target = state.memories.find(
    (m) => m.id === memoryId && m.contributorId === entry.contributorId
  );
  if (target) {
    for (const item of target.media) {
      if (item.localBlobKey) void deleteMediaBlob(item.localBlobKey);
    }
  }
  state.memories = state.memories.filter(
    (m) => !(m.id === memoryId && m.contributorId === entry.contributorId)
  );
  saveState(state);
}

// =============================================================================
// Reveal, Archive, Favorites, Notifications, Events
// =============================================================================

export async function sandboxGetRevealedMemories(
  ownerId: string,
  capsuleId: string
): Promise<RevealedMemory[]> {
  const state = loadState();
  syncLifecycle(state);
  const cap = state.capsules.find((c) => c.id === capsuleId && c.ownerId === ownerId && !c.deletedAt);
  if (!cap) throw new Error('Capsule not found.');

  // Strictly enforce unlock gate even in Sandbox Mode
  if (cap.status !== 'unlocked' || Date.now() < new Date(cap.revealAt).getTime()) {
    throw new Error('This capsule is still sealed until its scheduled reveal time.');
  }

  if (!cap.firstOpenedAt) {
    cap.firstOpenedAt = new Date().toISOString();
    state.events.unshift({
      id: generateId('evt'),
      capsuleId: cap.id,
      actorType: 'owner',
      eventType: 'reveal_viewed',
      summary: 'Owner opened the capsule reveal',
      createdAt: cap.firstOpenedAt,
    });
    saveState(state);
  }

  const submitted = state.memories.filter((m) => m.capsuleId === capsuleId && m.status === 'submitted');
  const hydrated = await hydrateMediaUrls(submitted);
  const shuffled = deterministicShuffle(hydrated, cap.revealOrderSeed);

  return shuffled.map((m) => {
    const ct = state.contributors.find((c) => c.id === m.contributorId);
    const isAnon = !ct || ct.displayMode === 'anonymous';
    const isFav = state.favorites.some((f) => f.ownerId === ownerId && f.memoryId === m.id);
    return {
      ...m,
      displayAuthor: isAnon ? 'Anonymous' : ct.realName,
      isAnonymous: isAnon,
      isFavorite: isFav,
    };
  });
}

export function sandboxToggleFavorite(ownerId: string, capsuleId: string, memoryId: string): boolean {
  const state = loadState();
  const idx = state.favorites.findIndex((f) => f.ownerId === ownerId && f.memoryId === memoryId);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
    saveState(state);
    return false;
  }
  state.favorites.push({
    ownerId,
    capsuleId,
    memoryId,
    createdAt: new Date().toISOString(),
  });
  saveState(state);
  return true;
}

export function sandboxListNotifications(ownerId: string, capsuleId?: string): AppNotification[] {
  const state = loadState();
  return state.notifications
    .filter((n) => n.recipientUserId === ownerId && (!capsuleId || n.capsuleId === capsuleId))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function sandboxMarkNotificationRead(ownerId: string, notificationId: string) {
  const state = loadState();
  const n = state.notifications.find((x) => x.id === notificationId && x.recipientUserId === ownerId);
  if (n) {
    n.isRead = true;
    saveState(state);
  }
}

export function sandboxMarkAllNotificationsRead(ownerId: string) {
  const state = loadState();
  for (const n of state.notifications) {
    if (n.recipientUserId === ownerId) n.isRead = true;
  }
  saveState(state);
}

export function sandboxListEvents(ownerId: string, capsuleId: string): CapsuleEvent[] {
  const state = loadState();
  const cap = state.capsules.find((c) => c.id === capsuleId && c.ownerId === ownerId);
  if (!cap) return [];
  return state.events
    .filter((e) => e.capsuleId === capsuleId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * SANDBOX-ONLY helper: Creates a richly crafted sample capsule in two states
 * (one active New Year 2027 capsule collecting memories, and one preview-unlocked
 * archive capsule) so users evaluating without Supabase credentials can experience
 * every single stage including the cinematic reveal.
 */
export async function sandboxSeedDemoWorkspace(ownerId: string, ownerName: string): Promise<{
  collectingCapsule: Capsule;
  unlockedCapsule: Capsule;
}> {
  const state = loadState();
  const now = new Date().toISOString();

  const existingDemo = state.capsules.find(
    (c) => c.ownerId === ownerId && c.title === 'Letters Before Midnight 2027'
  );
  const existingUnlocked = state.capsules.find(
    (c) => c.ownerId === ownerId && c.title === 'Our Quiet Year (Sample Reveal)'
  );
  if (existingDemo && existingUnlocked) {
    return { collectingCapsule: existingDemo, unlockedCapsule: existingUnlocked };
  }

  // 1. Live New Year 2027 collecting capsule (owner CANNOT see the 3 sealed notes!)
  const collectingId = generateId('cap');
  const collectingCapsule: Capsule = {
    id: collectingId,
    ownerId,
    ownerName: ownerName || 'You',
    title: 'Letters Before Midnight 2027',
    occasionType: 'new_year_2027',
    editionLabel: 'New Year 2027',
    themePreset: 'midnight_gold',
    coverUrl: '/images/hero-capsule.jpg',
    invitationMessage:
      'Before 2026 turns into a memory, leave a note, a photograph, a voice message, or a joke only we understand. Nothing opens until midnight on January 1, 2027.',
    inviteSlug: `new-year-2027-${Math.random().toString(36).slice(2, 6)}`,
    status: 'collecting',
    timezone: NEW_YEAR_2027_TIMEZONE,
    sealAt: NEW_YEAR_2027_SEAL_UTC,
    revealAt: NEW_YEAR_2027_REVEAL_UTC,
    maxMemoriesPerContributor: 6,
    allowPostRevealContributions: false,
    revealOrderSeed: 20270101,
    createdAt: now,
    updatedAt: now,
  };

  const c1: Contributor = {
    id: generateId('ctr'),
    capsuleId: collectingId,
    realName: 'Ananya Sen',
    displayMode: 'real',
    email: 'ananya@example.com',
    relationshipNote: 'College roommate',
    createdAt: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
  };
  const c2: Contributor = {
    id: generateId('ctr'),
    capsuleId: collectingId,
    realName: 'Kabir Mehta',
    displayMode: 'anonymous',
    relationshipNote: 'Midnight chai partner',
    createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  };

  state.capsules.unshift(collectingCapsule);
  state.contributors.push(c1, c2);
  state.memories.push(
    {
      id: generateId('mem'),
      capsuleId: collectingId,
      contributorId: c1.id,
      memoryType: 'written',
      category: 'Gratitude',
      title: 'Sealed until midnight',
      body: 'Thank you for being the person who always remembers how I take my coffee and asks the real question after I say "I am fine." Happy New Year 2027.',
      status: 'submitted',
      isPostReveal: false,
      media: [],
      submittedAt: c1.createdAt,
      createdAt: c1.createdAt,
      updatedAt: c1.createdAt,
    },
    {
      id: generateId('mem'),
      capsuleId: collectingId,
      contributorId: c2.id,
      memoryType: 'inside_joke',
      category: 'Funny moments',
      title: 'Sealed until midnight',
      body: 'Never trust a shortcut marked "scenic route" after 11 PM in the rain. We still ended up laughing for two straight hours.',
      status: 'submitted',
      isPostReveal: false,
      media: [],
      submittedAt: c2.createdAt,
      createdAt: c2.createdAt,
      updatedAt: c2.createdAt,
    }
  );

  // 2. Sample UNLOCKED capsule (past reveal time) so the cinematic reveal & archive can be experienced today
  const unlockedId = generateId('cap');
  const pastSeal = new Date(Date.now() - 2 * 86400 * 1000).toISOString();
  const pastReveal = new Date(Date.now() - 86400 * 1000).toISOString();
  const unlockedCapsule: Capsule = {
    id: unlockedId,
    ownerId,
    ownerName: ownerName || 'You',
    title: 'Our Quiet Year (Sample Reveal)',
    occasionType: 'friendship',
    editionLabel: 'Sample Reveal Preview',
    themePreset: 'autumn_amber',
    coverUrl: makeKeepsakeArtworkDataUrl('Golden Hour Memories', '#2A2118', '#523B28', '#C9A66B'),
    invitationMessage:
      'A ready-to-open sample capsule demonstrating how the cinematic reveal, randomized cards, photo galleries, and living memory archive feel once unlocked.',
    inviteSlug: `sample-reveal-${Math.random().toString(36).slice(2, 6)}`,
    status: 'unlocked',
    timezone: NEW_YEAR_2027_TIMEZONE,
    sealAt: pastSeal,
    revealAt: pastReveal,
    sealedAt: pastSeal,
    unlockedAt: pastReveal,
    maxMemoriesPerContributor: 6,
    allowPostRevealContributions: true,
    revealOrderSeed: 98765,
    createdAt: new Date(Date.now() - 10 * 86400 * 1000).toISOString(),
    updatedAt: now,
  };

  const u1: Contributor = {
    id: generateId('ctr'),
    capsuleId: unlockedId,
    realName: 'Meera Iyer',
    displayMode: 'real',
    relationshipNote: 'Best friend since 2019',
    createdAt: new Date(Date.now() - 6 * 86400 * 1000).toISOString(),
  };
  const u2: Contributor = {
    id: generateId('ctr'),
    capsuleId: unlockedId,
    realName: 'Rohan Kapoor',
    displayMode: 'real',
    relationshipNote: 'Road trip co-pilot',
    createdAt: new Date(Date.now() - 5 * 86400 * 1000).toISOString(),
  };
  const u3: Contributor = {
    id: generateId('ctr'),
    capsuleId: unlockedId,
    realName: 'Devika Nair',
    displayMode: 'anonymous',
    relationshipNote: 'Late-night letter writer',
    createdAt: new Date(Date.now() - 4 * 86400 * 1000).toISOString(),
  };

  state.capsules.unshift(unlockedCapsule);
  state.contributors.push(u1, u2, u3);
  state.memories.push(
    {
      id: generateId('mem'),
      capsuleId: unlockedId,
      contributorId: u1.id,
      memoryType: 'written',
      category: 'Gratitude',
      title: 'On the days you thought nobody noticed',
      promptUsed: 'If they read this on a difficult day, what should they remember?',
      body: 'You have this quiet way of making every room softer the second you walk into it.\n\nRemember that rainy Tuesday when you waited outside the station with an umbrella and two warm buns just because my message sounded tired? I still think about that whenever I wonder what real friendship looks like.\n\nIf you ever open this feeling small or far away, please know you have left fingerprints on more hearts than you will ever realize.',
      memoryDate: '2026-08-19',
      status: 'submitted',
      isPostReveal: false,
      media: [],
      submittedAt: u1.createdAt,
      createdAt: u1.createdAt,
      updatedAt: u1.createdAt,
    },
    {
      id: generateId('mem'),
      capsuleId: unlockedId,
      contributorId: u2.id,
      memoryType: 'photo',
      category: 'Adventure',
      title: 'Two frames from the coastal drive',
      promptUsed: 'What do you remember most vividly about that day?',
      body: 'We missed the turn twice, ran out of playlist songs, and somehow caught the calmest sunset of the entire year.',
      memoryDate: '2026-10-04',
      status: 'submitted',
      isPostReveal: false,
      media: [
        {
          id: generateId('med'),
          mediaType: 'photo',
          fileName: 'harbor-dusk.svg',
          mimeType: 'image/svg+xml',
          sizeBytes: 4200,
          caption: 'The sky turned brass and indigo right as we stopped for tea.',
          displayOrder: 0,
          url: makeKeepsakeArtworkDataUrl('Harbor Dusk — Oct 2026', '#101522', '#2E3A54', '#C9A66B'),
        },
        {
          id: generateId('med'),
          mediaType: 'photo',
          fileName: 'bonfire-embers.svg',
          mimeType: 'image/svg+xml',
          sizeBytes: 4100,
          caption: 'Quiet laughter after the guitar string finally snapped.',
          displayOrder: 1,
          url: makeKeepsakeArtworkDataUrl('Late October Embers', '#2B1F18', '#5E3D26', '#E4B16E'),
        },
      ],
      submittedAt: u2.createdAt,
      createdAt: u2.createdAt,
      updatedAt: u2.createdAt,
    },
    {
      id: generateId('mem'),
      capsuleId: unlockedId,
      contributorId: u3.id,
      memoryType: 'promise',
      category: 'Future',
      title: 'A promise for five winters from now',
      promptUsed: 'Where should you both be in five years?',
      body: 'No matter which cities we end up calling home, we will pick one December weekend to cook way too much pasta, put our phones in a drawer, and reread every single line inside this capsule.',
      promiseDate: 'December 2031',
      status: 'submitted',
      isPostReveal: false,
      media: [],
      submittedAt: u3.createdAt,
      createdAt: u3.createdAt,
      updatedAt: u3.createdAt,
    },
    {
      id: generateId('mem'),
      capsuleId: unlockedId,
      contributorId: u2.id,
      memoryType: 'inside_joke',
      category: 'Funny moments',
      title: 'The Great Samosa Incident',
      promptUsed: 'What is the story behind this joke?',
      body: 'All I have to say is: "Wait — did you actually lock the keys inside the snack box?"',
      punchline: 'Three engineers, one flashlight, and a waiter who offered us a free chutney out of pure sympathy.',
      status: 'submitted',
      isPostReveal: false,
      media: [],
      submittedAt: u2.createdAt,
      createdAt: u2.createdAt,
      updatedAt: u2.createdAt,
    }
  );

  state.notifications.unshift(
    {
      id: generateId('ntf'),
      capsuleId: collectingId,
      recipientUserId: ownerId,
      kind: 'memory_submitted',
      title: 'Two memories sealed inside',
      message: 'Ananya Sen and Kabir Mehta contributed to "Letters Before Midnight 2027". Contents stay locked until reveal.',
      isRead: false,
      createdAt: now,
    },
    {
      id: generateId('ntf'),
      capsuleId: unlockedId,
      recipientUserId: ownerId,
      kind: 'capsule_unlocked',
      title: 'Sample Reveal is ready to open',
      message: 'Open "Our Quiet Year (Sample Reveal)" to experience the cinematic opening and living archive.',
      isRead: false,
      createdAt: now,
    }
  );

  state.events.unshift(
    {
      id: generateId('evt'),
      capsuleId: collectingId,
      actorType: 'contributor',
      eventType: 'contributor_joined',
      summary: 'Ananya Sen joined the capsule',
      createdAt: c1.createdAt,
    },
    {
      id: generateId('evt'),
      capsuleId: collectingId,
      actorType: 'contributor',
      eventType: 'contributor_joined',
      summary: 'Kabir Mehta joined the capsule',
      createdAt: c2.createdAt,
    }
  );

  saveState(state);
  return { collectingCapsule, unlockedCapsule };
}
