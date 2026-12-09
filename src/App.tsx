import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Compass, Loader2 } from 'lucide-react';
import { TopBar, type AppTab } from './components/TopBar';
import { HomePage, SAMPLE_ROUTES } from './components/HomePage';
import { TripPlannerForm } from './components/TripPlannerForm';
import { ItineraryView } from './components/ItineraryView';
import { SavedTripsView } from './components/SavedTripsModal';
import { ProfileView } from './components/ProfileView';
import { AuthModal } from './components/AuthModal';
import { useAuth } from './contexts/AuthContext';
import { addDaysIso, buildFlightLinks, buildHotelLinks } from './lib/linkBuilders';
import type { TripPlan, TripRequest } from './types/trip';

const ACTIVE_PLAN_KEY = 'wayfarer_active_plan_v1';
const LAST_REQUEST_KEY = 'wayfarer_last_request_v1';
const SHOW_RESULTS_KEY = 'wayfarer_show_results_v1';

function recalculateDatesAndLinks(plan: TripPlan, cityIndex: number, delta: number): TripPlan {
  const currentTotalNights = plan.cities.reduce(
    (sum, c) => sum + c.stayRecommendation.recommendedDays,
    0
  );
  if (
    delta > 0 &&
    plan.maxTotalNights !== undefined &&
    currentTotalNights + delta > plan.maxTotalNights
  ) {
    return plan;
  }

  let cursorDate =
    plan.request.dateMode === 'exact' && plan.request.startDate
      ? plan.request.startDate
      : undefined;

  const updatedCities = plan.cities.map((city, idx) => {
    const currentDays = city.stayRecommendation.recommendedDays;
    const nextDays = idx === cityIndex ? Math.max(0, Math.min(21, currentDays + delta)) : currentDays;
    const isDayTrip = nextDays === 0;
    const checkInDate = !isDayTrip ? cursorDate : undefined;
    const checkOutDate = !isDayTrip && cursorDate ? addDaysIso(cursorDate, nextDays) : undefined;
    if (checkOutDate) {
      cursorDate = checkOutDate;
    }

    const updatedHotels = city.hotels.map((hotel) => ({
      ...hotel,
      bookingLinks: buildHotelLinks({
        hotelName: hotel.name,
        cityName: city.cityName,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        officialUrl: hotel.officialOrReferenceUrl,
        mentionedTexts: [hotel.whyPopular, hotel.tierLabel, hotel.socialBuzzSource],
      }),
    }));

    return {
      ...city,
      stayRecommendation: {
        ...city.stayRecommendation,
        recommendedDays: nextDays,
        isDayTrip,
        checkInDate,
        checkOutDate,
      },
      hotels: updatedHotels,
    };
  });

  const lastOvernight = [...updatedCities]
    .reverse()
    .find((c) => c.stayRecommendation.recommendedDays > 0);
  const finalCheckOut = lastOvernight?.stayRecommendation.checkOutDate;
  const updatedFlights = plan.flights.map((leg, idx) => {
    let nextDate = leg.suggestedDate;
    if (idx === plan.flights.length - 1 && finalCheckOut) {
      nextDate = finalCheckOut;
    }
    return {
      ...leg,
      suggestedDate: nextDate,
      directLinks: buildFlightLinks({
        fromCity: leg.fromCity,
        fromCode: leg.fromAirportCode,
        toCity: leg.toCity,
        toCode: leg.toAirportCode,
        date: nextDate,
        mentionedTexts: [leg.bookingTip],
      }),
    };
  });

  return {
    ...plan,
    cities: updatedCities,
    flights: updatedFlights,
  };
}

function loadStoredPlan(): TripPlan | null {
  try {
    const raw = localStorage.getItem(ACTIVE_PLAN_KEY);
    return raw ? (JSON.parse(raw) as TripPlan) : null;
  } catch {
    return null;
  }
}

function loadStoredRequest(): TripRequest | undefined {
  try {
    const raw = localStorage.getItem(LAST_REQUEST_KEY);
    return raw ? (JSON.parse(raw) as TripRequest) : undefined;
  } catch {
    return undefined;
  }
}

export default function App() {
  const {
    user,
    profile,
    authReady,
    savedTrips,
    tripsLoading,
    saveTrip,
    removeSavedTrip,
  } = useAuth();

  const [activePlan, setActivePlan] = useState<TripPlan | null>(() => {
    const stored = loadStoredPlan();
    const hash = window.location.hash;
    if (hash.startsWith('#trip=')) {
      const tripId = decodeURIComponent(hash.slice('#trip='.length));
      if (stored && stored.id === tripId) return stored;
    }
    return stored;
  });

  const [lastRequest, setLastRequest] = useState<TripRequest | undefined>(() => {
    const storedReq = loadStoredRequest();
    if (storedReq) return storedReq;
    const storedPlan = loadStoredPlan();
    return storedPlan?.request;
  });

  const [activeView, setActiveView] = useState<AppTab>(() => {
    const hash = window.location.hash;
    if (hash === '#saved') return 'saved';
    if (hash === '#profile') return 'profile';
    if (
      hash.startsWith('#trip=') ||
      hash === '#planner' ||
      hash === '#edit' ||
      hash === '#new'
    ) {
      return 'planner';
    }
    return 'home';
  });

  const [showForm, setShowForm] = useState<boolean>(() => {
    const hash = window.location.hash;
    const stored = loadStoredPlan();
    if (hash.startsWith('#trip=') && stored) return false;
    if (hash === '#edit' || hash === '#new' || hash === '#planner') return true;
    try {
      if (localStorage.getItem(SHOW_RESULTS_KEY) === 'true' && stored) {
        return false;
      }
    } catch {
      // Ignore
    }
    return true;
  });

  const [formKey, setFormKey] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingSavePlan, setPendingSavePlan] = useState<TripPlan | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (activePlan) {
        localStorage.setItem(ACTIVE_PLAN_KEY, JSON.stringify(activePlan));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [activePlan]);

  useEffect(() => {
    try {
      if (lastRequest) {
        localStorage.setItem(LAST_REQUEST_KEY, JSON.stringify(lastRequest));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [lastRequest]);

  useEffect(() => {
    try {
      localStorage.setItem(SHOW_RESULTS_KEY, String(!showForm && Boolean(activePlan)));
    } catch {
      // Ignore storage quota errors
    }
  }, [showForm, activePlan]);

  // If loading a #trip=... URL that wasn't in localStorage, resolve it from cloud savedTrips once loaded
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.startsWith('#trip=') || savedTrips.length === 0) return;
    const tripId = decodeURIComponent(hash.slice('#trip='.length));
    if (activePlan?.id === tripId) return;
    const match = savedTrips.find((t) => t.id === tripId);
    if (match) {
      setActivePlan(match);
      setLastRequest(match.request);
      setShowForm(false);
    }
  }, [savedTrips, activePlan?.id]);

  // Keep browser Back/Forward buttons synced with tabs, results & form
  useEffect(() => {
    const handlePopState = () => {
      const hash = window.location.hash;
      const storedPlan = loadStoredPlan();

      if (hash === '#saved') {
        setActiveView('saved');
        return;
      }
      if (hash === '#profile') {
        setActiveView('profile');
        return;
      }
      if (hash === '' || hash === '#home') {
        setActiveView('home');
        return;
      }

      setActiveView('planner');

      if (hash.startsWith('#trip=')) {
        const tripId = decodeURIComponent(hash.slice('#trip='.length));
        if (storedPlan && storedPlan.id === tripId) {
          setActivePlan(storedPlan);
          setLastRequest(storedPlan.request);
          setShowForm(false);
          return;
        }
        if (storedPlan) {
          setActivePlan(storedPlan);
          setShowForm(false);
          return;
        }
      }

      if (hash === '#edit' || hash === '#new' || hash === '#planner') {
        setShowForm(true);
        return;
      }

      if (storedPlan) {
        setActivePlan(storedPlan);
        setShowForm(false);
      } else {
        setShowForm(true);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateWithHash = (hash: string) => {
    if (window.location.hash !== hash) {
      window.history.pushState({ hash }, '', hash);
    }
  };

  const showTempSaveFeedback = (msg: string) => {
    setSaveFeedback(msg);
    window.setTimeout(() => {
      setSaveFeedback((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handlePlanTrip = async (request: TripRequest) => {
    setIsLoading(true);
    setErrorMessage(null);
    setSaveFeedback(null);
    setLastRequest(request);
    setActiveView('planner');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 95000);

    try {
      const response = await fetch('/api/plan-trip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      const rawText = await response.text();
      let payload: (TripPlan & { error?: string }) | null = null;
      try {
        payload = JSON.parse(rawText) as TripPlan & { error?: string };
      } catch {
        payload = null;
      }

      if (!response.ok || !payload) {
        throw new Error(
          payload?.error ||
            `Could not generate trip itinerary (HTTP ${response.status}). Please try again.`
        );
      }

      setActivePlan(payload);
      setShowForm(false);
      navigateWithHash(`#trip=${encodeURIComponent(payload.id)}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMessage(
          'The trip request took longer than expected. Please try again or split very large itineraries into fewer stops.'
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Something went wrong while planning.';
        setErrorMessage(msg);
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const isCurrentTripSaved = activePlan
    ? savedTrips.some((t) => t.id === activePlan.id)
    : false;

  const handleToggleSave = async () => {
    if (!activePlan) return;
    if (!user) {
      setPendingSavePlan(activePlan);
      return;
    }

    try {
      if (isCurrentTripSaved) {
        await removeSavedTrip(activePlan.id);
        showTempSaveFeedback('Removed from Saved Trips.');
      } else {
        const saved = await saveTrip(activePlan);
        setActivePlan(saved);
        showTempSaveFeedback('Trip saved to your Wayfarer account.');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to update saved trip.');
    }
  };

  const handleAuthModalSuccess = async () => {
    const planToSave = pendingSavePlan;
    setPendingSavePlan(null);
    if (planToSave) {
      try {
        const saved = await saveTrip(planToSave);
        if (activePlan?.id === planToSave.id) {
          setActivePlan(saved);
        }
        showTempSaveFeedback('Account ready — trip saved to your Saved Trips!');
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Unable to save trip.');
      }
    }
  };

  const handleAdjustCityDays = (cityIndex: number, delta: number) => {
    if (!activePlan) return;
    const updated = recalculateDatesAndLinks(activePlan, cityIndex, delta);
    setActivePlan(updated);
    if (user && savedTrips.some((t) => t.id === updated.id)) {
      void saveTrip(updated).catch((err) => {
        console.error('Failed syncing adjusted city days:', err);
      });
    }
  };

  const handleOpenSavedTrip = (trip: TripPlan) => {
    setActivePlan(trip);
    setLastRequest(trip.request);
    setShowForm(false);
    setActiveView('planner');
    navigateWithHash(`#trip=${encodeURIComponent(trip.id)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSavedTrip = async (id: string) => {
    try {
      await removeSavedTrip(id);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not delete saved trip.');
    }
  };

  const handleNewTrip = (prefillOrigin?: string) => {
    const originSeed = prefillOrigin || profile?.homeAirport;
    if (originSeed) {
      setLastRequest({
        originCity: originSeed,
        destinations: ['', ''],
        dateMode: 'flexible',
      });
    } else {
      setLastRequest(undefined);
    }
    setFormKey((k) => k + 1);
    setActiveView('planner');
    setShowForm(true);
    setErrorMessage(null);
    navigateWithHash('#new');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateTab = (view: AppTab) => {
    setActiveView(view);
    if (view === 'home') {
      navigateWithHash('#home');
    } else if (view === 'saved') {
      navigateWithHash('#saved');
    } else if (view === 'profile') {
      navigateWithHash('#profile');
    } else if (activePlan && !showForm) {
      navigateWithHash(`#trip=${encodeURIComponent(activePlan.id)}`);
    } else if (!activePlan) {
      setShowForm(true);
      navigateWithHash('#planner');
    } else {
      navigateWithHash('#edit');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen flex flex-col text-slate-900">
      {/* Faded full-bleed scenic background */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden bg-slate-50"
      >
        <img
          src="/src/assets/images/bg_swiss_alps_1796771376416.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-65 saturate-110"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-50/20 via-slate-50/30 to-slate-50/65" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <TopBar
          activeView={activeView}
          savedCount={savedTrips.length}
          hasActiveTrip={Boolean(activePlan)}
          isSignedIn={Boolean(user)}
          onNavigate={handleNavigateTab}
          onNewTrip={() => handleNewTrip()}
        />

        <main className="flex-1">
          {activeView === 'home' && (
            <HomePage
              isSignedIn={Boolean(user)}
              userDisplayName={profile?.displayName || user?.displayName || undefined}
              savedCount={savedTrips.length}
              onStartPlanning={() => {
                setActiveView('planner');
                if (!activePlan) {
                  setShowForm(true);
                  navigateWithHash('#planner');
                } else if (showForm) {
                  navigateWithHash('#planner');
                } else {
                  navigateWithHash(`#trip=${encodeURIComponent(activePlan.id)}`);
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onTrySampleRoute={(req) => void handlePlanTrip(req)}
              onOpenProfile={() => handleNavigateTab('profile')}
              onOpenSavedTrips={() => handleNavigateTab('saved')}
            />
          )}

          {activeView === 'saved' && (
            <SavedTripsView
              isSignedIn={Boolean(user)}
              authReady={authReady}
              tripsLoading={tripsLoading}
              savedTrips={savedTrips}
              onOpenTrip={handleOpenSavedTrip}
              onDeleteTrip={(id) => void handleDeleteSavedTrip(id)}
              onStartNew={() => handleNewTrip()}
              onOpenProfile={() => handleNavigateTab('profile')}
            />
          )}

          {activeView === 'profile' && (
            <ProfileView
              onOpenSavedTrips={() => handleNavigateTab('saved')}
              onStartPlanning={(origin) => handleNewTrip(origin)}
            />
          )}

          {activeView === 'planner' && (
            <>
              {/* Trip Builder Hero & Form */}
              {(showForm || !activePlan) && (
                <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
                  {activePlan && (
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                      <span className="text-sm text-slate-600">
                        Editing trip parameters or starting a new route
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowForm(false);
                          if (activePlan) {
                            navigateWithHash(`#trip=${encodeURIComponent(activePlan.id)}`);
                          }
                        }}
                        className="text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        Return to current itinerary
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    <div className="lg:col-span-6 relative overflow-hidden rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-0"
                      >
                        <img
                          src="/src/assets/images/bg_popular_sight_1796771516678.jpg"
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top opacity-50 saturate-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-white/55 to-white/82" />
                      </div>

                      <div className="relative z-10 flex flex-col justify-between h-full">
                        <div className="space-y-3 mb-6">
                          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                            Plan your route with advisor pacing and real consensus.
                          </h1>
                          <p className="text-sm sm:text-base font-medium text-slate-800 leading-relaxed">
                            Enter your cities and travel window to see the best season to visit, how
                            many days travel agents and online creators recommend per stop, and
                            direct booking links for mid-range flights, stays, and transit.
                          </p>
                        </div>

                        {errorMessage && (
                          <div
                            role="alert"
                            className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
                          >
                            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>{errorMessage}</span>
                          </div>
                        )}

                        <TripPlannerForm
                          key={formKey}
                          initialValue={lastRequest}
                          isLoading={isLoading}
                          onSubmit={handlePlanTrip}
                        />
                      </div>
                    </div>

                    <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-full overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
                      <img
                        src="/src/assets/images/hero_travel_editorial_1796770750421.jpg"
                        alt="Coastal European promenade at golden hour"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 text-white">
                        <p className="text-xs font-medium text-slate-200">
                          Mid-Range Sweet Spot · Grounded Booking Links · Seasonal Timing
                        </p>
                        <h2 className="mt-1.5 text-2xl font-semibold text-white">
                          Every stay, train pass, and flight search synced to your dates.
                        </h2>
                      </div>
                    </div>
                  </div>

                  {/* Loading Skeleton Overlay State */}
                  {isLoading && (
                    <div
                      aria-live="polite"
                      className="rounded-xl border border-slate-200 bg-white p-8 flex flex-col sm:flex-row items-center gap-5"
                    >
                      <Loader2 className="h-7 w-7 animate-spin text-blue-700 shrink-0" />
                      <div className="space-y-1 text-center sm:text-left">
                        <h3 className="text-lg font-semibold text-slate-900">
                          Researching your itinerary...
                        </h3>
                        <p className="text-sm text-slate-600">
                          Checking seasonal timing, comparing travel agent and online creator stay
                          lengths, and gathering mid-range hotels and official transit ticket links.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Curated Quick-Start Routes */}
                  {!isLoading && (
                    <section className="space-y-5">
                      <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                          <h2 className="text-2xl font-semibold text-slate-900">
                            Popular Multi-City Routes to Try
                          </h2>
                          <p className="mt-1 text-sm text-slate-600">
                            Select a classic route below to generate a complete mid-range plan in
                            one click.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {SAMPLE_ROUTES.map((route) => (
                          <button
                            key={route.title}
                            type="button"
                            onClick={() => void handlePlanTrip(route.request)}
                            className="group text-left rounded-xl border border-slate-200 bg-white overflow-hidden transition-colors hover:border-slate-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                          >
                            <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                              <img
                                src={route.imageUrl}
                                alt={route.imageAlt}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            </div>
                            <div className="p-5 flex items-center justify-between gap-3">
                              <div>
                                <div className="text-xs text-slate-500">{route.subtitle}</div>
                                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                                  {route.title}
                                </h3>
                              </div>
                              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-700 shrink-0 transition-colors" />
                            </div>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}
                </section>
              )}

              {/* Active Itinerary View */}
              {!showForm && activePlan && (
                <>
                  {isLoading && (
                    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
                      <div className="rounded-xl border border-slate-200 bg-white p-6 flex items-center gap-4">
                        <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
                        <span className="text-sm font-medium text-slate-800">
                          Updating your itinerary...
                        </span>
                      </div>
                    </div>
                  )}

                  {saveFeedback && (
                    <div className="no-print mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
                      <div
                        role="status"
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-900 flex items-center gap-2"
                      >
                        <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                        <span>{saveFeedback}</span>
                      </div>
                    </div>
                  )}

                  <ItineraryView
                    plan={activePlan}
                    isSaved={isCurrentTripSaved}
                    onSaveToggle={() => void handleToggleSave()}
                    onAdjustCityDays={handleAdjustCityDays}
                    onEditInputs={() => {
                      setShowForm(true);
                      navigateWithHash('#edit');
                    }}
                  />
                </>
              )}
            </>
          )}
        </main>

        <footer className="no-print border-t border-slate-200 bg-white/95 backdrop-blur-sm mt-16">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-slate-400" />
              <span className="font-medium text-slate-700">Wayfarer</span>
              <span aria-hidden="true">·</span>
              <span>Mid-range multi-city itinerary &amp; transit desk</span>
            </div>
            <div>Verify live carrier schedules and seasonal hours before final purchase.</div>
          </div>
        </footer>
      </div>

      {pendingSavePlan && (
        <AuthModal
          tripTitle={pendingSavePlan.tripTitle}
          onClose={() => setPendingSavePlan(null)}
          onAuthenticated={() => void handleAuthModalSuccess()}
        />
      )}
    </div>
  );
}
