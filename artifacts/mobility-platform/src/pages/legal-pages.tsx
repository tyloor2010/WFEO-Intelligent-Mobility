import { useEffect } from "react";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { PublicNav } from "@/components/public-nav";
import { applyPageSeo } from "@/seo";

type LegalSection = {
  title: string;
  paragraphs: ReactNode[];
};

const privacySections: LegalSection[] = [
  {
    title: "Who operates this project",
    paragraphs: [
      "WFEO Intelligent Mobility is currently a student project, not a registered legal entity. No country of incorporation or governing jurisdiction has been supplied. This notice is an informational draft, not legal advice; those details must be confirmed before commercial or production use.",
      "The project contact for privacy questions is moonasser.official@gmail.com.",
    ],
  },
  {
    title: "Information the demonstration handles",
    paragraphs: [
      "When you sign in, Clerk processes account and authentication information. The project stores demonstration inputs such as journey origins and destinations, preferences, modeled scenario alternatives and selections, vehicle profiles, traffic observations, incident examples, and road reports in its hosted PostgreSQL database. A Google Maps route choice is temporary and is not saved.",
      "The demonstration API is publicly readable. Sign-in is required to create or change demonstration records, but saved records are not private to the person who entered them. Do not submit real driver, incident, health, financial, confidential, or operational information.",
    ],
  },
  {
    title: "Google Maps route requests",
    paragraphs: [
      "When Google Maps routing is available, the origin and destination you submit are sent to Google Maps Platform to calculate route distance and travel time. Google Maps results are returned for the current request only: this project does not save or cache Google route results or geometry. Nearby demonstration traffic and road-report records are matched to a returned route in memory and shown as context only; they do not change Google’s travel time.",
      <>Live Google Maps geometry is not drawn over the project’s OpenStreetMap map. Route values are labeled with Google Maps attribution, and the map link opens Google Maps. Google processes requests under its own terms and privacy policy: <a href="https://cloud.google.com/maps-platform/terms" target="_blank" rel="noreferrer">Google Maps Platform Terms</a> and <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google Privacy Policy</a>.</>,
    ],
  },
  {
    title: "Service providers and cookies",
    paragraphs: [
      "The code uses Clerk for sign-in, Replit-hosted PostgreSQL and application hosting for demonstration records, and Google Maps Platform for route requests when available. Clerk may use session cookies needed for authentication. The project does not add advertising or analytics cookies.",
    ],
  },
  {
    title: "Retention and requests",
    paragraphs: [
      "Demonstration records currently have no automatic expiry and remain in the database until manually removed. The project does not currently provide per-record self-service deletion. Contact the project email to ask about access, correction, or removal; requests may require an operator to act on the demonstration database.",
    ],
  },
  {
    title: "Age and updates",
    paragraphs: [
      "The project is intended for people aged 18 or older. This draft is dated 30 November 2026. Any future paid service, new data use, or change to providers will require an updated notice before it is offered.",
    ],
  },
];

const termsSections: LegalSection[] = [
  {
    title: "Project status and acceptance",
    paragraphs: [
      "WFEO Intelligent Mobility is a student demonstration project, not a registered legal entity. No country of incorporation or governing jurisdiction has been supplied. These terms are an informational draft, not legal advice; the operator and governing-law details must be confirmed before production or commercial use.",
      "By using the site, you agree to use it only as a demonstration and to follow these stated limits. The project contact is moonasser.official@gmail.com.",
    ],
  },
  {
    title: "Demonstration service limits",
    paragraphs: [
      "The platform supports planning and engineering exploration. Modeled costs, fuel use, emissions, road suitability, and any fallback distances or times are estimates, not verified outcomes. Google Maps distance and time, when available, are identified separately. Coverage varies by region and mode.",
      "The platform is not a navigation, emergency response, dispatch, fleet-control, road-closure, or traffic-signal-control service. Do not use it to make safety-critical or operational decisions. Confirm routes, restrictions, accessibility, and conditions with authoritative sources.",
    ],
  },
  {
    title: "Accounts and acceptable use",
    paragraphs: [
      "Accounts are handled through Clerk and are limited to people aged 18 or older. Sign-in is required to create or change demonstration records. The public can read saved demonstration records, so do not submit real, sensitive, confidential, or operational data.",
      "Do not misuse the service, interfere with its availability, submit unlawful material, or attempt to access another person’s account. The project may restrict access to protect the demonstration.",
    ],
  },
  {
    title: "Google Maps Platform",
    paragraphs: [
      <>If Google Maps routes are available, route requests are subject to the <a href="https://cloud.google.com/maps-platform/terms" target="_blank" rel="noreferrer">Google Maps Platform Terms</a> and the <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google Privacy Policy</a>. Google route results are not stored or cached by this project and are not drawn on its OpenStreetMap map. Any displayed distance and time are attributed to Google Maps; other values remain modeled estimates.</>,
    ],
  },
  {
    title: "Paid plans, availability, and rights",
    paragraphs: [
      "Paid plans are planned, but no paid plan or payment collection is currently available. No payment, renewal, cancellation, or refund terms apply today. Separate pricing and purchase terms must be presented before any paid plan is offered.",
      "The project is experimental and has no service-level commitment. Project content and third-party materials remain subject to their respective rights; this draft does not grant ownership or a broader license. Any warranty, liability, or governing-law terms must be reviewed for the applicable jurisdiction before production use.",
    ],
  },
  {
    title: "Changes and contact",
    paragraphs: [
      "These terms are dated 30 November 2026. Updates will be posted on this page. Questions about these terms can be sent to moonasser.official@gmail.com.",
    ],
  },
];

function LegalSections({ sections }: { sections: LegalSection[] }) {
  return (
    <div className="legal-sections">
      {sections.map((section) => (
        <section className="copy-block" key={section.title}>
          <h2>{section.title}</h2>
          {section.paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </section>
      ))}
    </div>
  );
}

export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const isPrivacy = kind === "privacy";
  const path = isPrivacy ? "/privacy" : "/terms";
  const title = isPrivacy ? "Privacy notice" : "Terms of use";
  const sections = isPrivacy ? privacySections : termsSections;

  useEffect(() => {
    applyPageSeo({
      title: `${title} | WFEO Intelligent Mobility`,
      description: `${title} for the WFEO Intelligent Mobility student demonstration project.`,
      path,
    });
  }, [path, title]);

  return (
    <div className="public-page legal-page">
      <PublicNav />
      <main className="page-main">
        <div className="page-kicker">Project information / Legal draft · 30 November 2026</div>
        <h1 className="page-title">{title}</h1>
        <p className="page-lede">
          This is an informational draft for a student project, not legal advice.
          No registered legal entity or governing jurisdiction has been supplied.
          Confirm those details and obtain legal review before production or
          commercial use. See the <Link href={isPrivacy ? "/terms" : "/privacy"}>{isPrivacy ? "Terms of use" : "Privacy notice"}</Link>.
        </p>
        <LegalSections sections={sections} />
      </main>
      <footer className="page-foot">
        <Link href="/">WFEO / Intelligent Mobility</Link>
        <span><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link> · Student demonstration</span>
      </footer>
    </div>
  );
}
