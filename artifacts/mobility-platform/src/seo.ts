import {
  DEFAULT_SITE_URL,
  SITE_DESCRIPTION,
  resolveSiteUrl,
} from '../site-config';

type PageSeo = {
  title: string;
  description: string;
  path?: string;
  noIndex?: boolean;
};

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  );

  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.content = content;
}

function upsertCanonical(href?: string) {
  let element = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  );

  if (!href) {
    element?.remove();
    return;
  }

  if (!element) {
    element = document.createElement('link');
    element.rel = 'canonical';
    document.head.appendChild(element);
  }

  element.href = href;
}

export function applyPageSeo({
  title,
  description = SITE_DESCRIPTION,
  path,
  noIndex = false,
}: PageSeo) {
  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:site_name', 'WFEO | Intelligent Mobility');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

  if (noIndex || !path) {
    upsertCanonical();
    document.head
      .querySelector('meta[property="og:url"]')
      ?.remove();
    return;
  }

  const configuredUrl = import.meta.env.VITE_SITE_URL?.trim();
  const siteUrl = resolveSiteUrl(configuredUrl || DEFAULT_SITE_URL);
  const route = path === '/' ? '' : path.replace(/^\/+/, '');
  const pageUrl = new URL(route, `${siteUrl}/`).toString();
  const imageUrl = new URL('og-image.jpg', `${siteUrl}/`).toString();

  upsertCanonical(pageUrl);
  upsertMeta('property', 'og:url', pageUrl);
  upsertMeta('property', 'og:image', imageUrl);
  upsertMeta('name', 'twitter:image', imageUrl);
}
