// ---------------------------------------------------------------------------
// Local-first persistence.
//
//  * Files (ID images / PDFs) are stored as Blobs in IndexedDB so we never blow
//    the ~5 MB localStorage quota.
//  * Structured data (accounts, session, applications) lives in localStorage.
//
// This keeps the whole onboarding flow fully functional with no backend or
// external credentials. The same shape can later be moved behind Supabase.
// ---------------------------------------------------------------------------

import type { Account, Application } from './types';
import { emptyApplication } from './types';

const DB_NAME = 'silkroad_carrier';
const DB_VERSION = 1;
const FILE_STORE = 'files';

const ACCOUNTS_KEY = 'sr_accounts';
const SESSION_KEY = 'sr_session';
const APPS_KEY = 'sr_applications';

// ---------------------------------------------------------------------------
// IndexedDB (file blobs)
// ---------------------------------------------------------------------------

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(FILE_STORE)) {
        db.createObjectStore(FILE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function putFile(id: string, blob: Blob): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(FILE_STORE, 'readwrite');
    tx.objectStore(FILE_STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getFileBlob(id: string): Promise<Blob | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(FILE_STORE, 'readonly');
    const req = tx.objectStore(FILE_STORE).get(id);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteFile(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(FILE_STORE, 'readwrite');
    tx.objectStore(FILE_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Cache object URLs so repeated reads don't leak memory.
const urlCache = new Map<string, string>();

/** Resolve a stored file to a viewable object URL (cached per id). */
export async function getFileUrl(id: string): Promise<string | null> {
  const cached = urlCache.get(id);
  if (cached) return cached;
  const blob = await getFileBlob(id);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urlCache.set(id, url);
  return url;
}

// ---------------------------------------------------------------------------
// localStorage helpers
// ---------------------------------------------------------------------------

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---- Accounts --------------------------------------------------------------

export function listAccounts(): Account[] {
  return readJSON<Account[]>(ACCOUNTS_KEY, []);
}

export function findAccountByEmail(email: string): Account | undefined {
  const lower = email.trim().toLowerCase();
  return listAccounts().find((a) => a.email.toLowerCase() === lower);
}

export function addAccount(account: Account): void {
  const accounts = listAccounts();
  accounts.push(account);
  writeJSON(ACCOUNTS_KEY, accounts);
}

// ---- Session ---------------------------------------------------------------

export function getSessionUserId(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

export function setSessionUserId(id: string | null): void {
  if (id) localStorage.setItem(SESSION_KEY, id);
  else localStorage.removeItem(SESSION_KEY);
}

// ---- Applications ----------------------------------------------------------

export function listApplications(): Application[] {
  return readJSON<Application[]>(APPS_KEY, []);
}

export function getApplication(userId: string): Application {
  const existing = listApplications().find((a) => a.userId === userId);
  if (existing) return existing;
  const created = emptyApplication(userId);
  saveApplication(created);
  return created;
}

export function saveApplication(app: Application): Application {
  const apps = listApplications();
  const idx = apps.findIndex((a) => a.userId === app.userId);
  const next = { ...app, updatedAt: new Date().toISOString() };
  if (idx >= 0) apps[idx] = next;
  else apps.push(next);
  writeJSON(APPS_KEY, apps);
  return next;
}

export function upsertApplication(app: Application): void {
  saveApplication(app);
}

export function getAccountById(id: string): Account | undefined {
  return listAccounts().find((a) => a.id === id);
}
