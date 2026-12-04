import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface RouterContextValue {
  pathname: string;
  navigate: (to: string, opts?: { instant?: boolean }) => void;
  commitNavigation: (to: string) => void;
}

const RouterContext = createContext<RouterContextValue>({
  pathname: '/',
  navigate: () => {},
  commitNavigation: () => {},
});

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [pathname, setPathname] = useState<string>(() => {
    const p = window.location.pathname;
    return p === '/contact' ? '/contact' : '/';
  });

  // Dynamic route-aware SEO metadata (title, description, canonical, og:url)
  useEffect(() => {
    const isContact = pathname === '/contact';
    const title = isContact
      ? 'Scope Your Build | Phatom Labs Web Design Studio'
      : 'Phatom Labs | Conversion-Focused Web Design & Interactive Builds';
    const description = isContact
      ? 'Share your website goals, timeline, or current URL. Work 1:1 with the founder to scope pricing and architecture transparently.'
      : 'Phatom Labs is a founder-led web design studio crafting fast, conversion-focused websites, targeted site upgrades, design systems, and interactive React & WebGL builds for US & global teams.';
    const url = isContact ? 'https://labs.phatom.dev/contact' : 'https://labs.phatom.dev/';

    document.title = title;
    const setMeta = (selector: string, val: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', val);
    };
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:url"]', url);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', url);
  }, [pathname]);

  useEffect(() => {
    const onPopState = () => {
      const p = window.location.pathname;
      setPathname(p === '/contact' ? '/contact' : '/');
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const commitNavigation = useCallback((to: string) => {
    const normalized = to === '/contact' ? '/contact' : '/';
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setPathname(normalized);
    window.scrollTo(0, 0);
  }, []);

  const navigate = useCallback(
    (to: string, opts?: { instant?: boolean }) => {
      const normalized = to === '/contact' ? '/contact' : '/';
      if (normalized === pathname) return;
      if (opts?.instant) {
        commitNavigation(normalized);
        return;
      }
      window.dispatchEvent(
        new CustomEvent('navigate-with-transition', { detail: { url: normalized } })
      );
    },
    [pathname, commitNavigation]
  );

  return (
    <RouterContext.Provider value={{ pathname, navigate, commitNavigation }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}

export function AppLink({
  href,
  children,
  className = '',
  onClick,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { navigate } = useRouter();
  const isInternal = href.startsWith('/');

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (!isInternal) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(href);
  };

  return (
    <a href={href} className={className} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
