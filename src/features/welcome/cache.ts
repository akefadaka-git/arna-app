import type { WelcomeSnapshot } from './api';

interface EncryptedRecord {
  readonly iv: ArrayBuffer;
  readonly ciphertext: ArrayBuffer;
  readonly savedAt: string;
}

const DATABASE = 'arna-welcome-cache';
const DATABASE_VERSION = 1;
const KEYS = 'keys';
const SNAPSHOTS = 'snapshots';
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function cacheKey(userId: string, tenantId: string): string {
  return `user:${userId}:tenant:${tenantId}`;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined' || !globalThis.crypto?.subtle) {
      reject(new Error('Encrypted offline storage is unavailable.'));
      return;
    }
    const request = indexedDB.open(DATABASE, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(KEYS)) db.createObjectStore(KEYS);
      if (!db.objectStoreNames.contains(SNAPSHOTS)) db.createObjectStore(SNAPSHOTS);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open offline storage.'));
  });
}

function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Offline storage request failed.'));
  });
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Offline storage transaction failed.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Offline storage transaction was aborted.'));
  });
}

async function encryptionKey(db: IDBDatabase, scope: string): Promise<CryptoKey> {
  const read = db.transaction(KEYS, 'readonly');
  const existing = await requestValue(read.objectStore(KEYS).get(scope)) as CryptoKey | undefined;
  if (existing) return existing;

  const generated = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  const write = db.transaction(KEYS, 'readwrite');
  write.objectStore(KEYS).put(generated, scope);
  await transactionComplete(write);
  return generated;
}

function isWelcomeSnapshot(value: unknown): value is WelcomeSnapshot {
  if (value === null || typeof value !== 'object') return false;
  const item = value as Partial<WelcomeSnapshot>;
  return typeof item.user?.id === 'string'
    && typeof item.tenant?.id === 'string'
    && Array.isArray(item.updates)
    && Array.isArray(item.notifications?.items)
    && Number.isInteger(item.notifications?.unread_count)
    && typeof item.synced_at === 'string';
}

export async function saveWelcomeSnapshotCache(userId: string, tenantId: string, snapshot: WelcomeSnapshot): Promise<void> {
  if (snapshot.user.id !== userId || snapshot.tenant.id !== tenantId) {
    throw new Error('Refusing to cache Welcome data for a different account or tenant.');
  }
  const db = await openDatabase();
  try {
    const scope = cacheKey(userId, tenantId);
    const key = await encryptionKey(db, scope);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(snapshot)));
    const transaction = db.transaction(SNAPSHOTS, 'readwrite');
    transaction.objectStore(SNAPSHOTS).put({ iv, ciphertext, savedAt: new Date().toISOString() } satisfies EncryptedRecord, scope);
    await transactionComplete(transaction);
  } finally {
    db.close();
  }
}

export async function loadWelcomeSnapshotCache(userId: string, tenantId: string): Promise<WelcomeSnapshot | null> {
  const db = await openDatabase();
  try {
    const scope = cacheKey(userId, tenantId);
    const transaction = db.transaction(SNAPSHOTS, 'readonly');
    const record = await requestValue(transaction.objectStore(SNAPSHOTS).get(scope)) as EncryptedRecord | undefined;
    if (!record) return null;
    const key = await encryptionKey(db, scope);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(record.iv) }, key, record.ciphertext);
    const parsed: unknown = JSON.parse(decoder.decode(plaintext));
    return isWelcomeSnapshot(parsed) && parsed.user.id === userId && parsed.tenant.id === tenantId ? parsed : null;
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export async function clearWelcomeSnapshotCache(userId: string, tenantId: string): Promise<void> {
  const db = await openDatabase();
  try {
    const scope = cacheKey(userId, tenantId);
    const transaction = db.transaction([KEYS, SNAPSHOTS], 'readwrite');
    transaction.objectStore(KEYS).delete(scope);
    transaction.objectStore(SNAPSHOTS).delete(scope);
    await transactionComplete(transaction);
  } finally {
    db.close();
  }
}
