import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ThemeContext } from './themeContext';

const THEME_STORAGE_KEY = 'sentra_lab_theme';
const BLAST_DURATION_MS = 580;

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getBlastOrigin(event) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const target = event?.currentTarget;

  if (target && typeof target.getBoundingClientRect === 'function') {
    const rect = target.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
  }

  if (typeof event?.clientX === 'number' && typeof event?.clientY === 'number' && (event.clientX > 0 || event.clientY > 0)) {
    return { x: event.clientX, y: event.clientY };
  }

  return { x: vw / 2, y: vh / 2 };
}

function spawnShockwaveRing(x, y, maxRadius, toDark) {
  const ring = document.createElement('div');
  ring.className = toDark ? 'theme-shockwave theme-shockwave--dark' : 'theme-shockwave theme-shockwave--light';
  const diameter = maxRadius * 2;
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  ring.style.width = `${diameter}px`;
  ring.style.height = `${diameter}px`;
  document.body.appendChild(ring);

  const anim = ring.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.01)', opacity: 0.95, borderWidth: '10px' },
      { transform: 'translate(-50%, -50%) scale(0.32)', opacity: 0.65, borderWidth: '6px', offset: 0.35 },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 0, borderWidth: '1.5px' },
    ],
    {
      duration: BLAST_DURATION_MS + 60,
      easing: 'cubic-bezier(0.18, 0.88, 0.22, 1)',
      fill: 'forwards',
    }
  );

  anim.finished.finally(() => {
    ring.remove();
  });
}

function spawnBlastFlash(x, y, toDark) {
  const flash = document.createElement('div');
  flash.className = toDark ? 'theme-blast-flash theme-blast-flash--dark' : 'theme-blast-flash theme-blast-flash--light';
  flash.style.left = `${x}px`;
  flash.style.top = `${y}px`;
  document.body.appendChild(flash);

  const anim = flash.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0.9 },
      { transform: 'translate(-50%, -50%) scale(2.8)', opacity: 0 },
    ],
    {
      duration: 420,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      fill: 'forwards',
    }
  );

  anim.finished.finally(() => {
    flash.remove();
  });
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);
  const themeRef = useRef(theme);
  const liveBlastHandlerRef = useRef(null);

  useEffect(() => {
    themeRef.current = theme;
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const registerLiveBlastHandler = useCallback((handler) => {
    liveBlastHandlerRef.current = handler;
    return () => {
      if (liveBlastHandlerRef.current === handler) {
        liveBlastHandlerRef.current = null;
      }
    };
  }, []);

  const toggleTheme = useCallback((event) => {
    const prevTheme = themeRef.current;
    const nextTheme = prevTheme === 'dark' ? 'light' : 'dark';
    const toDark = nextTheme === 'dark';

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setTheme(nextTheme);
      return;
    }

    const { x, y } = getBlastOrigin(event);
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;

    // Prefer zero-freeze live 60fps blast when mounted (e.g. login page radar canvas)
    if (liveBlastHandlerRef.current) {
      spawnBlastFlash(x, y, toDark);
      spawnShockwaveRing(x, y, maxRadius, toDark);
      liveBlastHandlerRef.current({
        x,
        y,
        maxRadius,
        duration: BLAST_DURATION_MS,
        toDark,
      });
      root.classList.toggle('dark', toDark);
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      themeRef.current = nextTheme;
      setTheme(nextTheme);
      return;
    }

    const canViewTransition =
      typeof document !== 'undefined' &&
      typeof document.startViewTransition === 'function';

    if (!canViewTransition) {
      setTheme(nextTheme);
      return;
    }

    root.classList.add('theme-switching');

    let transition;
    try {
      transition = document.startViewTransition(() => {
        root.classList.toggle('dark', toDark);
        localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        themeRef.current = nextTheme;
        flushSync(() => {
          setTheme(nextTheme);
        });
      });
    } catch {
      root.classList.remove('theme-switching');
      setTheme(nextTheme);
      return;
    }

    transition.ready
      .then(() => {
        spawnBlastFlash(x, y, toDark);
        spawnShockwaveRing(x, y, maxRadius, toDark);

        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: BLAST_DURATION_MS,
            easing: 'cubic-bezier(0.18, 0.88, 0.22, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // Ignore aborted transitions from rapid clicks
      });

    transition.finished.finally(() => {
      root.classList.remove('theme-switching');
    });
  }, []);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
      registerLiveBlastHandler,
    }),
    [theme, toggleTheme, registerLiveBlastHandler]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
