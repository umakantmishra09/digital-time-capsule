/**
 * Unified backend service facade.
 * - Routes to live Supabase Auth / PostgreSQL RPCs / Storage / Edge Functions when configured.
 * - Routes to the transparent Local Sandbox Store when no Supabase credentials are present.
 */

import {
  NEW_YEAR_2027_REVEAL_UTC,
  NEW_YEAR_2027_SEAL_UTC,
  NEW_YEAR_2027_TIMEZONE,
  UPLOAD_LIMITS,
} from '@/lib/constants';
import { slugifyTitle } from '@/lib/utils';
import type {
  AppNotification,
  Capsule,
  CapsuleEvent,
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
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import * as sb from './sandboxStore';

function mapDbCapsule(row: Record<string, unknown>, coverUrl?: string): Capsule {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    ownerName: String(row.owner_name),
    title: String(row.title),
    occasionType: row.occasion_type as Capsule['occasionType'],
    editionLabel: String(row.edition_label ?? 'New Year 2027'),
    themePreset: row.theme_preset as ThemePresetId,
    coverStoragePath: (row.cover_storage_path as string) || undefined,
    coverUrl: coverUrl || (row.cover_preset_url as string) || undefined,
    invitationMessage: String(row.invitation_message),
    inviteSlug: String(row.invite_slug),
    status: row.status as Capsule['status'],
    timezone: String(row.timezone ?? NEW_YEAR_2027_TIMEZONE),
    sealAt: String(row.seal_at),
    revealAt: String(row.reveal_at),
    maxMemoriesPerContributor: Number(row.max_memories_per_contributor ?? 6),
    allowPostRevealContributions: Boolean(row.allow_post_reveal_contributions),
    sealedAt: (row.sealed_at as string) ?? null,
    unlockedAt: (row.unlocked_at as string) ?? null,
    firstOpenedAt: (row.first_opened_at as string) ?? null,
    revealOrderSeed: Number(row.reveal_order_seed ?? 1),
    deletedAt: (row.deleted_at as string) ?? null,
    purgeAfter: (row.purge_after as string) ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export const capsuleService = {
  async listOwnerCapsules(ownerId: string, includeDeleted = false): Promise<Capsule[]> {
    if (!isSupabaseConfigured) {
      const caps = sb.sandboxListOwnerCapsules(ownerId, includeDeleted);
      return Promise.all(caps.map((c) => sb.resolveCapsuleCover(c)));
    }
    const client = getSupabaseClient()!;
    let query = client
      .from('capsules')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false });
    query = includeDeleted ? query.not('deleted_at', 'is', null) : query.is('deleted_at', null);
    const { data, error } = await query;
    if (error) throw error;

    return Promise.all(
      (data ?? []).map(async (row) => {
        let coverUrl: string | undefined;
        if (row.cover_storage_path) {
          const { data: signed } = await client.storage
            .from('capsule-covers')
            .createSignedUrl(row.cover_storage_path, 3600);
          coverUrl = signed?.signedUrl;
        }
        return mapDbCapsule(row, coverUrl);
      })
    );
  },

  async getOwnerCapsule(ownerId: string, capsuleId: string): Promise<Capsule | null> {
    if (!isSupabaseConfigured) {
      const cap = sb.sandboxGetOwnerCapsule(ownerId, capsuleId);
      return cap ? sb.resolveCapsuleCover(cap) : null;
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client
      .from('capsules')
      .select('*')
      .eq('id', capsuleId)
      .eq('owner_id', ownerId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    let coverUrl: string | undefined;
    if (data.cover_storage_path) {
      const { data: signed } = await client.storage
        .from('capsule-covers')
        .createSignedUrl(data.cover_storage_path, 3600);
      coverUrl = signed?.signedUrl;
    }
    return mapDbCapsule(data, coverUrl);
  },

  async createCapsule(
    ownerId: string,
    input: {
      ownerName: string;
      title: string;
      themePreset: ThemePresetId;
      invitationMessage: string;
      coverFile?: File | null;
    }
  ): Promise<Capsule> {
    if (!isSupabaseConfigured) {
      return sb.sandboxCreateCapsule(ownerId, input);
    }
    const client = getSupabaseClient()!;
    const inviteSlug = slugifyTitle(input.title);
    const { data, error } = await client
      .from('capsules')
      .insert({
        owner_id: ownerId,
        owner_name: input.ownerName.trim(),
        title: input.title.trim(),
        occasion_type: 'new_year_2027',
        edition_label: 'New Year 2027',
        theme_preset: input.themePreset,
        invitation_message: input.invitationMessage.trim(),
        invite_slug: inviteSlug,
        status: 'collecting',
        timezone: NEW_YEAR_2027_TIMEZONE,
        seal_at: NEW_YEAR_2027_SEAL_UTC,
        reveal_at: NEW_YEAR_2027_REVEAL_UTC,
        max_memories_per_contributor: UPLOAD_LIMITS.maxMemoriesPerContributor,
      })
      .select()
      .single();
    if (error) throw error;

    let coverUrl: string | undefined;
    if (input.coverFile) {
      const path = `${ownerId}/${data.id}/cover-${Date.now()}.jpg`;
      const { error: uploadErr } = await client.storage
        .from('capsule-covers')
        .upload(path, input.coverFile, { upsert: true });
      if (!uploadErr) {
        await client.from('capsules').update({ cover_storage_path: path }).eq('id', data.id);
        data.cover_storage_path = path;
        const { data: signed } = await client.storage.from('capsule-covers').createSignedUrl(path, 3600);
        coverUrl = signed?.signedUrl;
      }
    }
    return mapDbCapsule(data, coverUrl);
  },

  async updateCapsule(
    ownerId: string,
    capsuleId: string,
    patch: Partial<
      Pick<Capsule, 'ownerName' | 'title' | 'themePreset' | 'invitationMessage' | 'allowPostRevealContributions'>
    > & { coverFile?: File | null }
  ): Promise<Capsule> {
    if (!isSupabaseConfigured) {
      return sb.sandboxUpdateCapsule(ownerId, capsuleId, patch);
    }
    const client = getSupabaseClient()!;
    const dbPatch: Record<string, unknown> = {};
    if (patch.ownerName !== undefined) dbPatch.owner_name = patch.ownerName.trim();
    if (patch.title !== undefined) dbPatch.title = patch.title.trim();
    if (patch.themePreset !== undefined) dbPatch.theme_preset = patch.themePreset;
    if (patch.invitationMessage !== undefined) dbPatch.invitation_message = patch.invitationMessage.trim();
    if (patch.allowPostRevealContributions !== undefined) {
      dbPatch.allow_post_reveal_contributions = patch.allowPostRevealContributions;
    }

    if (patch.coverFile) {
      const path = `${ownerId}/${capsuleId}/cover-${Date.now()}.jpg`;
      const { error: uploadErr } = await client.storage
        .from('capsule-covers')
        .upload(path, patch.coverFile, { upsert: true });
      if (uploadErr) throw uploadErr;
      dbPatch.cover_storage_path = path;
    }

    const { data, error } = await client
      .from('capsules')
      .update(dbPatch)
      .eq('id', capsuleId)
      .eq('owner_id', ownerId)
      .select()
      .single();
    if (error) throw error;
    return mapDbCapsule(data);
  },

  async softDeleteCapsule(ownerId: string, capsuleId: string): Promise<void> {
    if (!isSupabaseConfigured) {
      sb.sandboxSoftDeleteCapsule(ownerId, capsuleId);
      return;
    }
    const client = getSupabaseClient()!;
    const { error } = await client.rpc('soft_delete_capsule', { p_capsule_id: capsuleId });
    if (error) throw error;
  },

  async restoreCapsule(ownerId: string, capsuleId: string): Promise<void> {
    if (!isSupabaseConfigured) {
      sb.sandboxRestoreCapsule(ownerId, capsuleId);
      return;
    }
    const client = getSupabaseClient()!;
    const { error } = await client.rpc('restore_capsule', { p_capsule_id: capsuleId });
    if (error) throw error;
  },

  async permanentlyDeleteCapsule(ownerId: string, capsuleId: string): Promise<void> {
    if (!isSupabaseConfigured) {
      sb.sandboxPermanentlyDeleteCapsule(ownerId, capsuleId);
      return;
    }
    const client = getSupabaseClient()!;
    const { error } = await client.from('capsules').delete().eq('id', capsuleId).eq('owner_id', ownerId);
    if (error) throw error;
  },

  async getOwnerCapsuleStats(ownerId: string, capsuleId: string): Promise<OwnerCapsuleStats> {
    if (!isSupabaseConfigured) {
      return sb.sandboxGetOwnerStats(ownerId, capsuleId);
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client.rpc('get_owner_capsule_stats', { p_capsule_id: capsuleId });
    if (error) throw error;
    const raw = data as Record<string, unknown>;
    const contributors = ((raw.contributors as Array<Record<string, unknown>>) ?? []).map((ct) => ({
      id: String(ct.id),
      realName: String(ct.real_name),
      displayMode: ct.display_mode as DisplayIdentityMode,
      relationshipNote: (ct.relationship_note as string) ?? null,
      joinedAt: String(ct.joined_at),
      submittedCount: Number(ct.submitted_count ?? 0),
      draftCount: Number(ct.draft_count ?? 0),
    }));
    return {
      contributorCount: Number(raw.contributor_count ?? 0),
      submittedMemoryCount: Number(raw.submitted_memory_count ?? 0),
      draftCount: Number(raw.draft_count ?? 0),
      contributors,
      isUnlocked: Boolean(raw.is_unlocked),
      serverTime: String(raw.server_time),
    };
  },

  async getPublicCapsuleSummary(slug: string): Promise<PublicCapsuleSummary | null> {
    if (!isSupabaseConfigured) {
      return sb.sandboxGetPublicSummary(slug);
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client.rpc('get_capsule_public_summary', { p_slug: slug });
    if (error) throw error;
    if (!data) return null;
    const raw = data as Record<string, unknown>;
    return {
      id: String(raw.id),
      ownerName: String(raw.owner_name),
      title: String(raw.title),
      occasionType: raw.occasion_type as Capsule['occasionType'],
      editionLabel: String(raw.edition_label),
      themePreset: raw.theme_preset as ThemePresetId,
      coverUrl: (raw.cover_preset_url as string) || undefined,
      invitationMessage: String(raw.invitation_message),
      inviteSlug: String(raw.invite_slug),
      status: raw.status as Capsule['status'],
      timezone: String(raw.timezone),
      sealAt: String(raw.seal_at),
      revealAt: String(raw.reveal_at),
      maxMemoriesPerContributor: Number(raw.max_memories_per_contributor ?? 6),
      allowPostRevealContributions: Boolean(raw.allow_post_reveal_contributions),
      contributorCount: Number(raw.contributor_count ?? 0),
      submittedMemoryCount: Number(raw.submitted_memory_count ?? 0),
      serverTime: String(raw.server_time),
    };
  },

  async createContributorSession(input: {
    slug: string;
    realName: string;
    displayMode: DisplayIdentityMode;
    email?: string;
    relationshipNote?: string;
  }): Promise<ContributorSessionPayload> {
    if (!isSupabaseConfigured) {
      return sb.sandboxCreateContributorSession(input);
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client.rpc('create_contributor_session', {
      p_slug: input.slug,
      p_real_name: input.realName,
      p_display_mode: input.displayMode,
      p_email: input.email || null,
      p_relationship_note: input.relationshipNote || null,
    });
    if (error) throw error;
    const raw = data as Record<string, unknown>;
    const token = String(raw.continuation_token);
    return this.getContributorSession(token);
  },

  async getContributorSession(token: string): Promise<ContributorSessionPayload> {
    if (!isSupabaseConfigured) {
      return sb.sandboxGetContributorSession(token);
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client.rpc('get_contributor_memories', { p_raw_token: token });
    if (error) throw error;
    const raw = data as Record<string, unknown>;
    const cap = raw.capsule as Record<string, unknown>;
    const ctr = raw.contributor as Record<string, unknown>;
    const mems = (raw.memories as Array<Record<string, unknown>>) ?? [];
    return {
      continuationToken: token,
      contributor: {
        id: String(ctr.id),
        capsuleId: String(cap.id),
        realName: String(ctr.real_name),
        displayMode: ctr.display_mode as DisplayIdentityMode,
        email: (ctr.email as string) ?? null,
        relationshipNote: (ctr.relationship_note as string) ?? null,
        createdAt: new Date().toISOString(),
      },
      capsule: {
        id: String(cap.id),
        ownerName: String(cap.owner_name),
        title: String(cap.title),
        occasionType: 'new_year_2027',
        editionLabel: 'New Year 2027',
        themePreset: cap.theme_preset as ThemePresetId,
        invitationMessage: '',
        inviteSlug: String(cap.invite_slug),
        status: cap.status as Capsule['status'],
        timezone: NEW_YEAR_2027_TIMEZONE,
        sealAt: String(cap.seal_at),
        revealAt: String(cap.reveal_at),
        maxMemoriesPerContributor: Number(cap.max_memories_per_contributor ?? 6),
        allowPostRevealContributions: Boolean(cap.allow_post_reveal_contributions),
        contributorCount: 0,
        submittedMemoryCount: 0,
        serverTime: String(raw.server_time),
      },
      memories: mems.map((m) => ({
        id: String(m.id),
        capsuleId: String(cap.id),
        contributorId: String(ctr.id),
        memoryType: m.memory_type as MemoryRecord['memoryType'],
        category: m.category as MemoryRecord['category'],
        title: String(m.title ?? ''),
        promptUsed: (m.prompt_used as string) ?? null,
        body: String(m.body ?? ''),
        punchline: (m.punchline as string) ?? null,
        promiseDate: (m.promise_date as string) ?? null,
        memoryDate: (m.memory_date as string) ?? null,
        status: m.status as MemoryRecord['status'],
        isPostReveal: Boolean(m.is_post_reveal),
        media: ((m.media as Array<Record<string, unknown>>) ?? []).map((mm) => ({
          id: String(mm.id),
          mediaType: mm.media_type as MemoryMediaItem['mediaType'],
          fileName: String(mm.file_name),
          mimeType: String(mm.mime_type),
          sizeBytes: Number(mm.size_bytes),
          durationSeconds: mm.duration_seconds ? Number(mm.duration_seconds) : null,
          caption: (mm.caption as string) ?? null,
          displayOrder: Number(mm.display_order ?? 0),
          storagePath: String(mm.storage_path),
        })),
        submittedAt: (m.submitted_at as string) ?? null,
        createdAt: String(m.updated_at),
        updatedAt: String(m.updated_at),
      })),
      canEdit: Boolean(cap.can_edit),
    };
  },

  async saveMemory(
    token: string,
    memory: Omit<MemoryRecord, 'id' | 'capsuleId' | 'contributorId' | 'isPostReveal' | 'createdAt' | 'updatedAt' | 'media'> & {
      id?: string;
      media: Array<MemoryMediaItem & { file?: File | Blob }>;
    },
    targetStatus: 'draft' | 'submitted'
  ): Promise<MemoryRecord> {
    if (!isSupabaseConfigured) {
      return sb.sandboxSaveMemory(token, memory, targetStatus);
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client.functions.invoke('contributor-api', {
      body: {
        action: 'save_memory',
        token,
        memory: {
          id: memory.id,
          memory_type: memory.memoryType,
          category: memory.category,
          title: memory.title,
          prompt_used: memory.promptUsed,
          body: memory.body,
          punchline: memory.punchline,
          promise_date: memory.promiseDate,
          memory_date: memory.memoryDate,
          media: memory.media.map((m) => ({ caption: m.caption })),
        },
        status: targetStatus,
      },
    });
    if (error || !data?.ok) throw new Error(data?.error || error?.message || 'Failed to save memory');

    // Upload any new media blobs via signed upload URLs
    const memoryId = String(data.id);
    for (let i = 0; i < memory.media.length; i++) {
      const item = memory.media[i];
      if (!item.file) continue;
      const { data: signData, error: signErr } = await client.functions.invoke('contributor-api', {
        body: {
          action: 'create_upload_url',
          token,
          memory_id: memoryId,
          media_type: item.mediaType,
          file_name: item.fileName,
          mime_type: item.mimeType,
          size_bytes: item.sizeBytes,
        },
      });
      if (signErr || !signData?.ok) throw new Error(signData?.error || 'Could not authorize upload');

      const uploadRes = await fetch(signData.signed_url, {
        method: 'PUT',
        headers: { 'Content-Type': item.mimeType },
        body: item.file,
      });
      if (!uploadRes.ok) throw new Error(`Upload failed for ${item.fileName}`);

      await client.functions.invoke('contributor-api', {
        body: {
          action: 'register_media',
          token,
          memory_id: memoryId,
          media_type: item.mediaType,
          storage_path: signData.storage_path,
          file_name: item.fileName,
          mime_type: item.mimeType,
          size_bytes: item.sizeBytes,
          duration_seconds: item.durationSeconds ?? null,
          caption: item.caption ?? null,
          display_order: i,
        },
      });
    }

    const session = await this.getContributorSession(token);
    const saved = session.memories.find((m) => m.id === memoryId);
    if (!saved) throw new Error('Saved memory could not be reloaded');
    return saved;
  },

  async deleteContributorMemory(token: string, memoryId: string): Promise<void> {
    if (!isSupabaseConfigured) {
      return sb.sandboxDeleteContributorMemory(token, memoryId);
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client.functions.invoke('contributor-api', {
      body: { action: 'delete_memory', token, memory_id: memoryId },
    });
    if (error || !data?.ok) throw new Error(data?.error || 'Could not delete memory');
  },

  async getRevealedMemories(ownerId: string, capsuleId: string): Promise<RevealedMemory[]> {
    if (!isSupabaseConfigured) {
      return sb.sandboxGetRevealedMemories(ownerId, capsuleId);
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client.functions.invoke('reveal-api', {
      body: { capsule_id: capsuleId },
    });
    if (error || !data?.ok) throw new Error(data?.error || error?.message || 'Capsule is sealed');
    return ((data.memories as Array<Record<string, unknown>>) ?? []).map((m) => ({
      id: String(m.id),
      capsuleId,
      contributorId: '',
      memoryType: m.memory_type as MemoryRecord['memoryType'],
      category: m.category as MemoryRecord['category'],
      title: String(m.title ?? ''),
      promptUsed: (m.prompt_used as string) ?? null,
      body: String(m.body ?? ''),
      punchline: (m.punchline as string) ?? null,
      promiseDate: (m.promise_date as string) ?? null,
      memoryDate: (m.memory_date as string) ?? null,
      status: 'submitted',
      isPostReveal: Boolean(m.is_post_reveal),
      displayAuthor: String(m.display_author ?? 'Anonymous'),
      isAnonymous: Boolean(m.is_anonymous),
      isFavorite: Boolean(m.is_favorite),
      media: ((m.media as Array<Record<string, unknown>>) ?? []).map((mm) => ({
        id: String(mm.id),
        mediaType: mm.media_type as MemoryMediaItem['mediaType'],
        fileName: String(mm.file_name),
        mimeType: String(mm.mime_type),
        sizeBytes: Number(mm.size_bytes),
        durationSeconds: mm.duration_seconds ? Number(mm.duration_seconds) : null,
        caption: (mm.caption as string) ?? null,
        displayOrder: Number(mm.display_order ?? 0),
        storagePath: String(mm.storage_path),
        url: (mm.signed_url as string) || undefined,
      })),
      submittedAt: (m.submitted_at as string) ?? null,
      createdAt: String(m.submitted_at ?? new Date().toISOString()),
      updatedAt: String(m.submitted_at ?? new Date().toISOString()),
    }));
  },

  async toggleFavorite(ownerId: string, capsuleId: string, memoryId: string, currentlyFav: boolean): Promise<boolean> {
    if (!isSupabaseConfigured) {
      return sb.sandboxToggleFavorite(ownerId, capsuleId, memoryId);
    }
    const client = getSupabaseClient()!;
    if (currentlyFav) {
      const { error } = await client
        .from('favorites')
        .delete()
        .eq('owner_id', ownerId)
        .eq('memory_id', memoryId);
      if (error) throw error;
      return false;
    } else {
      const { error } = await client.from('favorites').insert({
        owner_id: ownerId,
        capsule_id: capsuleId,
        memory_id: memoryId,
      });
      if (error) throw error;
      return true;
    }
  },

  async listNotifications(ownerId: string, capsuleId?: string): Promise<AppNotification[]> {
    if (!isSupabaseConfigured) {
      return sb.sandboxListNotifications(ownerId, capsuleId);
    }
    const client = getSupabaseClient()!;
    let query = client
      .from('notifications')
      .select('*')
      .eq('recipient_user_id', ownerId)
      .order('created_at', { ascending: false });
    if (capsuleId) query = query.eq('capsule_id', capsuleId);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map((n) => ({
      id: String(n.id),
      capsuleId: (n.capsule_id as string) ?? null,
      kind: n.kind as AppNotification['kind'],
      title: String(n.title),
      message: String(n.message),
      isRead: Boolean(n.is_read),
      createdAt: String(n.created_at),
    }));
  },

  async markNotificationRead(ownerId: string, notificationId: string): Promise<void> {
    if (!isSupabaseConfigured) {
      sb.sandboxMarkNotificationRead(ownerId, notificationId);
      return;
    }
    const client = getSupabaseClient()!;
    await client.from('notifications').update({ is_read: true }).eq('id', notificationId);
  },

  async markAllNotificationsRead(ownerId: string): Promise<void> {
    if (!isSupabaseConfigured) {
      sb.sandboxMarkAllNotificationsRead(ownerId);
      return;
    }
    const client = getSupabaseClient()!;
    await client
      .from('notifications')
      .update({ is_read: true })
      .eq('recipient_user_id', ownerId)
      .eq('is_read', false);
  },

  async listEvents(ownerId: string, capsuleId: string): Promise<CapsuleEvent[]> {
    if (!isSupabaseConfigured) {
      return sb.sandboxListEvents(ownerId, capsuleId);
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client
      .from('capsule_events')
      .select('*')
      .eq('capsule_id', capsuleId)
      .order('created_at', { ascending: false })
      .limit(30);
    if (error) throw error;
    return (data ?? []).map((e) => ({
      id: String(e.id),
      capsuleId: String(e.capsule_id),
      actorType: e.actor_type as CapsuleEvent['actorType'],
      eventType: String(e.event_type),
      summary: String(e.summary),
      createdAt: String(e.created_at),
    }));
  },

  async seedDemoWorkspace(user: UserProfile): Promise<{ collectingCapsule: Capsule; unlockedCapsule: Capsule }> {
    if (isSupabaseConfigured) {
      throw new Error('Sample workspace seeding is only available in Local Sandbox Mode.');
    }
    return sb.sandboxSeedDemoWorkspace(user.id, user.fullName);
  },
};
