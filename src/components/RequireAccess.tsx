import type { ReactNode, KeyboardEvent } from 'react';
import { useEffect, useState } from 'react';

function PasswordGate({ onUnlocked }: { onUnlocked: () => void }) {
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<
    'idle' | 'error' | 'success'
  >('idle');

  const handleSubmit = async () => {
    const trimmed = password.trim();
    if (!trimmed) {
      setPasswordStatus('error');
      return;
    }

    setIsSubmitting(true);
    setPasswordStatus('idle');

    try {
      const res = await fetch('/api/access/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: trimmed }),
      });

      const data: { ok?: boolean; error?: string } = await res
        .json()
        .catch(() => ({}));

      if (!res.ok || !data.ok) {
        setPasswordStatus('error');
        return;
      }

      setPasswordStatus('success');
      window.setTimeout(() => onUnlocked(), 250);
    } catch {
      setPasswordStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSubmit();
  };

  const isDisabled = isSubmitting || passwordStatus === 'success' || !password.trim();

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-3">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-4">
        <div className="mb-2">
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 leading-tight">
            Convoy
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            A visual pipeline builder for data transformations
          </p>
        </div>

        <h2 className="text-base sm:text-lg font-semibold mb-1">Enter access password</h2>
        <p className="text-sm text-gray-600 mb-2">
          This demo is lightly gated. Enter the shared password to continue.
        </p>

        <div className="relative mb-2">
          <input
            type="password"
            className={`w-full p-1.5 rounded-md text-sm sm:text-base transition-[border-color,box-shadow] duration-200 outline-none ${
              passwordStatus === 'error'
                ? 'border-2 border-red-500 ring-2 ring-red-500/35 shadow-[0_0_0_1px_rgba(239,68,68,0.2)]'
                : passwordStatus === 'success'
                  ? 'border-2 border-green-500 ring-2 ring-green-500/35 shadow-[0_0_0_1px_rgba(34,197,94,0.2)]'
                  : 'border border-gray-300'
            }`}
            placeholder="Enter password"
            value={password}
            disabled={isSubmitting || passwordStatus === 'success'}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordStatus !== 'idle') setPasswordStatus('idle');
            }}
            onKeyDown={handleKeyDown}
            autoFocus
            aria-label="Access password"
            aria-invalid={passwordStatus === 'error'}
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={isDisabled}
          className={`w-full py-1.5 rounded-md border ${
            isDisabled
              ? 'border-gray-300 bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'border-blue-500 bg-blue-500 text-white hover:bg-blue-600'
          } transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 font-medium`}
          aria-label="Unlock Convoy"
        >
          {isSubmitting ? 'Checking...' : 'Unlock'}
        </button>
      </div>
    </div>
  );
}

export default function RequireAccess({ children }: { children: ReactNode }) {
  const [isUnlocked, setIsUnlocked] = useState<boolean | null>(null);

  useEffect(() => {
    if (isUnlocked === true) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isUnlocked]);

  useEffect(() => {
    let isMounted = true;

    const check = async () => {
      try {
        const res = await fetch('/api/access/status', { method: 'GET' });
        const data: { unlocked?: boolean } = await res
          .json()
          .catch(() => ({}));

        if (isMounted) setIsUnlocked(!!data.unlocked);
      } catch {
        if (isMounted) setIsUnlocked(false);
      }
    };

    check();

    return () => {
      isMounted = false;
    };
  }, []);

  if (isUnlocked === null) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-3">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-gray-600" />
      </div>
    );
  }

  if (!isUnlocked) {
    return <PasswordGate onUnlocked={() => setIsUnlocked(true)} />;
  }

  return <>{children}</>;
}
