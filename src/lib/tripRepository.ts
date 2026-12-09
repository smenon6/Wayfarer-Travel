import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from './firebase';
import type { TripPlan } from '../types/trip';

export interface UserProfileData {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  authProvider: 'google' | 'password';
  homeAirport?: string;
}

function clampString(value: unknown, maxLength: number): string {
  const str = typeof value === 'string' ? value.trim() : String(value ?? '').trim();
  return str.length > maxLength ? str.slice(0, maxLength) : str;
}

function sanitizeDocId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `trip_${Date.now()}`;
}

function stripUndefinedDeep<T>(input: T): T {
  if (Array.isArray(input)) {
    return input
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (input !== null && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return input;
}

function resolveAuthProvider(user: User): 'google' | 'password' {
  const hasGoogle = user.providerData?.some((p) => p.providerId === 'google.com');
  return hasGoogle ? 'google' : 'password';
}

export async function ensureUserProfile(
  user: User,
  overrides?: { displayName?: string }
): Promise<UserProfileData> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const authProvider = resolveAuthProvider(user);
  const resolvedEmail = clampString(user.email || `${user.uid}@wayfarer.local`, 254);
  const fallbackName = resolvedEmail.includes('@')
    ? resolvedEmail.split('@')[0]
    : 'Wayfarer Traveler';
  const resolvedName = clampString(
    overrides?.displayName || user.displayName || fallbackName,
    100
  );
  const resolvedPhoto = user.photoURL ? clampString(user.photoURL, 500) : undefined;

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existingSnap.exists()) {
    const createPayload: Record<string, unknown> = {
      uid: user.uid,
      email: resolvedEmail,
      displayName: resolvedName,
      authProvider,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (resolvedPhoto) {
      createPayload.photoUrl = resolvedPhoto;
    }

    try {
      await setDoc(userRef, createPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    return {
      uid: user.uid,
      email: resolvedEmail,
      displayName: resolvedName,
      photoUrl: resolvedPhoto,
      authProvider,
    };
  }

  const data = existingSnap.data() as Partial<UserProfileData>;
  const existingName = clampString(data.displayName || resolvedName, 100);
  const existingEmail = clampString(data.email || resolvedEmail, 254);
  const existingPhoto = data.photoUrl ? clampString(data.photoUrl, 500) : undefined;
  const existingAirport = data.homeAirport ? clampString(data.homeAirport, 120) : undefined;

  const needsSync =
    data.email !== resolvedEmail ||
    (overrides?.displayName && data.displayName !== resolvedName) ||
    (resolvedPhoto && data.photoUrl !== resolvedPhoto) ||
    data.authProvider !== authProvider;

  if (needsSync) {
    const updatePayload: Record<string, unknown> = {
      email: resolvedEmail,
      displayName: overrides?.displayName ? resolvedName : existingName,
      authProvider,
      updatedAt: serverTimestamp(),
    };
    if (resolvedPhoto || existingPhoto) {
      updatePayload.photoUrl = resolvedPhoto || existingPhoto;
    }
    try {
      await updateDoc(userRef, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return {
    uid: user.uid,
    email: resolvedEmail,
    displayName: overrides?.displayName ? resolvedName : existingName,
    photoUrl: resolvedPhoto || existingPhoto,
    authProvider,
    homeAirport: existingAirport,
  };
}

export async function updateUserProfilePreferences(
  uid: string,
  updates: { displayName: string; homeAirport?: string }
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const payload: Record<string, unknown> = {
    displayName: clampString(updates.displayName || 'Wayfarer Traveler', 100),
    homeAirport: clampString(updates.homeAirport || '', 120),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function buildSanitizedTripPayload(uid: string, plan: TripPlan) {
  const tripId = sanitizeDocId(plan.id);
  const totalNights = plan.cities.reduce(
    (sum, c) => sum + Math.max(0, Math.round(c.stayRecommendation?.recommendedDays || 0)),
    0
  );

  const core: Record<string, unknown> = {
    id: tripId,
    ownerId: uid,
    tripTitle: clampString(plan.tripTitle || 'Saved Itinerary', 200),
    overviewSummary: clampString(plan.overviewSummary || '', 2000),
    originCity: clampString(plan.request?.originCity || 'Unknown Origin', 150),
    timingLabel: clampString(plan.timingAssessment?.userTimingLabel || 'Flexible', 150),
    totalNights: Math.max(0, Math.min(365, totalNights)),
    perPersonMidRangeTotal: clampString(
      plan.budgetEstimate?.perPersonMidRangeTotal || 'N/A',
      100
    ),
    planCreatedAt: clampString(plan.createdAt || new Date().toISOString(), 64),
    request: stripUndefinedDeep(plan.request),
    timingAssessment: stripUndefinedDeep(plan.timingAssessment),
    budgetEstimate: stripUndefinedDeep(plan.budgetEstimate),
    flights: stripUndefinedDeep((plan.flights || []).slice(0, 25)),
    cities: stripUndefinedDeep((plan.cities || []).slice(0, 15)),
    intercityTransit: stripUndefinedDeep((plan.intercityTransit || []).slice(0, 20)),
    groundingSources: stripUndefinedDeep((plan.groundingSources || []).slice(0, 20)),
  };

  if (plan.routeOptimizationNote?.trim()) {
    core.routeOptimizationNote = clampString(plan.routeOptimizationNote, 1500);
  }
  if (typeof plan.maxTotalNights === 'number' && plan.maxTotalNights >= 1) {
    core.maxTotalNights = Math.min(365, Math.round(plan.maxTotalNights));
  }
  if (plan.idealRecommendedTotalDays?.trim()) {
    core.idealRecommendedTotalDays = clampString(plan.idealRecommendedTotalDays, 100);
  }
  if (plan.idealTripLengthNote?.trim()) {
    core.idealTripLengthNote = clampString(plan.idealTripLengthNote, 1500);
  }

  return { tripId, core };
}

export async function fetchUserSavedTrips(uid: string): Promise<TripPlan[]> {
  const path = `users/${uid}/savedTrips`;
  try {
    const q = query(
      collection(db, 'users', uid, 'savedTrips'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      return {
        id: String(data.id || docSnap.id),
        createdAt: String(data.planCreatedAt || new Date().toISOString()),
        request: data.request as TripPlan['request'],
        tripTitle: String(data.tripTitle || ''),
        overviewSummary: String(data.overviewSummary || ''),
        routeOptimizationNote:
          typeof data.routeOptimizationNote === 'string'
            ? data.routeOptimizationNote
            : undefined,
        maxTotalNights:
          typeof data.maxTotalNights === 'number' ? data.maxTotalNights : undefined,
        idealRecommendedTotalDays:
          typeof data.idealRecommendedTotalDays === 'string'
            ? data.idealRecommendedTotalDays
            : undefined,
        idealTripLengthNote:
          typeof data.idealTripLengthNote === 'string'
            ? data.idealTripLengthNote
            : undefined,
        timingAssessment: data.timingAssessment as TripPlan['timingAssessment'],
        budgetEstimate: data.budgetEstimate as TripPlan['budgetEstimate'],
        flights: (Array.isArray(data.flights) ? data.flights : []) as TripPlan['flights'],
        cities: (Array.isArray(data.cities) ? data.cities : []) as TripPlan['cities'],
        intercityTransit: (Array.isArray(data.intercityTransit)
          ? data.intercityTransit
          : []) as TripPlan['intercityTransit'],
        groundingSources: (Array.isArray(data.groundingSources)
          ? data.groundingSources
          : []) as TripPlan['groundingSources'],
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveOrUpdateUserTrip(user: User, plan: TripPlan): Promise<TripPlan> {
  await ensureUserProfile(user);
  const { tripId, core } = buildSanitizedTripPayload(user.uid, plan);
  const path = `users/${user.uid}/savedTrips/${tripId}`;
  const tripRef = doc(db, 'users', user.uid, 'savedTrips', tripId);

  let existingSnap;
  try {
    existingSnap = await getDoc(tripRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(tripRef, {
        ...core,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const { id: _id, ownerId: _ownerId, planCreatedAt: _pca, ...updatable } = core;
    try {
      await updateDoc(tripRef, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return {
    ...plan,
    id: tripId,
  };
}

export async function deleteUserSavedTrip(uid: string, tripId: string): Promise<void> {
  const safeId = sanitizeDocId(tripId);
  const path = `users/${uid}/savedTrips/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedTrips', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
