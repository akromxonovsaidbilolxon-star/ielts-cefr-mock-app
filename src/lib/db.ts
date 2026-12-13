// ---------------------------------------------------------------------------
// Data access against Supabase: the driver's application row and private
// document storage. Row-level security enforces who can read or change what.
// ---------------------------------------------------------------------------

import { supabase, DOCS_BUCKET } from './supabase';
import { emptyApplication, type Application, type ApplicationStatus, type FileMeta } from './types';

interface ApplicationRow {
  user_id: string;
  data: Partial<Application> | null;
  status: ApplicationStatus;
  review_note: string;
  submitted_at: string | null;
  updated_at: string;
}

/** Strip server-owned fields before saving the section data. */
function toData(app: Application): Partial<Application> {
  const { status: _s, review: _r, submittedAt: _sa, userId: _u, ...rest } = app;
  return rest;
}

export function rowToApplication(userId: string, row: ApplicationRow | null): Application {
  const base = emptyApplication(userId);
  if (!row) return base;
  const d = (row.data ?? {}) as Partial<Application>;
  return {
    ...base,
    ...d,
    userId,
    status: row.status,
    submittedAt: row.submitted_at,
    review: {
      status: row.status === 'approved' ? 'approved' : row.status === 'rejected' ? 'rejected' : 'pending',
      note: row.review_note ?? '',
      reviewedAt: null,
      reviewedBy: null,
    },
    updatedAt: row.updated_at,
  } as Application;
}

export async function fetchApplication(userId: string): Promise<Application> {
  const { data, error } = await supabase
    .from('applications')
    .select('user_id, data, status, review_note, submitted_at, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return rowToApplication(userId, (data as ApplicationRow | null) ?? null);
}

export async function persistApplication(app: Application): Promise<void> {
  const { error } = await supabase
    .from('applications')
    .update({
      data: toData(app),
      status: app.status,
      submitted_at: app.submittedAt,
    })
    .eq('user_id', app.userId);
  if (error) throw error;
}

// ---- Documents (private bucket, path = `${userId}/${file}`) ----------------

export async function uploadDocument(userId: string, file: File, id: string): Promise<FileMeta> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${userId}/${id}-${safeName}`;
  const { error } = await supabase.storage
    .from(DOCS_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return { id: path, name: file.name, type: file.type, size: file.size };
}

export async function getDocumentUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(DOCS_BUCKET).createSignedUrl(path, 3600);
  if (error) return null;
  return data.signedUrl;
}

export async function deleteDocument(path: string): Promise<void> {
  await supabase.storage.from(DOCS_BUCKET).remove([path]);
}
