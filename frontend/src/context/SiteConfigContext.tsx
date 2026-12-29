import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  DEFAULT_SITE_CONFIG,
  fetchPublicSiteConfig,
  PublicSiteConfig,
} from '../api/siteConfig';

export const SITE_CONFIG_UPDATED_EVENT = 'comparex:site-config-updated';

interface SiteConfigContextValue {
  siteConfig: PublicSiteConfig;
  loading: boolean;
  refreshSiteConfig: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue>({
  siteConfig: DEFAULT_SITE_CONFIG,
  loading: false,
  refreshSiteConfig: async () => undefined,
});

export function notifySiteConfigUpdated(): void {
  window.dispatchEvent(new Event(SITE_CONFIG_UPDATED_EVENT));
}

export function SiteConfigProvider({ children }: { children: ReactNode }) {
  const [siteConfig, setSiteConfig] =
    useState<PublicSiteConfig>(DEFAULT_SITE_CONFIG);
  const [loading, setLoading] = useState(true);

  const refreshSiteConfig = useCallback(async () => {
    try {
      const next = await fetchPublicSiteConfig();
      setSiteConfig(next);
    } catch {
      // Fall back safely to defaults when backend is unreachable.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSiteConfig();

    const handleUpdated = () => {
      void refreshSiteConfig();
    };
    window.addEventListener(SITE_CONFIG_UPDATED_EVENT, handleUpdated);
    return () => {
      window.removeEventListener(SITE_CONFIG_UPDATED_EVENT, handleUpdated);
    };
  }, [refreshSiteConfig]);

  return (
    <SiteConfigContext.Provider
      value={{ siteConfig, loading, refreshSiteConfig }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig(): SiteConfigContextValue {
  return useContext(SiteConfigContext);
}
