import { useState } from 'react';
import { ArrowDown, ArrowUp, Calendar, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import { AirportAutocomplete } from './AirportAutocomplete';
import type { TripRequest } from '../types/trip';

interface TripPlannerFormProps {
  initialValue?: TripRequest;
  isLoading: boolean;
  onSubmit: (request: TripRequest) => void;
}

const INTEREST_PRESETS = [
  'Local Food & Markets',
  'Museums & History',
  'Walkable Neighborhoods',
  'Architecture & Views',
  'Day Trips & Nature',
  'Cafe Culture & Nightlife',
];

const UPCOMING_MONTHS = [
  'March 2027',
  'April 2027',
  'May 2027',
  'June 2027',
  'September 2027',
  'October 2027',
  'November 2027',
  'December 2027',
];

export function TripPlannerForm({ initialValue, isLoading, onSubmit }: TripPlannerFormProps) {
  const [originCity, setOriginCity] = useState(initialValue?.originCity || '');
  const [returnCity, setReturnCity] = useState(initialValue?.returnCity || '');
  const [destinations, setDestinations] = useState<string[]>(
    initialValue?.destinations && initialValue.destinations.length > 0
      ? initialValue.destinations
      : ['', '']
  );
  const [cityOrderMode, setCityOrderMode] = useState<'cheapest' | 'preferred'>(
    initialValue?.cityOrderMode || 'cheapest'
  );
  const [dateMode, setDateMode] = useState<'exact' | 'flexible'>(
    initialValue?.dateMode || 'flexible'
  );
  const [startDate, setStartDate] = useState(initialValue?.startDate || '');
  const [endDate, setEndDate] = useState(initialValue?.endDate || '');
  const [flexibleMonth, setFlexibleMonth] = useState(initialValue?.flexibleMonth || '');
  const [flexibleTotalDays, setFlexibleTotalDays] = useState<string>(
    initialValue?.flexibleTotalDays ? String(initialValue.flexibleTotalDays) : ''
  );
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState(initialValue?.interests || '');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleAddCity = () => {
    if (destinations.length >= 15) return;
    setDestinations([...destinations, '']);
  };

  const handleUpdateCity = (index: number, value: string) => {
    const next = [...destinations];
    next[index] = value;
    setDestinations(next);
  };

  const handleMoveCity = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= destinations.length) return;
    const next = [...destinations];
    [next[index], next[target]] = [next[target], next[index]];
    setDestinations(next);
  };

  const handleRemoveCity = (index: number) => {
    if (destinations.length <= 1) return;
    setDestinations(destinations.filter((_, i) => i !== index));
  };

  const toggleInterest = (label: string) => {
    setSelectedInterests((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const cleanedOrigin = originCity.trim();
    const cleanedCities = destinations.map((c) => c.trim()).filter(Boolean);

    if (!cleanedOrigin) {
      setValidationError('Please enter your departure city or airport.');
      return;
    }
    if (cleanedCities.length === 0) {
      setValidationError('Please add at least one destination city.');
      return;
    }
    if (dateMode === 'exact') {
      if (!startDate || !endDate) {
        setValidationError('Please select both a start date and return date.');
        return;
      }
      if (endDate <= startDate) {
        setValidationError('Return date must be after the departure date.');
        return;
      }
    } else if (!flexibleMonth.trim()) {
      setValidationError('Please enter a target month or season.');
      return;
    }

    const combinedInterests = [
      ...selectedInterests,
      ...(customInterest.trim() ? [customInterest.trim()] : []),
    ].join(', ');

    const parsedDays = Number(flexibleTotalDays);

    onSubmit({
      originCity: cleanedOrigin,
      returnCity: returnCity.trim() || undefined,
      destinations: cleanedCities,
      cityOrderMode,
      dateMode,
      startDate: dateMode === 'exact' ? startDate : undefined,
      endDate: dateMode === 'exact' ? endDate : undefined,
      flexibleMonth: dateMode === 'flexible' ? flexibleMonth.trim() : undefined,
      flexibleTotalDays:
        dateMode === 'flexible' && Number.isFinite(parsedDays) && parsedDays > 0
          ? Math.round(parsedDays)
          : undefined,
      interests: combinedInterests || undefined,
    });
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="origin-city"
            className="block text-sm font-semibold text-slate-900 mb-1.5"
          >
            Departing From
          </label>
          <AirportAutocomplete
            id="origin-city"
            value={originCity}
            onChange={setOriginCity}
            placeholder="e.g. New York, SFO, London"
            disabled={isLoading}
          />
        </div>

        <div>
          <label
            htmlFor="return-city"
            className="block text-sm font-semibold text-slate-900 mb-1.5"
          >
            Returning To <span className="font-normal text-slate-500">(Optional)</span>
          </label>
          <AirportAutocomplete
            id="return-city"
            value={returnCity}
            onChange={setReturnCity}
            placeholder="Same as departure, or pick another"
            disabled={isLoading}
          />
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <span className="text-sm font-semibold text-slate-900">
            Cities You Want to Visit{' '}
            <span className="font-normal text-xs text-slate-500 tabular-nums">
              ({destinations.length})
            </span>
          </span>
          <div
            role="group"
            aria-label="City order preference"
            className="inline-flex rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => setCityOrderMode('cheapest')}
              disabled={isLoading}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cityOrderMode === 'cheapest'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cheapest Round-Trip
            </button>
            <button
              type="button"
              onClick={() => setCityOrderMode('preferred')}
              disabled={isLoading}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cityOrderMode === 'preferred'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Keep My Order
            </button>
          </div>
        </div>
        <p className="text-xs text-slate-500 mb-2">
          {cityOrderMode === 'cheapest'
            ? 'List cities in any order — Wayfarer automatically sequences them for the cheapest round-trip with minimal backtracking.'
            : 'Cities will be visited in your exact stop order from 1 to ' +
              destinations.length +
              '. Use the arrows to adjust.'}
        </p>

        <div className="space-y-2">
          {destinations.map((city, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              {cityOrderMode === 'preferred' && (
                <span className="w-6 text-center font-mono text-xs font-semibold text-slate-500 tabular-nums shrink-0">
                  {idx + 1}.
                </span>
              )}
              <input
                type="text"
                value={city}
                onChange={(e) => handleUpdateCity(idx, e.target.value)}
                placeholder={
                  idx === 0
                    ? 'e.g. Tokyo, Paris, or Rome'
                    : idx === 1
                      ? 'e.g. Kyoto, Amsterdam, or Florence (optional)'
                      : 'e.g. Osaka, Venice, or Seville'
                }
                aria-label={`Destination city ${idx + 1}`}
                disabled={isLoading}
                className="flex-1 min-w-0 min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 disabled:opacity-60"
              />
              {cityOrderMode === 'preferred' && destinations.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => handleMoveCity(idx, -1)}
                    disabled={isLoading || idx === 0}
                    aria-label={`Move ${city || `city ${idx + 1}`} earlier`}
                    className="min-h-10 min-w-9 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-30 cursor-pointer shrink-0"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveCity(idx, 1)}
                    disabled={isLoading || idx === destinations.length - 1}
                    aria-label={`Move ${city || `city ${idx + 1}`} later`}
                    className="min-h-10 min-w-9 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-30 cursor-pointer shrink-0"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              {destinations.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveCity(idx)}
                  disabled={isLoading}
                  aria-label={`Remove ${city || 'city'}`}
                  className="min-h-10 min-w-9 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-30 cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {destinations.length < 15 && (
          <button
            type="button"
            onClick={handleAddCity}
            disabled={isLoading}
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 py-1.5 cursor-pointer disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add another city
          </button>
        )}
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-sm font-semibold text-slate-900">When Do You Want to Go?</span>
          <div
            role="group"
            aria-label="Date selection mode"
            className="inline-flex rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => setDateMode('flexible')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                dateMode === 'flexible'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Month / Flexible
            </button>
            <button
              type="button"
              onClick={() => setDateMode('exact')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                dateMode === 'exact'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Exact Dates
            </button>
          </div>
        </div>

        {dateMode === 'exact' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="start-date" className="block text-xs text-slate-600 mb-1">
                Departure Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  disabled={isLoading}
                  className={`w-full min-h-11 rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 ${
                    startDate ? 'text-slate-900' : 'text-slate-400'
                  }`}
                />
              </div>
            </div>
            <div>
              <label htmlFor="end-date" className="block text-xs text-slate-600 mb-1">
                Return Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  disabled={isLoading}
                  className={`w-full min-h-11 rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 ${
                    endDate ? 'text-slate-900' : 'text-slate-400'
                  }`}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="flexible-month" className="block text-xs text-slate-600 mb-1">
                Target Month or Season
              </label>
              <input
                id="flexible-month"
                type="text"
                list="month-suggestions"
                value={flexibleMonth}
                onChange={(e) => setFlexibleMonth(e.target.value)}
                placeholder="e.g. October 2027 or Late Spring"
                disabled={isLoading}
                className="w-full min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
              <datalist id="month-suggestions">
                {UPCOMING_MONTHS.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="total-days" className="block text-xs text-slate-600 mb-1">
                Total Nights (Optional)
              </label>
              <input
                id="total-days"
                type="number"
                min={1}
                max={60}
                value={flexibleTotalDays}
                onChange={(e) => setFlexibleTotalDays(e.target.value)}
                placeholder="e.g. 10"
                disabled={isLoading}
                className="w-full min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>
          </div>
        )}
      </div>

      <div>
        <span className="block text-sm font-semibold text-slate-900 mb-2">
          What Interests You Most?
        </span>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {INTEREST_PRESETS.map((interest) => {
            const active = selectedInterests.includes(interest);
            return (
              <button
                key={interest}
                type="button"
                onClick={() => toggleInterest(interest)}
                disabled={isLoading}
                className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-blue-700 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {interest}
              </button>
            );
          })}
        </div>
        <input
          type="text"
          value={customInterest}
          onChange={(e) => setCustomInterest(e.target.value)}
          placeholder="e.g. ramen spots, art museums, scenic train rides, hidden cafes"
          aria-label="Custom travel interests"
          disabled={isLoading}
          className="w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
        />
      </div>

      {validationError && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {validationError}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Building your optimal itinerary...</span>
          </>
        ) : (
          <>
            <Search className="h-4 w-4" />
            <span>Build Trip Plan</span>
          </>
        )}
      </button>
    </form>
  );
}
