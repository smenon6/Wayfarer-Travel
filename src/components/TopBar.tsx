export type AppTab = 'home' | 'planner' | 'saved' | 'profile';

interface TopBarProps {
  activeView: AppTab;
  savedCount: number;
  hasActiveTrip: boolean;
  isSignedIn: boolean;
  onNavigate: (view: AppTab) => void;
  onNewTrip: () => void;
}

export function TopBar({
  activeView,
  savedCount,
  hasActiveTrip,
  isSignedIn,
  onNavigate,
  onNewTrip,
}: TopBarProps) {
  const navItems: { id: AppTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'planner', label: 'Trip Planner' },
    {
      id: 'saved',
      label: isSignedIn && savedCount > 0 ? `Saved Trips (${savedCount})` : 'Saved Trips',
    },
    { id: 'profile', label: 'Profile' },
  ];

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 rounded"
        >
          Wayfarer
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded ${
                activeView === item.id
                  ? 'text-slate-900 underline decoration-blue-700 decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNewTrip}
            className="min-h-10 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
          >
            {hasActiveTrip ? 'New Trip' : 'Start Planning'}
          </button>
        </div>
      </div>

      <div className="flex md:hidden items-center justify-around border-t border-slate-100 bg-white px-2 py-2 text-xs font-medium text-slate-600">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`min-h-9 px-2 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === item.id ? 'text-blue-700 font-semibold' : ''
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
}
