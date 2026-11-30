type NavigationLink = readonly [label: string, href: string];

type NavigationGroup = {
  label: string;
  links: readonly NavigationLink[];
};

export const publicNavigationGroups: readonly NavigationGroup[] = [
  {
    label: 'Project',
    links: [
      ['About', '/about'],
      ['Problem', '/problem'],
      ['Solution', '/solution'],
      ['Sustainability', '/sustainability'],
      ['Team', '/team'],
    ],
  },
  {
    label: 'Engineering',
    links: [
      ['Platform overview', '/platform'],
      ['Methodology', '/engineering'],
      ['Architecture', '/architecture'],
      ['Cost efficiency', '/cost-efficiency'],
      ['Scalability', '/scalability'],
      ['Technology', '/technology'],
      ['Future', '/future'],
      ['Contact', '/contact'],
    ],
  },
  {
    label: 'Prototype',
    links: [
      ['Journey planner', '/prototype/journey-planner'],
      ['Traffic intelligence', '/prototype/traffic'],
      ['Road safety', '/prototype/incidents'],
      ['Driver safety', '/prototype/driver-safety'],
      ['Road conditions', '/prototype/road-conditions'],
      ['Fleet optimization', '/prototype/fleet'],
      ['Interactive prototype', '/prototype'],
      ['Operations dashboard', '/dashboard'],
    ],
  },
];
