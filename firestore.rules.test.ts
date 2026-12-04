/**
 * @file firestore.rules.test.ts
 * @description Payload-first security verification specification for Miga Mía's Firestore rules.
 * Defines the Dirty Dozen adversarial payloads that must all be rejected with PERMISSION_DENIED
 * by `firestore.rules` (intended for execution with @firebase/rules-unit-testing + Firestore emulator).
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read of bakerySaves',
    operation: 'get',
    path: '/bakerySaves/user_a',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user PII read on /users/{otherUid}',
    operation: 'get',
    path: '/users/user_b',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user write to another player save',
    operation: 'create',
    path: '/bakerySaves/user_b',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_b', level: 99 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Collection list scraping on /bakerySaves',
    operation: 'list',
    path: '/bakerySaves',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unverified email write attempt',
    operation: 'create',
    path: '/bakerySaves/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: false },
    payload: { ownerId: 'user_a', level: 2 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Identity spoofing via mismatched ownerId',
    operation: 'create',
    path: '/bakerySaves/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_b', level: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow ghost field injection (isAdmin)',
    operation: 'update',
    path: '/bakerySaves/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_a', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable createdAt modification on update',
    operation: 'update',
    path: '/bakerySaves/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-forged updatedAt timestamp instead of serverTimestamp',
    operation: 'update',
    path: '/bakerySaves/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { updatedAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Resource poisoning via oversized bakeryName (> 64 chars)',
    operation: 'update',
    path: '/bakerySaves/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { bakeryName: 'A'.repeat(200) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value poisoning via non-map saveState or negative level',
    operation: 'update',
    path: '/bakerySaves/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { level: -5, saveState: '{"money":999999}' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'ID poisoning via invalid path characters',
    operation: 'get',
    path: '/bakerySaves/bad..id!@#',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
