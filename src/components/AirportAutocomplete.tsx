import { useEffect, useRef, useState } from 'react';
import { MapPin, Plane } from 'lucide-react';
import { searchAirports } from '../data/airports';
import type { AirportOption } from '../data/airports';

interface AirportAutocompleteProps {
  id: string;
  value: string;
  placeholder: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

export function AirportAutocomplete({
  id,
  value,
  placeholder,
  disabled,
  onChange,
}: AirportAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const matches = searchAirports(value, 8);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (airport: AirportOption) => {
    onChange(`${airport.city} (${airport.code}) — ${airport.name}`);
    setIsOpen(false);
    setActiveIndex(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (!isOpen || matches.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % matches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + matches.length) % matches.length);
    } else if (e.key === 'Enter' && isOpen) {
      const selected = matches[activeIndex];
      if (selected) {
        e.preventDefault();
        handleSelect(selected);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const listboxId = `${id}-listbox`;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen && matches.length > 0}
          aria-controls={listboxId}
          autoComplete="off"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
            setActiveIndex(0);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full min-h-11 rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 disabled:opacity-60"
        />
      </div>

      {isOpen && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1.5 max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg divide-y divide-slate-100"
        >
          {matches.length > 0 ? (
            matches.map((airport, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={airport.code}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => {
                    // Prevent input blur before selection runs
                    e.preventDefault();
                    handleSelect(airport);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    isActive ? 'bg-blue-50 text-slate-900' : 'bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Plane className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {airport.city} · <span className="text-slate-600 font-normal">{airport.name}</span>
                      </div>
                      <div className="text-xs text-slate-500 truncate">{airport.country}</div>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-blue-700 shrink-0">
                    {airport.code}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="px-3.5 py-3 text-xs text-slate-500">
              No listed airport matched — you can still submit "{value.trim()}" as your departure
              location.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
