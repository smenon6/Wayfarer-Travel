import { useEffect, useState, type FormEvent } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Compass,
  LogOut,
  MailCheck,
  Plane,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AirportAutocomplete } from './AirportAutocomplete';
import { AuthPanel } from './AuthPanel';

interface ProfileViewProps {
  onOpenSavedTrips: () => void;
  onStartPlanning: (prefillOrigin?: string) => void;
}

export function ProfileView({ onOpenSavedTrips, onStartPlanning }: ProfileViewProps) {
  const {
    user,
    profile,
    authReady,
    savedTrips,
    signOutUser,
    updateProfileDetails,
    resendVerificationEmail,
  } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [homeAirport, setHomeAirport] = useState(profile?.homeAirport || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedNotice, setProfileSavedNotice] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setHomeAirport(profile?.homeAirport || '');
  }, [profile, user]);

  if (!authReady) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          Loading account session...
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Your Wayfarer Account
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Create an account or sign in with your email and password or Google account to save
                itineraries and keep them ready across sessions.
              </p>
            </div>

            <AuthPanel initialMode="signup" />
          </div>

          <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-slate-900">
                Why create a Wayfarer account?
              </h2>
              <div className="divide-y divide-slate-200">
                <div className="py-4 first:pt-0 space-y-1">
                  <div className="text-sm font-semibold text-slate-900">
                    01. Save Multi-City Itineraries
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Keep your route order, seasonal timing notes, day-trip splits, and hotel picks in
                    your personal Saved Trips library.
                  </p>
                </div>
                <div className="py-4 space-y-1">
                  <div className="text-sm font-semibold text-slate-900">
                    02. Reopen &amp; Adjust Nights Anytime
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Changes to city nights automatically recalculate check-in dates, return flights,
                    and booking links inside your saved itinerary.
                  </p>
                </div>
                <div className="py-4 last:pb-0 space-y-1">
                  <div className="text-sm font-semibold text-slate-900">
                    03. Save Your Home Airport
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Store your usual departure airport once so new trip plans start faster.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-500">
                You can still build and preview itineraries without signing in.
              </span>
              <button
                type="button"
                onClick={() => onStartPlanning()}
                className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Trip Planner
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const resolvedName = profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Traveler';
  const initials = resolvedName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const handleSavePreferences = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedNotice(null);
    try {
      await updateProfileDetails({
        displayName: displayName.trim() || resolvedName,
        homeAirport: homeAirport.trim(),
      });
      setProfileSavedNotice('Profile preferences updated.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendVerification = async () => {
    await resendVerificationEmail();
    setVerificationSent(true);
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      {/* Account Summary Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          {profile?.photoUrl || user.photoURL ? (
            <img
              src={profile?.photoUrl || user.photoURL || ''}
              alt={resolvedName}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="h-16 w-16 rounded-full bg-blue-700 text-white font-display text-xl font-bold flex items-center justify-center shrink-0">
              {initials || <UserIcon className="h-6 w-6" />}
            </div>
          )}

          <div className="min-w-0 space-y-1">
            <h1 className="text-2xl font-bold text-slate-900 truncate">{resolvedName}</h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="truncate">{user.email}</span>
              <span aria-hidden="true">·</span>
              <span>
                {profile?.authProvider === 'google' ? 'Google Login' : 'Email & Password'}
              </span>
              {user.emailVerified && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void signOutUser()}
          className="min-h-10 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {!user.emailVerified && profile?.authProvider === 'password' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-950">
          <div className="flex items-start gap-2.5">
            <MailCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              {verificationSent
                ? `Verification email sent to ${user.email}. Check your inbox to confirm your address.`
                : 'Your email address is not verified yet. You can still save trips, or send a verification link anytime.'}
            </span>
          </div>
          {!verificationSent && (
            <button
              type="button"
              onClick={() => void handleSendVerification()}
              className="min-h-9 rounded-lg border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Send Verification Email
            </button>
          )}
        </div>
      )}

      {/* Account Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white">
        <div className="p-6 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Saved Trips in Account</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {savedTrips.length}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSavedTrips}
            className="min-h-10 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Bookmark className="h-4 w-4" />
            View Saved Trips
          </button>
        </div>

        <div className="p-6 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Default Departure Airport</div>
            <div className="mt-1 text-sm font-semibold text-slate-900 truncate max-w-[220px]">
              {profile?.homeAirport || 'Not set yet'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onStartPlanning(profile?.homeAirport || undefined)}
            className="min-h-10 inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Compass className="h-4 w-4" />
            Plan a Trip
          </button>
        </div>
      </div>

      {/* Traveler Settings Form */}
      <form
        onSubmit={handleSavePreferences}
        className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5"
      >
        <div className="border-b border-slate-200 pb-4">
          <h2 className="text-lg font-semibold text-slate-900">Traveler Profile Preferences</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Customize your display name and default departure airport for faster planning.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="profile-display-name"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Display Name
            </label>
            <input
              id="profile-display-name"
              type="text"
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full min-h-11 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="profile-home-airport"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              <span className="inline-flex items-center gap-1.5">
                <Plane className="h-3.5 w-3.5 text-slate-500" />
                Default Home Airport
              </span>
            </label>
            <AirportAutocomplete
              id="profile-home-airport"
              value={homeAirport}
              onChange={setHomeAirport}
              placeholder="Search your usual departure airport"
            />
          </div>
        </div>

        {profileSavedNotice && (
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{profileSavedNotice}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-11 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </section>
  );
}
