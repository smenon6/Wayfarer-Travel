import { useEffect } from 'react';
import { Bookmark, X } from 'lucide-react';
import { AuthPanel } from './AuthPanel';

interface AuthModalProps {
  tripTitle?: string;
  onClose: () => void;
  onAuthenticated: () => void;
}

export function AuthModal({ tripTitle, onClose, onAuthenticated }: AuthModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700">
              <Bookmark className="h-3.5 w-3.5" />
              <span>Account Required to Save Trips</span>
            </div>
            <h2 id="auth-modal-title" className="text-xl font-semibold text-slate-900">
              Save your itinerary to Wayfarer
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {tripTitle
                ? `Create an account or sign in to save "${tripTitle}" to your Saved Trips.`
                : 'Create an account or sign in to keep your multi-city trips synced across sessions.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="min-h-9 min-w-9 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <AuthPanel initialMode="signup" onSuccess={onAuthenticated} />
      </div>
    </div>
  );
}
