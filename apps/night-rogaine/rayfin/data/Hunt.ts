import { date, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type HuntStatus = 'planned' | 'running' | 'finished';

/** Rogaine hunt configuration owned by the organiser. */
@entity()
@role('authenticated', 'read')
@role('authenticated', ['create', 'update', 'delete'], {
  policy: (claims, item) => claims.sub.eq(item.organiserSub),
})
export class Hunt {
  @uuid() id!: string;
  @text({ min: 3, max: 80 }) name!: string;
  @date() startsAt!: Date;
  @int() durationMin!: number;
  @text({ min: 1, max: 255 }) organiserSub!: string;
  @int() widthM!: number;
  @int() heightM!: number;
  @int() penaltyPerMin!: number;
  @set('planned', 'running', 'finished') status!: HuntStatus;
}
