import { Calendar, Lock, MapPin, Trash2 } from 'lucide-react';
import type { TripPlan } from '../types/trip';

interface SavedTripsViewProps {
  isSignedIn: boolean;
  authReady: boolean;
  tripsLoading: boolean;
  savedTrips: TripPlan[];
  onOpenTrip: (trip: TripPlan) => void;
  onDeleteTrip: (id: string) => void;
  onStartNew: () => void;
  onOpenProfile: () => void;
}

export function SavedTripsView({
  isSignedIn,
  authReady,
  tripsLoading,
  savedTrips,
  onOpenTrip,
  onDeleteTrip,
  onStartNew,
  onOpenProfile,
}: SavedTripsViewProps) {
  if (!authReady || tripsLoading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="border-b border-slate-200 pb-5">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Saved Trips</h1>
          <p className="mt-1 text-sm text-slate-600">Loading your saved itineraries...</p>
        </div>
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {[0, 1, 2].map((i) => (
            <div key={i} className="p-6 flex items-center justify-between gap-4 animate-pulse">
              <div className="space-y-2.5 flex-1">
                <div className="h-3 w-48 rounded bg-slate-200" />
                <div className="h-5 w-72 rounded bg-slate-200" />
                <div className="h-3.5 w-64 rounded bg-slate-100" />
              </div>
              <div className="h-10 w-32 rounded-lg bg-slate-200 shrink-0" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!isSignedIn) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 text-center">
        <div className="rounded-xl border border-slate-200 bg-white p-10 space-y-5">
          <div className="mx-auto h-12 w-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold text-slate-900">
              Sign in or create an account to view Saved Trips
            </h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Your saved itineraries are tied to your personal Wayfarer account. Sign in with your
              email and password or Google account to save trips and access them anytime.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenProfile}
              className="min-h-11 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Create Account / Sign In
            </button>
            <button
              type="button"
              onClick={onStartNew}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Go to Trip Planner
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (savedTrips.length === 0) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 text-center">
        <div className="rounded-xl border border-slate-200 bg-white p-10">
          <h1 className="text-2xl font-semibold text-slate-900">No saved trips yet</h1>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Generate an itinerary in the Trip Planner and click Save Trip to keep flight links,
            hotel picks, and transit passes saved to your account.
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="mt-6 min-h-11 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
          >
            Plan Your First Trip
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Saved Trips</h1>
          <p className="mt-1 text-sm text-slate-600">
            Reopen any saved itinerary to adjust days per city or access booking links.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartNew}
          className="min-h-10 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
        >
          Plan Another Trip
        </button>
      </div>

      <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {savedTrips.map((trip) => {
          const totalDays = trip.cities.reduce(
            (sum, c) => sum + c.stayRecommendation.recommendedDays,
            0
          );
          return (
            <div
              key={trip.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {trip.request.originCity}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Calendar className="h-3.5 w-3.5" />
                    {trip.timingAssessment.userTimingLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{totalDays} nights</span>
                </div>

                <h2 className="text-lg font-semibold text-slate-900 truncate">
                  {trip.tripTitle}
                </h2>

                <p className="text-sm text-slate-600">
                  {trip.cities
                    .map((c) =>
                      c.stayRecommendation.isDayTrip || c.stayRecommendation.recommendedDays === 0
                        ? `${c.cityName} (Day trip)`
                        : `${c.cityName} (${c.stayRecommendation.recommendedDays}n)`
                    )
                    .join(' → ')}
                  <span className="mx-2 text-slate-300">/</span>
                  <span className="font-mono text-xs text-slate-700 tabular-nums">
                    {trip.budgetEstimate.perPersonMidRangeTotal} est.
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenTrip(trip)}
                  className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Open Itinerary
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTrip(trip.id)}
                  aria-label={`Delete ${trip.tripTitle}`}
                  className="min-h-10 min-w-10 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
