import { useState } from 'react';
import { ROLE_LABELS } from '../../utils/constants';
import { Button, Icon, Spinner } from '../atoms';

const REMEMBER_LOGIN_KEY = 'sentra_lab_remembered_login';

function getRememberedLogin() {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(REMEMBER_LOGIN_KEY) || '';
  } catch {
    return '';
  }
}

export function LoginForm({ onSubmit, loading = false, serverError = null, demoHint = null }) {
  const initialRemembered = getRememberedLogin();
  const [identifier, setIdentifier] = useState(initialRemembered);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(initialRemembered));
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  // Forgot password inline panel state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetTarget, setResetTarget] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    const trimmedIdentifier = identifier.trim();
    const nextErrors = {};
    if (!trimmedIdentifier) nextErrors.identifier = 'Email or Username wajib diisi.';
    if (!password) nextErrors.password = 'Kata sandi wajib diisi.';

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBER_LOGIN_KEY, trimmedIdentifier);
      } else {
        localStorage.removeItem(REMEMBER_LOGIN_KEY);
      }
    } catch {
      // Ignore storage errors in restricted browsing modes
    }

    setFieldErrors({});
    onSubmit({ email: trimmedIdentifier, password });
  }

  function handleQuickFill(user) {
    setIdentifier(user.email);
    setPassword(demoHint.password);
    setFieldErrors({});
  }

  function handleOpenForgot() {
    setResetTarget(identifier.trim());
    setResetError('');
    setResetSent(false);
    setForgotMode(true);
  }

  function handleForgotSubmit(event) {
    event.preventDefault();
    const target = resetTarget.trim();
    if (!target) {
      setResetError('Email or Username wajib diisi.');
      return;
    }
    setResetError('');
    setResetSent(true);
  }

  const demoUsers = demoHint?.users || [];

  const inputBaseClass =
    'h-11 w-full rounded-xl border bg-surface-elevated text-sm text-ink placeholder:text-ink-muted transition-colors focus:bg-surface-card focus:outline-none focus:ring-2 dark:bg-surface-input-dark dark:text-white dark:placeholder:text-ink-placeholder-dark dark:focus:bg-surface-input-focus-dark';

  if (forgotMode) {
    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-[15px] font-bold text-ink dark:text-white">Forgot password?</h2>
          <p className="text-xs leading-relaxed text-ink-muted">
            Masukkan Email or Username Anda untuk mendapatkan instruksi reset kata sandi pada lingkungan lab terisolasi.
          </p>
        </div>

        {resetSent ? (
          <div className="space-y-3 rounded-xl border border-risk-low-border bg-risk-low-bg px-3.5 py-3 text-xs leading-relaxed text-risk-low-ink">
            <div className="flex items-start gap-2.5">
              <Icon name="CheckCircle2" size={16} className="mt-0.5 shrink-0" />
              <p>
                Permintaan reset untuk <strong className="font-semibold">{resetTarget.trim()}</strong> telah dicatat. Karena ini lingkungan lab terisolasi tanpa server email, silakan hubungi administrator <strong>SENTRA LAB</strong> untuk mereset kata sandi akun Anda.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} className="space-y-3.5" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="reset-identifier" className="block text-[12.5px] font-semibold text-ink-secondary">
                Email or Username
              </label>
              <div className="relative">
                <Icon
                  name="User"
                  size={16}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted"
                />
                <input
                  id="reset-identifier"
                  type="text"
                  autoComplete="username"
                  aria-invalid={Boolean(resetError)}
                  placeholder="admin@sentra.lab.test atau admin"
                  value={resetTarget}
                  onChange={(e) => {
                    setResetTarget(e.target.value);
                    if (resetError) setResetError('');
                  }}
                  className={`${inputBaseClass} pr-4 pl-10 ${
                    resetError
                      ? 'border-risk-critical focus:border-risk-critical focus:ring-risk-critical/25'
                      : 'border-line-strong focus:border-brand-600 focus:ring-brand-500/20 dark:border-white/12 dark:focus:border-brand-500'
                  }`}
                />
              </div>
              {resetError && (
                <p role="alert" className="text-xs font-medium text-risk-critical-ink">
                  {resetError}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              className="h-11 w-full rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(91,75,213,0.6)] hover:bg-brand-700"
            >
              Kirim permintaan reset
            </Button>
          </form>
        )}

        <button
          type="button"
          onClick={() => setForgotMode(false)}
          className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-elevated text-xs font-semibold text-ink-secondary transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:border-white/10 dark:bg-surface-input-dark dark:hover:border-line-input-hover-dark dark:hover:text-white"
        >
          <Icon name="ChevronLeft" size={14} />
          <span>Kembali ke login</span>
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-risk-critical-border bg-risk-critical-bg px-3.5 py-2.5 text-xs font-medium text-risk-critical-ink"
        >
          <Icon name="AlertCircle" size={16} className="mt-0.5 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="login-email" className="block text-[12.5px] font-semibold text-ink-secondary">
          Email or Username
        </label>
        <div className="relative">
          <Icon
            name="User"
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted"
          />
          <input
            id="login-email"
            type="text"
            autoComplete="username"
            aria-invalid={Boolean(fieldErrors.identifier)}
            placeholder="admin@sentra.lab.test atau admin"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className={`${inputBaseClass} pr-4 pl-10 ${
              fieldErrors.identifier
                ? 'border-risk-critical focus:border-risk-critical focus:ring-risk-critical/25'
                : 'border-line-strong focus:border-brand-600 focus:ring-brand-500/20 dark:border-white/12 dark:focus:border-brand-500'
            }`}
          />
        </div>
        {fieldErrors.identifier && (
          <p role="alert" className="text-xs font-medium text-risk-critical-ink">
            {fieldErrors.identifier}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="login-password" className="block text-[12.5px] font-semibold text-ink-secondary">
          Kata sandi
        </label>
        <div className="relative">
          <Icon
            name="Lock"
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted"
          />
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            aria-invalid={Boolean(fieldErrors.password)}
            placeholder="Masukkan kata sandi"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${inputBaseClass} pr-11 pl-10 ${
              fieldErrors.password
                ? 'border-risk-critical focus:border-risk-critical focus:ring-risk-critical/25'
                : 'border-line-strong focus:border-brand-600 focus:ring-brand-500/20 dark:border-white/12 dark:focus:border-brand-500'
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            aria-pressed={showPassword}
            className="touch-target inline-flex h-9 w-9 items-center justify-center absolute top-1/2 right-1 -translate-y-1/2 rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <Icon name={showPassword ? 'Eye' : 'EyeOff'} size={16} />
          </button>
        </div>
        {fieldErrors.password && (
          <p role="alert" className="text-xs font-medium text-risk-critical-ink">
            {fieldErrors.password}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <label
            htmlFor="login-remember"
            className="inline-flex cursor-pointer select-none items-center gap-2 text-[12.5px] font-medium text-ink-secondary hover:text-ink dark:hover:text-white"
          >
            <input
              id="login-remember"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => {
                const checked = e.target.checked;
                setRememberMe(checked);
                if (!checked) {
                  try {
                    localStorage.removeItem(REMEMBER_LOGIN_KEY);
                  } catch {
                    // Ignore storage errors
                  }
                }
              }}
              className="h-4 w-4 rounded border-line-strong accent-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
            />
            <span>Remember me</span>
          </label>

          <button
            type="button"
            onClick={handleOpenForgot}
            className="text-[12.5px] font-semibold text-brand-600 transition-colors hover:text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:rounded dark:text-brand-400 dark:hover:text-brand-300"
          >
            Forgot password?
          </button>
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        className="mt-1 h-11 w-full rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(91,75,213,0.6)] hover:bg-brand-700"
        disabled={loading}
      >
        {loading ? (
          <>
            <Spinner size="sm" className="border-white/40 border-t-white" />
            Memproses...
          </>
        ) : (
          'Masuk'
        )}
      </Button>

      {demoHint && demoUsers.length > 0 && (
        <div className="space-y-2.5 pt-2">
          <div className="relative flex items-center">
            <div className="flex-1 border-t border-line-subtle dark:border-white/10" />
            <span className="px-3 text-[11px] font-medium text-ink-muted">
              Akun demo ({demoHint.password})
            </span>
            <div className="flex-1 border-t border-line-subtle dark:border-white/10" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {demoUsers.map((account) => {
              const isSelected =
                identifier.trim().toLowerCase() === account.email ||
                identifier.trim().toLowerCase() === account.email.split('@')[0];
              return (
                <button
                  key={account.id}
                  type="button"
                  onClick={() => handleQuickFill(account)}
                  className={`flex h-9 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
                    isSelected
                      ? 'border-brand-500/50 bg-brand-50 text-brand-700 dark:border-brand-400/60 dark:bg-brand-600/20 dark:text-brand-300'
                      : 'border-line bg-surface-elevated text-ink-secondary hover:border-line-strong hover:text-ink dark:border-white/10 dark:bg-surface-input-dark dark:text-ink-secondary dark:hover:border-line-input-hover-dark dark:hover:text-white'
                  }`}
                >
                  <Icon
                    name={account.role === 'admin' ? 'Shield' : 'Users'}
                    size={13}
                    className={
                      isSelected
                        ? 'text-brand-600 dark:text-brand-400'
                        : 'text-ink-muted'
                    }
                  />
                  <span className="truncate">{ROLE_LABELS[account.role] || account.role}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </form>
  );
}
