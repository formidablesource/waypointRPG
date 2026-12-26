import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  BASE_PACK_CAPACITY,
  DEFAULT_HERO_APPEARANCE,
  MAX_PACK_CAPACITY,
  type AdventurerProfile,
  type HeroAppearance,
  type InventoryItem,
} from '../shared/britannia';
import { createDefaultHomestead, type HomesteadState } from '../shared/homestead';
import type { MarketListing, MarketSaleRecord } from '../shared/protocol';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
  if (code === 'auth/unauthorized-domain') {
    return `Domain "${host}" is not authorized in Firebase Auth. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/popup-blocked') {
    return 'Popup blocked — redirecting to Google Sign-In...';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Sign-in cancelled.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error contacting Google Sign-In.';
  }
  return 'Could not complete Google Sign-In.';
}

export async function completeRedirectSignIn(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
  } catch (error) {
    console.warn('Redirect sign-in note:', formatAuthError(error));
    return null;
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const res = await signInWithPopup(auth, googleProvider);
    return res.user;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code || '')
        : '';
    if (code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw error;
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function sanitizeRoomId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 28);
  return cleaned || 'britannia-1';
}

function sanitizeAppearance(appearance?: HeroAppearance): HeroAppearance {
  const src = appearance ?? DEFAULT_HERO_APPEARANCE;
  return stripUndefined({
    skinColor: String(src.skinColor || DEFAULT_HERO_APPEARANCE.skinColor).slice(0, 16),
    hairStyle: src.hairStyle || DEFAULT_HERO_APPEARANCE.hairStyle,
    hairColor: String(src.hairColor || DEFAULT_HERO_APPEARANCE.hairColor).slice(0, 16),
    tunicColor: String(src.tunicColor || DEFAULT_HERO_APPEARANCE.tunicColor).slice(0, 16),
    buildStyle: src.buildStyle || DEFAULT_HERO_APPEARANCE.buildStyle,
    beardStyle: src.beardStyle || DEFAULT_HERO_APPEARANCE.beardStyle,
    headwearStyle: src.headwearStyle || DEFAULT_HERO_APPEARANCE.headwearStyle,
    backStyle: src.backStyle || DEFAULT_HERO_APPEARANCE.backStyle,
    moveStyle: src.moveStyle || DEFAULT_HERO_APPEARANCE.moveStyle,
  });
}

function sanitizeHomestead(heroName: string, homestead?: HomesteadState) {
  const base = createDefaultHomestead(heroName);
  const src = homestead ?? base;
  const tier: 1 | 2 | 3 = src.tier === 2 || src.tier === 3 ? src.tier : 1;
  const plots = Array.isArray(src.plots) ? src.plots.slice(0, 9) : base.plots.slice(0, 9);
  const furniture = Array.isArray(src.furniture) ? src.furniture.slice(0, 20) : base.furniture.slice(0, 20);
  const stash = Array.isArray(src.stash) ? src.stash.slice(0, 50) : [];
  const cleanName = String(src.name || base.name).trim().slice(0, 48) || base.name;
  return stripUndefined({
    tier,
    houseStyle: String(src.houseStyle || 'COTTAGE').slice(0, 32),
    name: cleanName,
    plots,
    furniture,
    stash,
    totalHarvested: Math.max(0, Math.min(1000000, Math.floor(src.totalHarvested ?? 0))),
  });
}

function sanitizeProfilePayload(
  uid: string,
  profile: AdventurerProfile,
  appearance?: HeroAppearance,
  homestead?: HomesteadState,
) {
  const totalSkillTenths = Object.values(profile.skills).reduce(
    (sum, entry) => sum + Math.max(0, Math.min(1000, Math.floor(entry.valueTenths))),
    0,
  );
  const clampedName = (profile.name || 'Wanderer').trim().slice(0, 32) || 'Wanderer';
  const rawTemplate = (profile.templateId || 'blademaster').trim().slice(0, 32) || 'blademaster';
  const rawHomeTown = String(profile.homeTownId || 'caerstead')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32) || 'caerstead';
  const rawCloak = /^#[0-9a-fA-F]{3,8}$/.test(profile.cloakColor || '') ? profile.cloakColor! : '#2b4f8c';
  const rawSlots = Array.isArray(profile.hotbar?.slots) ? profile.hotbar.slots : [];
  const hotbar = {
    lmb: String(profile.hotbar?.lmb || 'basic_strike').slice(0, 40),
    rmb: String(profile.hotbar?.rmb || 'vas_flam').slice(0, 40),
    slots: [
      String(rawSlots[0] || 'parry_bash').slice(0, 40),
      String(rawSlots[1] || 'flame_strike').slice(0, 40),
      String(rawSlots[2] || 'greater_heal').slice(0, 40),
      String(rawSlots[3] || 'bushido_cleave').slice(0, 40),
      String(rawSlots[4] || 'throwing_glaive').slice(0, 40),
    ],
  };
  return stripUndefined({
    ownerId: uid,
    name: clampedName,
    templateId: rawTemplate,
    homeTownId: rawHomeTown,
    cloakColor: rawCloak,
    hotbar,
    packCapacity: Math.max(
      10,
      Math.min(MAX_PACK_CAPACITY, Math.floor(profile.packCapacity ?? BASE_PACK_CAPACITY)),
    ),
    gold: Math.max(0, Math.min(100000000, Math.floor(profile.gold))),
    bankGold: Math.max(0, Math.min(100000000, Math.floor(profile.bankGold))),
    ghostMode: Boolean(profile.ghostMode),
    feluccaPvp: Boolean(profile.feluccaPvp),
    murderCounts: Math.max(0, Math.min(10000, Math.floor(profile.murderCounts))),
    totalSkillTenths: Math.max(0, Math.min(7000, totalSkillTenths)),
    highestFloor: Math.max(0, Math.min(1000, Math.floor(profile.highestFloor))),
    weaponDurability: Math.max(0, Math.min(100, Math.floor(profile.weaponDurability))),
    armorDurability: Math.max(0, Math.min(100, Math.floor(profile.armorDurability))),
    hp: Math.max(0, Math.min(2000, Math.floor(profile.hp))),
    maxHp: Math.max(1, Math.min(2000, Math.floor(profile.maxHp))),
    mana: Math.max(0, Math.min(2000, Math.floor(profile.mana))),
    maxMana: Math.max(1, Math.min(2000, Math.floor(profile.maxMana))),
    stamina: Math.max(0, Math.min(2000, Math.floor(profile.stamina))),
    maxStamina: Math.max(1, Math.min(2000, Math.floor(profile.maxStamina))),
    skills: profile.skills,
    equipment: profile.equipment,
    inventory: profile.inventory.slice(0, 60),
    virtues: profile.virtues,
    companions: profile.companions.slice(0, 5),
    appearance: sanitizeAppearance(appearance),
    homestead: sanitizeHomestead(clampedName, homestead),
  });
}

export interface CloudAdventurerData extends Partial<AdventurerProfile> {
  appearance?: Partial<HeroAppearance>;
  homestead?: Partial<HomesteadState>;
}

export async function loadAdventurerFromCloud(
  uid: string,
): Promise<CloudAdventurerData | null> {
  const docPath = `adventurers/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'adventurers', uid));
    if (!snap.exists()) return null;
    return snap.data() as CloudAdventurerData;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveAdventurerToCloud(
  uid: string,
  profile: AdventurerProfile,
  existsInCloud: boolean,
  appearance?: HeroAppearance,
  homestead?: HomesteadState,
): Promise<void> {
  const docPath = `adventurers/${uid}`;
  const payload = sanitizeProfilePayload(uid, profile, appearance, homestead);
  try {
    if (existsInCloud) {
      await updateDoc(doc(db, 'adventurers', uid), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'adventurers', uid), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, docPath);
  }
}

// ---------- Cloud Marketplace (Firestore /market_listings) ----------

interface CloudMarketDoc {
  sellerUid: string;
  sellerName: string;
  priceGold: number;
  item: InventoryItem;
  status: 'OPEN' | 'SOLD' | 'CANCELLED' | 'CLAIMED';
  buyerUid: string;
  buyerName: string;
  roomId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CloudMarketState {
  listings: MarketListing[];
  history: MarketSaleRecord[];
  escrowGold: number;
  claimableIds: string[];
}

export function subscribeCloudMarketListings(
  currentUid: string | null,
  onData: (state: CloudMarketState) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  let latestListings: MarketListing[] = [];
  let latestHistory: MarketSaleRecord[] = [];
  let latestEscrowGold = 0;
  let latestClaimableIds: string[] = [];

  const emit = () => {
    onData({
      listings: latestListings,
      history: latestHistory.slice(0, 30),
      escrowGold: latestEscrowGold,
      claimableIds: latestClaimableIds,
    });
  };

  const openQuery = query(
    collection(db, 'market_listings'),
    where('status', '==', 'OPEN'),
    limit(60),
  );
  const soldQuery = query(
    collection(db, 'market_listings'),
    where('status', '==', 'SOLD'),
    limit(40),
  );

  const handleErr = (error: unknown) => {
    if (onError) onError(error);
    else console.error('Cloud marketplace subscription error:', error);
  };

  const unsubOpen = onSnapshot(
    openQuery,
    (snap) => {
      const listings: MarketListing[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as CloudMarketDoc;
        const createdMs = d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
        listings.push({
          id: docSnap.id,
          sellerId: d.sellerUid,
          sellerName: d.sellerName,
          item: d.item,
          unitPrice: d.priceGold,
          listedAt: createdMs,
        });
      });
      listings.sort((a, b) => b.listedAt - a.listedAt);
      latestListings = listings;
      emit();
    },
    handleErr,
  );

  const unsubSold = onSnapshot(
    soldQuery,
    (snap) => {
      const history: MarketSaleRecord[] = [];
      let escrowGold = 0;
      const claimableIds: string[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as CloudMarketDoc;
        const createdMs = d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
        const updatedMs = d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : createdMs;
        history.push({
          id: docSnap.id,
          itemName: d.item?.name || 'Item',
          quantity: d.item?.quantity || 1,
          price: d.priceGold,
          sellerName: d.sellerName,
          buyerName: d.buyerName || 'Adventurer',
          soldAt: updatedMs,
        });
        if (currentUid && d.sellerUid === currentUid) {
          escrowGold += Math.max(0, Math.floor(d.priceGold || 0));
          claimableIds.push(docSnap.id);
        }
      });
      history.sort((a, b) => b.soldAt - a.soldAt);
      latestHistory = history;
      latestEscrowGold = escrowGold;
      latestClaimableIds = claimableIds;
      emit();
    },
    handleErr,
  );

  return () => {
    unsubOpen();
    unsubSold();
  };
}

export async function createCloudMarketListing(params: {
  uid: string;
  sellerName: string;
  item: InventoryItem;
  priceGold: number;
  roomId: string;
}): Promise<string> {
  const listingId = `ml_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const docPath = `market_listings/${listingId}`;
  try {
    const cleanItem = stripUndefined(params.item);
    await setDoc(doc(db, 'market_listings', listingId), {
      sellerUid: params.uid,
      sellerName: (params.sellerName || 'Wanderer').trim().slice(0, 32) || 'Wanderer',
      priceGold: Math.max(1, Math.min(100000000, Math.floor(params.priceGold))),
      item: cleanItem,
      status: 'OPEN',
      buyerUid: '',
      buyerName: '',
      roomId: sanitizeRoomId(params.roomId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return listingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function buyCloudMarketListing(params: {
  listingId: string;
  buyerUid: string;
  buyerName: string;
}): Promise<{ item: InventoryItem; priceGold: number; sellerName: string }> {
  const docPath = `market_listings/${params.listingId}`;
  const ref = doc(db, 'market_listings', params.listingId);
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Listing no longer exists.');
      const data = snap.data() as CloudMarketDoc;
      if (data.status !== 'OPEN') throw new Error('Listing was already claimed or cancelled.');
      if (data.sellerUid === params.buyerUid) throw new Error('Cannot buy your own listing.');

      tx.update(ref, {
        status: 'SOLD',
        buyerUid: params.buyerUid,
        buyerName: (params.buyerName || 'Adventurer').trim().slice(0, 32) || 'Adventurer',
        updatedAt: serverTimestamp(),
      });
      return {
        item: data.item,
        priceGold: data.priceGold,
        sellerName: data.sellerName,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function cancelCloudMarketListing(listingId: string): Promise<InventoryItem> {
  const docPath = `market_listings/${listingId}`;
  const ref = doc(db, 'market_listings', listingId);
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Listing no longer exists.');
      const data = snap.data() as CloudMarketDoc;
      if (data.status !== 'OPEN') throw new Error('Listing is no longer open.');
      tx.update(ref, {
        status: 'CANCELLED',
        updatedAt: serverTimestamp(),
      });
      return data.item;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function claimCloudMarketEscrow(listingIds: string[]): Promise<number> {
  let claimedGold = 0;
  let lastError: unknown = null;
  for (const id of listingIds) {
    const docPath = `market_listings/${id}`;
    const ref = doc(db, 'market_listings', id);
    try {
      const gold = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return 0;
        const data = snap.data() as CloudMarketDoc;
        if (data.status !== 'SOLD') return 0;
        tx.update(ref, {
          status: 'CLAIMED',
          updatedAt: serverTimestamp(),
        });
        return Math.max(0, Math.floor(data.priceGold || 0));
      });
      claimedGold += gold;
    } catch (error) {
      lastError = error;
      console.error(`Failed claiming escrow listing ${docPath}:`, error);
    }
  }
  if (claimedGold === 0 && lastError) {
    handleFirestoreError(lastError, OperationType.UPDATE, 'market_listings');
  }
  return claimedGold;
}

// ---------- Cloud Leaderboards (Firestore /leaderboard_entries) ----------

export interface CloudLeaderboardDoc {
  ownerId: string;
  kind: 'SPEEDRUN' | 'BOSS_KILL';
  dungeonId: string;
  dungeonName: string;
  bossName: string;
  floor: number;
  timeMs: number;
  playerName: string;
  partyMembers: string[];
  roomId: string;
  createdAt?: Timestamp;
}

export interface CloudLeaderboardRow extends CloudLeaderboardDoc {
  id: string;
  timestamp: number;
}

export async function fetchCloudLeaderboard(
  kind: 'SPEEDRUN' | 'BOSS_KILL',
): Promise<CloudLeaderboardRow[]> {
  const path = 'leaderboard_entries';
  try {
    const q = query(collection(db, path), where('kind', '==', kind), limit(40));
    const snap = await getDocs(q);
    const rows: CloudLeaderboardRow[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as CloudLeaderboardDoc;
      const ts = d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
      rows.push({
        id: docSnap.id,
        ...d,
        timestamp: ts,
      });
    });
    return rows.sort((a, b) => a.timeMs - b.timeMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitCloudLeaderboardEntry(params: {
  kind: 'SPEEDRUN' | 'BOSS_KILL';
  dungeonId: string;
  dungeonName: string;
  bossName?: string;
  floor: number;
  timeMs: number;
  playerName: string;
  partyMembers: string[];
  roomId: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const entryId = `lb_${params.kind.toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const docPath = `leaderboard_entries/${entryId}`;
  try {
    await setDoc(doc(db, 'leaderboard_entries', entryId), {
      ownerId: user.uid,
      kind: params.kind,
      dungeonId: String(params.dungeonId || 'istria_ruins').slice(0, 40),
      dungeonName: String(params.dungeonName || 'Istria Crypts').slice(0, 64),
      bossName: String(params.bossName || '').slice(0, 64),
      floor: Math.max(1, Math.min(1000, Math.floor(params.floor || 1))),
      timeMs: Math.max(100, Math.min(86400000, Math.floor(params.timeMs || 1000))),
      playerName: (params.playerName || 'Wanderer').trim().slice(0, 32) || 'Wanderer',
      partyMembers: params.partyMembers.slice(0, 8).map((m) => String(m).slice(0, 48)),
      roomId: sanitizeRoomId(params.roomId),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}
