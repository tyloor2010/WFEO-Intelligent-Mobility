import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { applyPageSeo } from '@/seo';
import { SITE_DESCRIPTION, SITE_TITLE } from '../site-config';
import roadwayImage from './assets/roadway-composition.jpg';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const Dashboard = lazy(() => import('@/pages/platform-pages').then(({ Dashboard }) => ({ default: Dashboard })));
const PublicPage = lazy(() => import('@/pages/platform-pages').then(({ PublicPage }) => ({ default: PublicPage })));
const Workbench = lazy(() => import('@/pages/platform-pages').then(({ Workbench }) => ({ default: Workbench })));
const TeamPage = lazy(() => import('@/pages/team-page').then(({ TeamPage }) => ({ default: TeamPage })));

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
        <span><a href="/about">About</a> · <a href="/platform">Platform</a> · <a href="/team">Team</a> · <a href="/dashboard">Operations</a></span>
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
        <Route path="/about">{() => <PublicPage path="/about" />}</Route>
        <Route path="/problem">{() => <PublicPage path="/problem" />}</Route>
        <Route path="/solution">{() => <PublicPage path="/solution" />}</Route>
        <Route path="/platform">{() => <PublicPage path="/platform" />}</Route>
        <Route path="/engineering">{() => <PublicPage path="/engineering" />}</Route>
        <Route path="/architecture">{() => <PublicPage path="/architecture" />}</Route>
        <Route path="/sustainability">{() => <PublicPage path="/sustainability" />}</Route>
        <Route path="/technology">{() => <PublicPage path="/technology" />}</Route>
        <Route path="/future">{() => <PublicPage path="/future" />}</Route>
        <Route path="/contact">{() => <PublicPage path="/contact" />}</Route>
        <Route path="/team" component={TeamPage} />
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

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
