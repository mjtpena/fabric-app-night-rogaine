import { date, entity, role, text, uuid } from '@microsoft/rayfin-core';

/** Immutable checkpoint punch submitted by a team captain. */
@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.captainSub),
})
export class Punch {
  @uuid() id!: string;
  @uuid() huntId!: string;
  @uuid() teamId!: string;
  @uuid() controlId!: string;
  @text({ min: 1, max: 255 }) captainSub!: string;
  @date() at!: Date;
  @text({ min: 8, max: 64 }) tokenHash!: string;
}
