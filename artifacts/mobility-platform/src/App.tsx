import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { applyPageSeo } from '@/seo';
import { SITE_DESCRIPTION, SITE_TITLE } from '../site-config';
import roadwayImage from './assets/roadway-composition.jpg';
import roadwayImage640 from './assets/roadway-composition-640.webp';
import roadwayImage1024 from './assets/roadway-composition-1024.webp';
import { ClerkProvider, SignIn, SignUp, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';
import { useQueryClient } from '@tanstack/react-query';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const clerkPublishableKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
if (!clerkPublishableKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY for sign-in.');
}

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: '#dedbd2',
    colorForeground: '#f2f1ee',
    colorMutedForeground: '#b9b7b0',
    colorDanger: '#f08474',
    colorBackground: '#1c1d1a',
    colorInput: '#272823',
    colorInputForeground: '#f2f1ee',
    colorNeutral: '#d9d6ce',
    fontFamily: 'DM Sans, sans-serif',
    borderRadius: '0.65rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[#1c1d1a] rounded-xl w-[440px] max-w-full overflow-hidden border border-white/10',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'text-[#f2f1ee]',
    headerSubtitle: 'text-[#b9b7b0]',
    socialButtonsBlockButtonText: 'text-[#f2f1ee]',
    formFieldLabel: 'text-[#e7e5df]',
    footerActionLink: 'text-[#e7e5df]',
    footerActionText: 'text-[#b9b7b0]',
    dividerText: 'text-[#b9b7b0]',
    identityPreviewEditButton: 'text-[#e7e5df]',
    formFieldSuccessText: 'text-[#b6d3b2]',
    alertText: 'text-[#f2f1ee]',
    logoBox: 'opacity-90',
    logoImage: 'max-h-8',
    socialButtonsBlockButton: '!bg-[#272823] !border-white/15',
    formButtonPrimary: '!bg-[#dedbd2] !text-[#181916]',
    formFieldInput: '!bg-[#272823] !text-[#f2f1ee] !border-white/15',
    footerAction: 'border-t border-white/10',
    dividerLine: 'bg-white/15',
    alert: '!bg-[#402a27] !border-[#6b3932]',
    otpCodeFieldInput: '!bg-[#272823] !text-[#f2f1ee]',
    formFieldRow: 'text-[#f2f1ee]',
    main: 'text-[#f2f1ee]',
  },
};

const Dashboard = lazy(() => import('@/pages/dashboard-page').then(({ Dashboard }) => ({ default: Dashboard })));
const PublicPage = lazy(() => import('@/pages/public-pages').then(({ PublicPage }) => ({ default: PublicPage })));
const Workbench = lazy(() => import('@/pages/platform-pages').then(({ Workbench }) => ({ default: Workbench })));
const TeamPage = lazy(() => import('@/pages/team-page').then(({ TeamPage }) => ({ default: TeamPage })));
const LegalPage = lazy(() => import('@/pages/legal-pages').then(({ LegalPage }) => ({ default: LegalPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    applyPageSeo({
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      path: '/',
    });
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="site-shell" id="top">
      <header className="topbar">
        <div className="nav-inner">
          <a className="brand" href="#top" aria-label="WFEO Intelligent Mobility Platform home" data-testid="link-brand" onClick={closeMenu}>
            <span className="brand-symbol" aria-hidden="true" />
          </a>
          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            data-testid="button-mobile-menu"
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
          <nav id="primary-navigation" className={`nav-links${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
            <a href="#overview" onClick={closeMenu} data-testid="link-overview">Overview</a>
            <a href="#systems" onClick={closeMenu} data-testid="link-systems">Systems</a>
            <a href="#engineering" onClick={closeMenu} data-testid="link-engineering">Engineering</a>
            <a href="#impact" onClick={closeMenu} data-testid="link-impact">Impact</a>
            <a href="#prototype" onClick={closeMenu} data-testid="link-prototype">Prototype</a>
            <a href="/team" onClick={closeMenu} data-testid="link-team">Team</a>
          </nav>
        </div>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">
            <span>Moving cities</span>
            <span>toward a</span>
            <span>smarter</span>
            <span>future</span>
          </h1>
          <p>Connecting transportation, road intelligence, and sustainable mobility through one integrated system.</p>
            <a href="#overview" className="hero-button" data-testid="button-hero-explore">
            Explore the platform <span aria-hidden="true">↗</span>
          </a>
        </div>
        <picture className="hero-image-frame">
          <source
            type="image/webp"
            srcSet={`${roadwayImage640} 640w, ${roadwayImage1024} 1024w`}
            sizes="100vw"
          />
          <img
            className="hero-image"
            src={roadwayImage}
            alt="Elevated monochrome view of city streets and moving vehicles"
            width={1024}
            height={1024}
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
        </picture>
      </section>

      <div className="content">
        <section className="section" id="overview" aria-labelledby="overview-title">
          <div className="section-label">01 / Overview</div>
          <div className="intro-grid">
            <h2 id="overview-title">A clearer picture of how a city moves.</h2>
            <div className="intro-copy">
              <p>Mobility is a shared system: streets, vehicles, people, infrastructure, and the decisions that connect them.</p>
              <p>The WFEO Intelligent Mobility Platform brings these layers into one engineering conversation—supporting better-informed planning for connected roads and more sustainable movement.</p>
            </div>
          </div>
          <hr className="rule" />
          <div className="systems" id="systems">
            <div className="section-label">02 / Systems</div>
            <div className="system-row">
              <span className="system-no">01</span>
              <h3>Connected infrastructure</h3>
              <p>Road networks are considered as part of a wider system, with the potential to connect infrastructure and mobility services.</p>
            </div>
            <div className="system-row">
              <span className="system-no">02</span>
              <h3>Road intelligence</h3>
              <p>Relevant transport and roadway information can help engineers understand conditions and consider coordinated responses.</p>
            </div>
            <div className="system-row">
              <span className="system-no">03</span>
              <h3>Sustainable mobility</h3>
              <p>Planning that considers multiple modes and users can support a more balanced approach to how people move through cities.</p>
            </div>
          </div>
        </section>

        <section className="section engineering" id="engineering" aria-labelledby="engineering-title">
          <div>
            <div className="section-label">03 / Engineering</div>
            <h2 id="engineering-title">Infrastructure, viewed as one connected whole.</h2>
          </div>
          <div className="engineering-copy">
            <p>Intelligent mobility depends on thoughtful integration. The platform frames road systems, information, and transport planning as complementary parts of an evolving urban network.</p>
            <p>Its engineering perspective is collaborative: make connections legible, examine how systems interact, and keep the needs of people and place in view.</p>
            <div className="principles">
              <div><span>A.</span> Interoperability</div>
              <div><span>B.</span> Context</div>
              <div><span>C.</span> Stewardship</div>
            </div>
          </div>
        </section>

        <section className="impact" id="impact" aria-labelledby="impact-title">
          <div className="impact-inner">
            <div>
              <div className="section-label">04 / Impact</div>
              <h2 id="impact-title">Better connections begin with a shared view.</h2>
            </div>
            <div className="impact-copy">
              <strong>Designed around the urban ecosystem</strong>
              <p>By bringing transportation, road intelligence, and sustainable mobility into a common frame, the platform encourages informed dialogue between the disciplines shaping city movement.</p>
              <p>It is a foundation for exploration—not a promise of a single answer to every city’s challenges.</p>
            </div>
          </div>
        </section>

        <section className="section prototype" id="prototype" aria-labelledby="prototype-title">
          <div className="section-label">05 / Prototype</div>
          <div className="prototype-panel">
            <div className="prototype-copy">
              <div className="eyebrow">Explore the concept</div>
              <h2 id="prototype-title">A platform for the next mobility conversation.</h2>
              <p>Explore the connected systems, engineering principles, and sustainable mobility ideas behind the WFEO vision.</p>
            </div>
            <a className="prototype-link" href="/prototype" data-testid="link-prototype-overview">Open interactive prototype <span aria-hidden="true">↗</span></a>
          </div>
        </section>
      </div>
      <footer className="footer">
        <a href="#top" data-testid="link-footer-home">WFEO / Intelligent Mobility</a>
        <span><a href="/about">About</a> · <a href="/platform">Platform</a> · <a href="/team">Team</a> · <a href="/dashboard">Operations</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></span>
      </footer>
    </main>
  );
}

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <Suspense fallback={<div className="loading-route" role="status">Loading platform page…</div>}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/sign-in/*?" component={SignInPage} />
        <Route path="/sign-up/*?" component={SignUpPage} />
        <Route path="/about">{() => <PublicPage path="/about" />}</Route>
        <Route path="/problem">{() => <PublicPage path="/problem" />}</Route>
        <Route path="/solution">{() => <PublicPage path="/solution" />}</Route>
        <Route path="/platform">{() => <PublicPage path="/platform" />}</Route>
        <Route path="/engineering">{() => <PublicPage path="/engineering" />}</Route>
        <Route path="/architecture">{() => <PublicPage path="/architecture" />}</Route>
        <Route path="/sustainability">{() => <PublicPage path="/sustainability" />}</Route>
        <Route path="/cost-efficiency">{() => <PublicPage path="/cost-efficiency" />}</Route>
        <Route path="/scalability">{() => <PublicPage path="/scalability" />}</Route>
        <Route path="/technology">{() => <PublicPage path="/technology" />}</Route>
        <Route path="/future">{() => <PublicPage path="/future" />}</Route>
        <Route path="/contact">{() => <PublicPage path="/contact" />}</Route>
        <Route path="/team" component={TeamPage} />
        <Route path="/privacy">{() => <LegalPage kind="privacy" />}</Route>
        <Route path="/terms">{() => <LegalPage kind="terms" />}</Route>
        <Route path="/prototype">{() => <Workbench module="prototype" />}</Route>
        <Route path="/prototype/journey-planner">{() => <Workbench module="journey" />}</Route>
        <Route path="/prototype/traffic">{() => <Workbench module="traffic" />}</Route>
        <Route path="/prototype/incidents">{() => <Workbench module="incidents" />}</Route>
        <Route path="/prototype/driver-safety">{() => <Workbench module="driver-safety" />}</Route>
        <Route path="/prototype/road-conditions">{() => <Workbench module="road-conditions" />}</Route>
        <Route path="/prototype/fleet">{() => <Workbench module="fleet" />}</Route>
        <Route path="/dashboard" component={Dashboard} />
        <Route component={NotFound} />
      </Switch>
      </Suspense>
    </RoutedErrorBoundary>
  );
}

function SignInPage() {
  return (
    <main className="auth-page">
      <a className="auth-back-link" href={basePath || '/'}>WFEO / Intelligent Mobility</a>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </main>
  );
}

function SignUpPage() {
  return (
    <main className="auth-page">
      <a className="auth-back-link" href={basePath || '/'}>WFEO / Intelligent Mobility</a>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </main>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const previousUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (previousUserId.current !== undefined && previousUserId.current !== userId) {
        queryClient.clear();
      }
      previousUserId.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function ClerkRoutedApp() {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: 'Welcome back', subtitle: 'Sign in to access mobility demonstrations' } },
        signUp: { start: { title: 'Create your account', subtitle: 'Sign in before changing demonstration records' } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <Router />
        <Toaster />
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <TooltipProvider>
      <WouterRouter base={basePath}>
        <ClerkRoutedApp />
      </WouterRouter>
    </TooltipProvider>
  );
}

export default App;
