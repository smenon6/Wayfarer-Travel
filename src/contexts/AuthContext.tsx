import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  deleteUserSavedTrip,
  ensureUserProfile,
  fetchUserSavedTrips,
  saveOrUpdateUserTrip,
  updateUserProfilePreferences,
  type UserProfileData,
} from '../lib/tripRepository';
import type { TripPlan } from '../types/trip';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileData | null;
  authReady: boolean;
  savedTrips: TripPlan[];
  tripsLoading: boolean;
  signInWithGoogle: () => Promise<User>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  signUpWithEmail: (params: {
    email: string;
    password: string;
    displayName?: string;
  }) => Promise<User>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  signOutUser: () => Promise<void>;
  saveTrip: (plan: TripPlan) => Promise<TripPlan>;
  removeSavedTrip: (tripId: string) => Promise<void>;
  updateProfileDetails: (updates: { displayName: string; homeAirport?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const message = error instanceof Error ? error.message : String(error);

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Please choose a password with at least 6 characters.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please try again or reset your password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'Email & Password sign-in is not enabled yet in Firebase Authentication. Enable the Email/Password provider in Firebase Console (Authentication → Sign-in method) or use Google Sign-In.';
    default:
      return message || 'Authentication failed. Please try again.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [savedTrips, setSavedTrips] = useState<TripPlan[]>([]);
  const [tripsLoading, setTripsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (cancelled) return;
      setUser(nextUser);

      if (!nextUser) {
        setProfile(null);
        setSavedTrips([]);
        setTripsLoading(false);
        setAuthReady(true);
        return;
      }

      setTripsLoading(true);
      try {
        const loadedProfile = await ensureUserProfile(nextUser);
        if (cancelled) return;
        setProfile(loadedProfile);

        const trips = await fetchUserSavedTrips(nextUser.uid);
        if (cancelled) return;
        setSavedTrips(trips);
      } catch (err) {
        console.error('Failed loading user profile/trips:', err);
      } finally {
        if (!cancelled) {
          setTripsLoading(false);
          setAuthReady(true);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const prof = await ensureUserProfile(cred.user);
    setProfile(prof);
    return cred.user;
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const prof = await ensureUserProfile(cred.user);
    setProfile(prof);
    return cred.user;
  }, []);

  const signUpWithEmail = useCallback(
    async ({
      email,
      password,
      displayName,
    }: {
      email: string;
      password: string;
      displayName?: string;
    }) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const trimmedName = displayName?.trim();
      if (trimmedName) {
        await updateProfile(cred.user, { displayName: trimmedName });
      }
      const prof = await ensureUserProfile(cred.user, {
        displayName: trimmedName || undefined,
      });
      setProfile(prof);
      return cred.user;
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setSavedTrips([]);
  }, []);

  const saveTrip = useCallback(
    async (plan: TripPlan) => {
      const activeUser = auth.currentUser;
      if (!activeUser) {
        throw new Error('Please sign in to save trips.');
      }
      const saved = await saveOrUpdateUserTrip(activeUser, plan);
      setSavedTrips((prev) => {
        const filtered = prev.filter((t) => t.id !== saved.id);
        return [saved, ...filtered];
      });
      return saved;
    },
    []
  );

  const removeSavedTrip = useCallback(async (tripId: string) => {
    const activeUser = auth.currentUser;
    if (!activeUser) return;
    await deleteUserSavedTrip(activeUser.uid, tripId);
    setSavedTrips((prev) => prev.filter((t) => t.id !== tripId));
  }, []);

  const updateProfileDetails = useCallback(
    async (updates: { displayName: string; homeAirport?: string }) => {
      const activeUser = auth.currentUser;
      if (!activeUser) return;
      if (updates.displayName.trim()) {
        await updateProfile(activeUser, { displayName: updates.displayName.trim() });
      }
      await updateUserProfilePreferences(activeUser.uid, updates);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: updates.displayName.trim() || prev.displayName,
              homeAirport: updates.homeAirport?.trim() || '',
            }
          : prev
      );
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        savedTrips,
        tripsLoading,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        signOutUser,
        saveTrip,
        removeSavedTrip,
        updateProfileDetails,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
