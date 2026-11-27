/**
 * App configuration. JSX-free so tools/seed-fabric.mjs can load it in Node.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  {
    sub: 'demo-organiser',
    name: 'Kieran O’Sullivan',
    email: 'kieran.osullivan@example.com',
    isAdmin: true,
    role: 'Organiser',
  },
  {
    sub: 'demo-captain',
    name: 'Maya Morales',
    email: 'maya.morales@example.com',
    isAdmin: false,
    role: 'Captain · Magenta Compass',
  },
  {
    sub: 'demo-frostbite',
    name: 'Owen Park',
    email: 'owen.park@example.com',
    isAdmin: false,
    role: 'Captain · Frostbite Four',
  },
];

/** 24x24 orienteering control ring with compass needle. */
export const logoPaths: string[] = [
  'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z',
  'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10Z',
  'M12 2v3M12 19v3M2 12h3M19 12h3',
];

export const config: AppConfig<Schema> = {
  appId: 'night-rogaine',
  title: 'Night Rogaine',
  tagline: 'Dusk orienteering scavenger hunt',
  accent: 'magenta',
  logoPaths,
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Map', end: true },
    { to: '/punch', label: 'Punch Card' },
    { to: '/planner', label: 'Map Case' },
    { to: '/controls', label: 'Control Desk' },
    { to: '/finish', label: 'Finish Chute' },
    { to: '/hops', label: 'Hop Check' },
    { to: '/about', label: 'About' },
  ],
};
