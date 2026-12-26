import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Project } from '../types';

interface AkademikDB extends DBSchema {
  projects: {
    key: string;
    value: Project;
    indexes: { 'by-updatedAt': string; 'by-createdAt': string; 'by-status': string };
  };
}

let dbPromise: Promise<IDBPDatabase<AkademikDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<AkademikDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AkademikDB>('akademik-ai-db', 1, {
      upgrade(db) {
        const store = db.createObjectStore('projects', { keyPath: 'id' });
        store.createIndex('by-updatedAt', 'updatedAt');
        store.createIndex('by-createdAt', 'createdAt');
        store.createIndex('by-status', 'status');
      },
    });
  }
  return dbPromise;
}
