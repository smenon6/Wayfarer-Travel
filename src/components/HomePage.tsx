import { ArrowRight, Compass, UserCheck } from 'lucide-react';
import type { TripRequest } from '../types/trip';

export interface SampleRoute {
  title: string;
  subtitle: string;
  imageUrl: string;
  imageAlt: string;
  request: TripRequest;
}

export const SAMPLE_ROUTES: SampleRoute[] = [
  {
    title: 'Tokyo & Kyoto',
    subtitle: '10 nights · Shinkansen rail · Late Spring or Autumn',
    imageUrl: '/src/assets/images/dest_tokyo_kyoto_1796770750500.jpg',
    imageAlt: 'Traditional lantern-lit Kyoto cobblestone street at dusk',
    request: {
      originCity: 'San Francisco (SFO)',
      destinations: ['Tokyo', 'Kyoto'],
      dateMode: 'flexible',
      flexibleMonth: 'October 2027',
      flexibleTotalDays: 10,
      interests: 'Local Food & Markets, Walkable Neighborhoods, Historic Temples',
    },
  },
  {
    title: 'Lisbon & Porto',
    subtitle: '7 nights · Coastal rail · Shoulder Season Sweet Spot',
    imageUrl: '/src/assets/images/dest_lisbon_porto_1796770750590.jpg',
    imageAlt: 'Classic yellow tram ascending a tiled hillside street in Lisbon',
    request: {
      originCity: 'New York (JFK)',
      destinations: ['Lisbon', 'Porto'],
      dateMode: 'flexible',
      flexibleMonth: 'May 2027',
      flexibleTotalDays: 7,
      interests: 'Local Food & Markets, Architecture & Views, Cafe Culture',
    },
  },
  {
    title: 'Rome & Florence',
    subtitle: '8 nights · High-speed Frecciarossa · Spring & Early Fall',
    imageUrl: '/src/assets/images/dest_rome_florence_1796770750394.jpg',
    imageAlt: 'Morning espresso terrace in a sunlit historic Florence piazza',
    request: {
      originCity: 'Chicago (ORD)',
      destinations: ['Rome', 'Florence'],
      dateMode: 'flexible',
      flexibleMonth: 'September 2027',
      flexibleTotalDays: 8,
      interests: 'Museums & History, Local Food & Markets, Walkable Neighborhoods',
    },
  },
];

interface HomePageProps {
  isSignedIn: boolean;
  userDisplayName?: string;
  savedCount: number;
  onStartPlanning: () => void;
  onTrySampleRoute: (request: TripRequest) => void;
  onOpenProfile: () => void;
  onOpenSavedTrips: () => void;
}

export function HomePage({
  isSignedIn,
  userDisplayName,
  savedCount,
  onStartPlanning,
  onTrySampleRoute,
  onOpenProfile,
  onOpenSavedTrips,
}: HomePageProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 relative overflow-hidden rounded-xl border border-slate-200 bg-white p-6 sm:p-10 flex flex-col justify-between gap-8">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
            <img
              src="/src/assets/images/bg_popular_sight_1796771516678.jpg"
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top opacity-40 saturate-110"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-white/70 to-white/92" />
          </div>

          <div className="relative z-10 space-y-4">
            <div className="text-xs font-medium text-slate-600">
              Wayfarer · Multi-City Route &amp; Pacing Desk
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
              Practical multi-city itineraries built around real routes and stays.
            </h1>
            <p className="text-base text-slate-700 leading-relaxed max-w-xl">
              List the cities you want to visit and your travel window. Wayfarer orders your stops
              for the lowest round-trip transit cost, pairs travel advisor pacing with online
              traveler consensus, and attaches direct booking links for every flight, train, hotel,
              and activity.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={onStartPlanning}
              className="min-h-11 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="h-4 w-4" />
              <span>Open Trip Planner</span>
            </button>

            {isSignedIn ? (
              <button
                type="button"
                onClick={onOpenSavedTrips}
                className="min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white/90 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>
                  Saved Trips{savedCount > 0 ? ` (${savedCount})` : ''}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenProfile}
                className="min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white/90 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserCheck className="h-4 w-4" />
                <span>Sign In or Create Account</span>
              </button>
            )}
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
            <div className="text-xs font-medium text-slate-200">
              Cheapest Round-Trip Routing · 0-Night Day Trips · Mid-Range Sweet Spot
            </div>
            <h2 className="mt-1.5 text-2xl font-semibold text-white">
              From origin airport to every city and back home, synced to your dates.
            </h2>
          </div>
        </div>
      </section>

      {/* What Wayfarer Does (2x2 Capability Grid) */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-5 sm:px-8">
          <h2 className="text-2xl font-semibold text-slate-900">How Wayfarer plans your trip</h2>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Every itinerary combines realistic pacing, route cost discipline, and direct portal
            links rather than vague generic lists.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="divide-y divide-slate-200">
            <div className="p-6 sm:p-8 space-y-2">
              <div className="font-mono text-xs text-slate-500">01</div>
              <h3 className="text-lg font-semibold text-slate-900">
                Smart Route Ordering or Your Exact Sequence
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Leave route order on cheapest round-trip and Wayfarer clusters same-country stops
                and links cities by high-speed rail or ferry instead of expensive zigzags. Or lock
                your own exact city order anytime.
              </p>
            </div>
            <div className="p-6 sm:p-8 space-y-2">
              <div className="font-mono text-xs text-slate-500">02</div>
              <h3 className="text-lg font-semibold text-slate-900">
                Day Trips, Ideal Pacing &amp; Practicality Flags
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Stops better visited from a nearby hub become 0-night day trips without extra hotel
                check-ins. If a city does not fit your trip length, preferred activities, or transit
                budget, Wayfarer keeps it visible and flags it honestly.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            <div className="p-6 sm:p-8 space-y-2">
              <div className="font-mono text-xs text-slate-500">03</div>
              <h3 className="text-lg font-semibold text-slate-900">
                Social-Media &amp; Mid-Range Value Stays
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Skip $700/night luxury traps and bare-bones hostels. Get central 3.5 to 4-star
                hotels alongside viral local stays travelers talk about online—such as overnight
                luxury spas in Shanghai or boutique hanoks in Seoul.
              </p>
            </div>
            <div className="p-6 sm:p-8 space-y-2">
              <div className="font-mono text-xs text-slate-500">04</div>
              <h3 className="text-lg font-semibold text-slate-900">
                Direct Links for Flights, Rail &amp; Tickets
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Open pre-filled searches on Google Flights, Trip.com, official national rail portals,
                and attraction booking pages—and save finished itineraries to your Wayfarer account
                to adjust nights anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Quick-Start Routes */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">
              Explore a Ready-Made Multi-City Route
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Click any sample route below to generate a complete itinerary in the Trip Planner.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartPlanning}
            className="text-sm font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
          >
            Build a custom route
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_ROUTES.map((route) => (
            <button
              key={route.title}
              type="button"
              onClick={() => onTrySampleRoute(route.request)}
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
                  <h3 className="mt-1 text-lg font-semibold text-slate-900">{route.title}</h3>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-700 shrink-0 transition-colors" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Account & Saving Callout */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1 max-w-2xl">
          <h2 className="text-xl font-semibold text-slate-900">
            {isSignedIn
              ? `Signed in as ${userDisplayName || 'Wayfarer Traveler'}`
              : 'Save your itineraries with a free Wayfarer account'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isSignedIn
              ? 'Your saved itineraries stay synced to your profile. Open the Trip Planner to build a new route or revisit Saved Trips anytime.'
              : 'Sign up with your email and a password or continue with Google in your Profile to save itineraries, set your home airport, and reopen trips across sessions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!isSignedIn && (
            <button
              type="button"
              onClick={onOpenProfile}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Create Account / Log In
            </button>
          )}
          <button
            type="button"
            onClick={onStartPlanning}
            className="min-h-10 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Start Planning
          </button>
        </div>
      </section>
    </div>
  );
}
