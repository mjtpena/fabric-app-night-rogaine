import { Compass, Flag, Info, Map, MapPin, ShieldAlert, Trophy } from 'lucide-react';
import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons: Record<string, typeof Map> = {
  '/': Map,
  '/punch': MapPin,
  '/planner': Compass,
  '/controls': Flag,
  '/finish': Trophy,
  '/hops': ShieldAlert,
  '/about': Info,
};

const nav = config.nav.map((item) => {
  const Icon = icons[item.to];
  return Icon ? { ...item, icon: <Icon className="h-4 w-4" /> } : item;
});

mountApp({ ...config, nav }, <App />);
