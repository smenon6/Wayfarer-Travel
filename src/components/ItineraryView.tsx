import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Info,
  Minus,
  Plane,
  Plus,
  Printer,
  SlidersHorizontal,
  Train,
  X,
} from 'lucide-react';
import { buildPlainTextItinerary, downloadPrintableHtml } from '../lib/printItinerary';
import { LinkedText } from './LinkedText';
import type { TimingAssessment, TripPlan } from '../types/trip';

interface ItineraryViewProps {
  plan: TripPlan;
  isSaved: boolean;
  onSaveToggle: () => void;
  onAdjustCityDays: (cityIndex: number, delta: number) => void;
  onEditInputs: () => void;
}

type SectionFilter = 'all' | 'timing' | 'flights' | 'cities' | 'transit';

function VerdictBadge({ verdict }: { verdict: TimingAssessment['verdict'] }) {
  if (verdict === 'Ideal Time') {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>Ideal Time</span>
      </span>
    );
  }
  if (verdict === 'Good Shoulder Season') {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
        <Compass className="h-4 w-4 shrink-0" />
        <span>Good Shoulder Season</span>
      </span>
    );
  }
  if (verdict === 'Mixed Conditions') {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
        <Info className="h-4 w-4 shrink-0" />
        <span>Mixed Conditions</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span>Off-Peak / Challenging</span>
    </span>
  );
}

export function ItineraryView({
  plan,
  isSaved,
  onSaveToggle,
  onAdjustCityDays,
  onEditInputs,
}: ItineraryViewProps) {
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all');
  const [selectedCityIndex, setSelectedCityIndex] = useState<number | 'all'>('all');
  const [showPrintFallback, setShowPrintFallback] = useState(false);
  const [downloadedFilename, setDownloadedFilename] = useState<string | null>(null);
  const [copiedItinerary, setCopiedItinerary] = useState(false);

  useEffect(() => {
    if (!showPrintFallback) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowPrintFallback(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showPrintFallback]);

  const handlePrintClick = () => {
    let nativePrintStarted = false;
    const handleBeforePrint = () => {
      nativePrintStarted = true;
    };

    window.addEventListener('beforeprint', handleBeforePrint);

    const mediaQuery =
      typeof window.matchMedia === 'function' ? window.matchMedia('print') : null;
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) nativePrintStarted = true;
    };
    mediaQuery?.addEventListener?.('change', handleMediaChange);

    try {
      window.print();
    } catch {
      nativePrintStarted = false;
    }

    window.setTimeout(() => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      mediaQuery?.removeEventListener?.('change', handleMediaChange);
      if (!nativePrintStarted) {
        setDownloadedFilename(null);
        setCopiedItinerary(false);
        setShowPrintFallback(true);
      }
    }, 300);
  };

  const handleDownloadPrintable = () => {
    const filename = downloadPrintableHtml(plan);
    setDownloadedFilename(filename);
  };

  const handleCopyItinerary = async () => {
    const text = buildPlainTextItinerary(plan);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedItinerary(true);
      window.setTimeout(() => setCopiedItinerary(false), 2500);
    } catch {
      // Fallback copy via temporary textarea
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedItinerary(true);
        window.setTimeout(() => setCopiedItinerary(false), 2500);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const totalNights = plan.cities.reduce(
    (sum, city) => sum + city.stayRecommendation.recommendedDays,
    0
  );
  const returnDestination = plan.request.returnCity?.trim() || plan.request.originCity;
  const outboundFlight = plan.flights[0];
  const returnFlight =
    plan.flights.length > 1 ? plan.flights[plan.flights.length - 1] : undefined;
  const firstCity = plan.cities[0];
  const lastCity = plan.cities[plan.cities.length - 1];
  const flaggedCities = plan.cities.filter((c) => c.practicalityFlag?.flagged);

  const showTiming = sectionFilter === 'all' || sectionFilter === 'timing';
  const showFlights = sectionFilter === 'all' || sectionFilter === 'flights';
  const showTransit = sectionFilter === 'all' || sectionFilter === 'transit';
  const showCities = sectionFilter === 'all' || sectionFilter === 'cities';

  const visibleCities =
    selectedCityIndex === 'all'
      ? plan.cities
      : plan.cities.filter((_, idx) => idx === selectedCityIndex);

  return (
    <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header & Actions */}
      <header className="border-b border-slate-200 pb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span>
                {plan.request.originCity} → {plan.cities.map((c) => c.cityName).join(' → ')} →{' '}
                {returnDestination}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{plan.timingAssessment.userTimingLabel}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              {plan.tripTitle}
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">{plan.overviewSummary}</p>
            {plan.routeOptimizationNote && (
              <p className="text-sm text-slate-700 leading-relaxed pt-1">
                <span className="font-semibold text-slate-900">Route order:</span>{' '}
                {plan.routeOptimizationNote}
              </p>
            )}
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onEditInputs}
              className="min-h-10 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Edit Trip
            </button>
            <button
              type="button"
              onClick={handlePrintClick}
              className="min-h-10 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="h-4 w-4" />
              Print
            </button>
            <button
              type="button"
              onClick={onSaveToggle}
              className={`min-h-10 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isSaved
                  ? 'border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="h-4 w-4" />
                  Saved
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  Save Trip
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 4-Column Summary KPI Strip */}
      <section
        aria-label="Trip summary metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">
            {plan.maxTotalNights !== undefined ? 'Planned Stay' : 'Recommended Total Stay'}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {totalNights} nights
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            Across {plan.cities.length} {plan.cities.length === 1 ? 'city' : 'cities'}
            {plan.idealRecommendedTotalDays
              ? ` · Ideal length: ${plan.idealRecommendedTotalDays}`
              : ''}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Timing Verdict</div>
          <div className="mt-2 text-base">
            <VerdictBadge verdict={plan.timingAssessment.verdict} />
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Best overall: {plan.timingAssessment.bestTimeOverall}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Mid-Range Est. Total</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {plan.budgetEstimate.perPersonMidRangeTotal}
          </div>
          <div className="mt-1 text-xs text-slate-600">Per person (flights, stays, transit)</div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Hotel Sweet Spot</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {plan.budgetEstimate.hotelsEstimatePerNight}
          </div>
          <div className="mt-1 text-xs text-slate-600">Popular 3.5 to 4-star stays</div>
        </div>
      </section>

      {/* Interactive Section Filter Tabs */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Itinerary sections"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {(
            [
              { id: 'all', label: 'Full Itinerary' },
              { id: 'timing', label: 'Best Time & Days' },
              { id: 'flights', label: 'Flights' },
              { id: 'transit', label: 'Transportation' },
              { id: 'cities', label: 'Hotels & Activities' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={sectionFilter === tab.id}
              onClick={() => setSectionFilter(tab.id)}
              className={`min-h-9 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sectionFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          All recommendations target popular mid-range value — neither ultra-luxury nor bare-bones.
        </p>
      </div>

      {/* Section 1: Best Time to Go & Budget Context */}
      {showTiming && (
        <section className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-slate-900">
                When to Go &amp; Seasonal Assessment
              </h2>
              <VerdictBadge verdict={plan.timingAssessment.verdict} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
              <div className="p-6 space-y-2">
                <div className="text-xs font-semibold text-slate-500">
                  Your Planned Window · {plan.timingAssessment.userTimingLabel}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {plan.timingAssessment.verdictReason}
                </p>
              </div>

              <div className="p-6 space-y-2">
                <div className="text-xs font-semibold text-slate-500">
                  Overall Best Time to Visit · {plan.timingAssessment.bestTimeOverall}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {plan.timingAssessment.bestTimeDetails}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200 bg-slate-50/70 px-6 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-slate-900">Flights Est.:</span>{' '}
                <span className="font-mono tabular-nums">{plan.budgetEstimate.flightsEstimate}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-900">Intercity &amp; Local Transit:</span>{' '}
                <span className="font-mono tabular-nums">{plan.budgetEstimate.transitEstimate}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-900">Activities &amp; Dining:</span>{' '}
                <span className="font-mono tabular-nums">
                  {plan.budgetEstimate.activitiesAndFoodEstimate}
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Door-to-Door Itinerary & Days per City */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="max-w-2xl">
                <h2 className="text-xl font-semibold text-slate-900">
                  Door-to-Door Itinerary &amp; Recommended Stay Per City
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Full journey from your departure airport through each stop and back. Adjust nights
                  below or set a stop to Day Trip (0 nights).
                </p>
                {plan.idealTripLengthNote && (
                  <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                    <span className="font-semibold text-slate-900">
                      Recommended trip length
                      {plan.idealRecommendedTotalDays
                        ? ` (${plan.idealRecommendedTotalDays})`
                        : ''}
                      :
                    </span>{' '}
                    {plan.idealTripLengthNote}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0">
                <span className="font-mono text-sm font-medium text-slate-800 tabular-nums">
                  Total: {totalNights} nights
                </span>
                {plan.idealRecommendedTotalDays && (
                  <div className="text-xs text-blue-700 font-medium tabular-nums">
                    Ideal pace: {plan.idealRecommendedTotalDays}
                  </div>
                )}
              </div>
            </div>

            {flaggedCities.length > 0 && (
              <div className="border-b border-amber-200 bg-amber-50/70 px-6 py-3.5 flex items-start gap-2.5 text-sm text-amber-950">
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">
                    Route practicality heads-up ({flaggedCities.map((c) => c.cityName).join(', ')}):
                  </span>{' '}
                  All of your requested cities are included below, though{' '}
                  {flaggedCities.length === 1 ? 'this stop' : 'these stops'} may not make the most
                  sense given your trip length, activities, or transit cost and effort.
                </div>
              </div>
            )}

            <div className="divide-y divide-slate-200">
              {/* Outbound Departure from Origin Airport */}
              {outboundFlight && firstCity && (
                <div className="bg-slate-50/60 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                        <Plane className="h-3.5 w-3.5" />
                        Departure Leg
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{outboundFlight.suggestedDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-800">
                        {outboundFlight.typicalPriceRange}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {plan.request.originCity} → {firstCity.cityName}{' '}
                      <span className="font-mono text-sm font-normal text-slate-500">
                        ({outboundFlight.fromAirportCode} → {outboundFlight.toAirportCode})
                      </span>
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      <LinkedText text={outboundFlight.bookingTip} /> On arrival:{' '}
                      <LinkedText text={firstCity.localTransportation.airportTransfer} />
                    </p>
                  </div>

                  <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                    {outboundFlight.directLinks.slice(0, 4).map((link) => (
                      <a
                        key={`outbound-${link.label}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`min-h-10 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          link.label === 'Google Flights'
                            ? 'bg-blue-700 text-white hover:bg-blue-800'
                            : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {plan.cities.map((city, idx) => {
                const nextTransitLeg =
                  idx < plan.cities.length - 1 ? plan.intercityTransit[idx] : undefined;
                const isDayTrip =
                  Boolean(city.stayRecommendation.isDayTrip) ||
                  city.stayRecommendation.recommendedDays === 0;
                const reachedHardCap =
                  plan.maxTotalNights !== undefined && totalNights >= plan.maxTotalNights;
                return (
                  <div key={`${city.cityName}-${idx}`} className="p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono tabular-nums">
                            {isDayTrip ? `Stop ${idx + 1} · Day Trip` : `Stop ${idx + 1}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{city.country}</span>
                          {isDayTrip && city.stayRecommendation.dayTripFromCity && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-blue-700">
                                Day trip from {city.stayRecommendation.dayTripFromCity}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>
                            Consensus range: {city.stayRecommendation.recommendedRange}
                          </span>
                          {city.stayRecommendation.checkInDate &&
                            city.stayRecommendation.checkOutDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-700">
                                  <Calendar className="h-3.5 w-3.5" />
                                  {city.stayRecommendation.checkInDate} →{' '}
                                  {city.stayRecommendation.checkOutDate}
                                </span>
                              </>
                            )}
                          {city.practicalityFlag?.flagged && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                Flagged stop
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1 text-xl font-semibold text-slate-900">
                          {city.cityName}
                        </h3>
                      </div>

                      <div className="no-print flex items-center gap-2 shrink-0">
                        <span className="text-xs font-medium text-slate-500 mr-1">Your stay:</span>
                        <button
                          type="button"
                          onClick={() => onAdjustCityDays(idx, -1)}
                          disabled={city.stayRecommendation.recommendedDays <= 0}
                          aria-label={`Decrease nights in ${city.cityName}`}
                          className="min-h-10 min-w-10 flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-24 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {isDayTrip
                            ? 'Day trip'
                            : `${city.stayRecommendation.recommendedDays} ${
                                city.stayRecommendation.recommendedDays === 1 ? 'night' : 'nights'
                              }`}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAdjustCityDays(idx, 1)}
                          disabled={
                            city.stayRecommendation.recommendedDays >= 21 || reachedHardCap
                          }
                          title={
                            reachedHardCap
                              ? 'Maximum trip length reached — lower another stop first'
                              : undefined
                          }
                          aria-label={`Increase nights in ${city.cityName}`}
                          className="min-h-10 min-w-10 flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {city.practicalityFlag?.flagged && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-950 flex items-start gap-2.5">
                        <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <div className="font-semibold text-amber-950">
                            Practicality flag: {city.cityName} may not fit this itinerary
                          </div>
                          <p className="text-amber-900 leading-relaxed">
                            {city.practicalityFlag.reason}
                          </p>
                          {city.practicalityFlag.suggestion && (
                            <p className="text-xs font-medium text-amber-900">
                              Suggestion: {city.practicalityFlag.suggestion}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-slate-900">
                          Travel Agent Recommendation
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {city.stayRecommendation.travelAgentView}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-slate-900">
                          Online Creators &amp; Traveler Consensus
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {city.stayRecommendation.influencerConsensus}
                        </p>
                      </div>
                    </div>

                    {nextTransitLeg && (
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                        <span>
                          <span className="font-semibold text-slate-800">Onward transit:</span>{' '}
                          {nextTransitLeg.fromCity} → {nextTransitLeg.toCity} via{' '}
                          {nextTransitLeg.recommendedMode} ({nextTransitLeg.operator},{' '}
                          <span className="font-mono tabular-nums">{nextTransitLeg.duration}</span>,{' '}
                          <span className="font-mono tabular-nums">
                            {nextTransitLeg.estimatedCost}
                          </span>
                          )
                        </span>
                        {nextTransitLeg.ticketPurchaseLinks[0] && (
                          <a
                            href={nextTransitLeg.ticketPurchaseLinks[0].url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="no-print inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline whitespace-nowrap"
                          >
                            <span>{nextTransitLeg.ticketPurchaseLinks[0].label}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Return Leg back to Origin or Selected Return Airport */}
              {returnFlight && lastCity && (
                <div className="bg-slate-50/60 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                        <Plane className="h-3.5 w-3.5" />
                        Return Leg
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{returnFlight.suggestedDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-800">
                        {returnFlight.typicalPriceRange}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {lastCity.cityName} → {returnDestination}{' '}
                      <span className="font-mono text-sm font-normal text-slate-500">
                        ({returnFlight.fromAirportCode} → {returnFlight.toAirportCode})
                      </span>
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Airport transfer from {lastCity.cityName}:{' '}
                      <LinkedText text={lastCity.localTransportation.airportTransfer} />{' '}
                      <LinkedText text={returnFlight.bookingTip} />
                    </p>
                  </div>

                  <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                    {returnFlight.directLinks.slice(0, 4).map((link) => (
                      <a
                        key={`return-${link.label}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`min-h-10 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          link.label === 'Google Flights'
                            ? 'bg-blue-700 text-white hover:bg-blue-800'
                            : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Direct Flight Links */}
      {showFlights && plan.flights.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Flights &amp; Direct Booking Links
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Pre-filled flight searches for your route and dates across major booking portals.
              </p>
            </div>
            <Plane className="h-5 w-5 text-slate-400 shrink-0" />
          </div>

          <div className="divide-y divide-slate-200">
            {plan.flights.map((leg, idx) => (
              <div
                key={`${leg.legLabel}-${idx}`}
                className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-800">{leg.legLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{leg.suggestedDate}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-800">
                      {leg.typicalPriceRange}
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold text-slate-900">
                    {leg.fromCity}{' '}
                    <span className="font-mono text-sm text-slate-500">
                      ({leg.fromAirportCode})
                    </span>{' '}
                    → {leg.toCity}{' '}
                    <span className="font-mono text-sm text-slate-500">
                      ({leg.toAirportCode})
                    </span>
                  </h3>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    <LinkedText text={leg.bookingTip} />
                  </p>

                  {leg.typicalAirlines.length > 0 && (
                    <p className="text-xs text-slate-500">
                      Popular airlines: {leg.typicalAirlines.join(' · ')}
                    </p>
                  )}
                </div>

                <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                  {leg.directLinks.map((link) => (
                    <a
                      key={link.label}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`min-h-10 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        link.label === 'Google Flights'
                          ? 'bg-blue-700 text-white hover:bg-blue-800'
                          : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <span>{link.label}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section 4: Intercity & Local Transportation */}
      {showTransit && (
        <section className="space-y-6">
          {plan.intercityTransit.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    City-to-City Transportation &amp; Tickets
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    Recommended trains, buses, ferries, or regional connections between your stops.
                  </p>
                </div>
                <Train className="h-5 w-5 text-slate-400 shrink-0" />
              </div>

              <div className="divide-y divide-slate-200">
                {plan.intercityTransit.map((leg, idx) => (
                  <div
                    key={`${leg.fromCity}-${leg.toCity}-${idx}`}
                    className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">
                          {leg.recommendedMode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{leg.operator}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{leg.duration}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-800">
                          {leg.estimatedCost}
                        </span>
                      </div>

                      <h3 className="text-lg font-semibold text-slate-900">
                        {leg.fromCity} → {leg.toCity}
                      </h3>

                      <p className="text-sm text-slate-600 leading-relaxed">
                        <LinkedText text={leg.bookingTip} />
                      </p>

                      <p className="text-xs font-medium text-slate-700">
                        {leg.ticketRequiredInAdvance
                          ? 'Advance reservation recommended — book ahead for best seats and standard fares.'
                          : 'Flexible ticketing — tickets can usually be purchased shortly before or at the station.'}
                      </p>
                    </div>

                    <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                      {leg.ticketPurchaseLinks.map((link, lIdx) => (
                        <a
                          key={`${link.label}-${lIdx}`}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`min-h-10 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            lIdx === 0
                              ? 'bg-blue-700 text-white hover:bg-blue-800'
                              : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          <span>{link.label}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Local city transit summary cards when viewing Transit tab */}
          {sectionFilter === 'transit' && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="text-xl font-semibold text-slate-900">
                  Local City Passes &amp; Airport Transfers
                </h2>
              </div>
              <div className="divide-y divide-slate-200">
                {plan.cities.map((city, idx) => (
                  <div
                    key={`${city.cityName}-transit-${idx}`}
                    className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-900">{city.cityName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{city.localTransportation.transitPassName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {city.localTransportation.estimatedDailyTransitCost}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">
                        <span className="font-semibold">Airport transfer:</span>{' '}
                        <LinkedText text={city.localTransportation.airportTransfer} />
                      </p>
                      <p className="text-sm text-slate-600">
                        <LinkedText text={city.localTransportation.summary} />{' '}
                        <LinkedText text={city.localTransportation.ticketAdvice} />
                      </p>
                    </div>
                    <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                      {city.localTransportation.transitLinks.map((link) => (
                        <a
                          key={link.label}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-10 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                        >
                          <span>{link.label}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Section 5: City Guides (Hotels, Local Transit, Activities) */}
      {showCities && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">
                City Guides: Where to Stay, Local Transit &amp; Activities
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Mid-range popular hotels, practical city transit, and high-value activities.
              </p>
            </div>

            {plan.cities.length > 1 && (
              <div
                role="tablist"
                aria-label="Filter by city"
                className="no-print inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
              >
                <button
                  type="button"
                  onClick={() => setSelectedCityIndex('all')}
                  className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCityIndex === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Cities ({plan.cities.length})
                </button>
                {plan.cities.map((city, idx) => (
                  <button
                    key={`${city.cityName}-tab-${idx}`}
                    type="button"
                    onClick={() => setSelectedCityIndex(idx)}
                    className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCityIndex === idx
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {city.cityName}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-8">
            {visibleCities.map((city, idx) => (
              <div
                key={`${city.cityName}-guide-${idx}`}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                {/* City Banner Header */}
                <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500">
                        {city.country}
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono">{city.airportCode}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums">
                          {city.stayRecommendation.isDayTrip ||
                          city.stayRecommendation.recommendedDays === 0
                            ? 'Day trip (0 nights)'
                            : `${city.stayRecommendation.recommendedDays} nights`}
                        </span>
                        {city.stayRecommendation.checkInDate &&
                          city.stayRecommendation.checkOutDate && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-mono tabular-nums">
                                {city.stayRecommendation.checkInDate} to{' '}
                                {city.stayRecommendation.checkOutDate}
                              </span>
                            </>
                          )}
                        {city.practicalityFlag?.flagged && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              Flagged stop
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 text-2xl font-bold text-slate-900">{city.cityName}</h3>
                    </div>

                    {city.stayRecommendation.bestNeighborhoods.length > 0 && (
                      <div className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">Best areas to stay:</span>{' '}
                        {city.stayRecommendation.bestNeighborhoods.join(' · ')}
                      </div>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">
                    {city.seasonalNote}
                  </p>
                  {city.practicalityFlag?.flagged && (
                    <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-950 flex items-start gap-2.5">
                      <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-semibold text-amber-950">
                          Why {city.cityName} is flagged for this itinerary
                        </div>
                        <p className="text-amber-900 leading-relaxed">
                          {city.practicalityFlag.reason}
                        </p>
                        {city.practicalityFlag.suggestion && (
                          <p className="text-xs font-medium text-amber-900">
                            Suggestion: {city.practicalityFlag.suggestion}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Popular Mid-Range Hotels (omitted for 0-night day trips) */}
                {city.stayRecommendation.isDayTrip ||
                city.stayRecommendation.recommendedDays === 0 ||
                city.hotels.length === 0 ? (
                  <div className="border-b border-slate-200 px-6 py-4 bg-slate-50/30">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Day Trip — No Overnight Hotel Needed
                    </h4>
                    <p className="mt-1 text-sm text-slate-600">
                      {city.stayRecommendation.dayTripFromCity
                        ? `Visit ${city.cityName} as a day excursion from your ${city.stayRecommendation.dayTripFromCity} base so you don't need to switch hotels or pay for an extra check-in.`
                        : `Visit ${city.cityName} as a day trip without booking an overnight stay.`}
                    </p>
                  </div>
                ) : (
                <div className="border-b border-slate-200">
                  <div className="px-6 pt-5 pb-3">
                    <h4 className="text-base font-semibold text-slate-900">
                      Popular Social-Media &amp; Mid-Range Stays in {city.cityName}
                    </h4>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {city.hotels.map((hotel, hIdx) => (
                      <div
                        key={`${hotel.name}-${hIdx}`}
                        className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 max-w-2xl">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">
                              {hotel.neighborhood}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{hotel.tierLabel}</span>
                            {hotel.socialBuzzSource && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-blue-700">
                                  {hotel.socialBuzzSource}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-medium text-slate-900 tabular-nums">
                              {hotel.pricePerNight}
                            </span>
                          </div>
                          <h5 className="text-base font-semibold text-slate-900">{hotel.name}</h5>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            <LinkedText text={hotel.whyPopular} />
                          </p>
                        </div>

                        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                          {hotel.bookingLinks.map((link, lIdx) => (
                            <a
                              key={`${link.label}-${lIdx}`}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`min-h-10 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                link.label === 'Booking.com' || lIdx === 0
                                  ? 'border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                                  : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                              }`}
                            >
                              <span>{link.label}</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                )}

                {/* Local Transportation */}
                <div className="border-b border-slate-200 bg-slate-50/40 px-6 py-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-900">
                          Getting Around {city.cityName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{city.localTransportation.transitPassName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-800">
                          {city.localTransportation.estimatedDailyTransitCost}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        <LinkedText text={city.localTransportation.summary} />
                      </p>
                      <p className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">Airport transfer:</span>{' '}
                        <LinkedText text={city.localTransportation.airportTransfer} />
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>
                          <LinkedText text={city.localTransportation.ticketAdvice} />
                        </span>
                      </p>
                    </div>

                    <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                      {city.localTransportation.transitLinks.map((link) => (
                        <a
                          key={link.label}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-10 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                        >
                          <span>{link.label}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Activities */}
                <div>
                  <div className="px-6 pt-5 pb-3">
                    <h4 className="text-base font-semibold text-slate-900">
                      Recommended Activities &amp; Experiences
                    </h4>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {city.activities.map((activity, aIdx) => (
                      <div
                        key={`${activity.title}-${aIdx}`}
                        className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 max-w-2xl">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">{activity.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{activity.duration}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-medium text-slate-900 tabular-nums">
                              {activity.estimatedCost}
                            </span>
                          </div>
                          <h5 className="text-base font-semibold text-slate-900">
                            {activity.title}
                          </h5>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            <LinkedText text={activity.whyRecommended} />
                          </p>
                          <p className="text-xs text-slate-500">
                            Booking note: <LinkedText text={activity.bookingAdvice} />
                          </p>
                        </div>

                        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                          {activity.bookingLinks.map((link, lIdx) => (
                            <a
                              key={`${link.label}-${lIdx}`}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-10 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                            >
                              <span>{link.label}</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Grounding Sources */}
      {plan.groundingSources.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900">
            Reference Sources Consulted
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Live web references retrieved while researching current transit operators, seasonal
            schedules, and official attraction links.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs">
            {plan.groundingSources.map((src, idx) => (
              <a
                key={`${src.url}-${idx}`}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 hover:underline"
              >
                <span className="truncate max-w-[240px]">{src.title}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            ))}
          </div>
        </section>
      )}
      {/* Print / Export Fallback Modal when embedded iframe blocks window.print() */}
      {showPrintFallback && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="print-modal-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
          onClick={() => setShowPrintFallback(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="print-modal-title" className="text-lg font-semibold text-slate-900">
                  Print or Save Itinerary
                </h2>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                  Embedded app previews block the browser&apos;s built-in print dialog. Download a
                  print-ready page to open and print or save as PDF, or copy the full itinerary
                  text.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintFallback(false)}
                aria-label="Close print options"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownloadPrintable}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Download Print-Ready Page (.html)</span>
              </button>

              <button
                type="button"
                onClick={handleCopyItinerary}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {copiedItinerary ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" />
                    <span className="text-emerald-700">Copied Full Itinerary</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Full Itinerary Text</span>
                  </>
                )}
              </button>
            </div>

            {downloadedFilename && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                Downloaded <span className="font-mono font-medium">{downloadedFilename}</span>. Open
                the file in your browser and press{' '}
                <span className="font-semibold">Print / Save as PDF</span>.
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
