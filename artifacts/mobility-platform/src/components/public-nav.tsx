import { useState } from 'react';
import { Link } from 'wouter';
import { ChevronDown } from 'lucide-react';
import { publicNavigationGroups } from '@/public-navigation';

export function PublicNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="page-nav">
      <div className="page-nav-inner">
        <Link
          className="page-brand"
          href="/"
          data-testid="link-public-brand"
          onClick={() => setOpen(false)}
        >
          <span className="brand-symbol" aria-hidden="true" />
          WFEO / Intelligent Mobility
        </Link>
        <button
          className="page-menu"
          type="button"
          aria-expanded={open}
          aria-controls="public-nav-groups"
          onClick={() => setOpen((value) => !value)}
          data-testid="button-public-menu"
        >
          {open ? 'Close' : 'Explore'}
        </button>
        <nav
          id="public-nav-groups"
          className="nav-groups"
          aria-label="Platform navigation"
        >
          {publicNavigationGroups.map((group) => (
            <details className="nav-group" key={group.label}>
              <summary data-testid={`group-public-nav-${group.label.toLowerCase()}`}>
                {group.label} <ChevronDown size={12} aria-hidden="true" />
              </summary>
              <div className="nav-popover">
                {group.links.map(([label, href]) => (
                  <Link
                    key={href}
                    href={href}
                    data-testid={`link-public-nav-${href.replaceAll('/', '-')}`}
                    onClick={() => setOpen(false)}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </details>
          ))}
        </nav>
        {open && (
          <nav
            className="mobile-public-nav"
            aria-label="Mobile platform navigation"
          >
            {publicNavigationGroups
              .flatMap((group) => group.links)
              .map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  data-testid={`link-mobile-public-nav-${href.replaceAll('/', '-')}`}
                  onClick={() => setOpen(false)}
                >
                  {label}
                </Link>
              ))}
          </nav>
        )}
      </div>
    </header>
  );
}
