import { AppMarker } from './AppMarker.js';
import { Control } from './Control.js';
import { Hunt } from './Hunt.js';
import { Person } from './Person.js';
import { Punch } from './Punch.js';
import { Ruling } from './Ruling.js';
import { Team } from './Team.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Hunt: Hunt;
  Control: Control;
  Team: Team;
  Punch: Punch;
  Ruling: Ruling;
};

export const schema = [Person, AppMarker, Hunt, Control, Team, Punch, Ruling];
