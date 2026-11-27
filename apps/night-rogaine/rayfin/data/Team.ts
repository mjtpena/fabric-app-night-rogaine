import { decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

/** Competing team led by a captain. */
@entity()
@role('authenticated', 'read')
@role('authenticated', ['create', 'update', 'delete'], {
  policy: (claims, item) => claims.sub.eq(item.captainSub),
})
export class Team {
  @uuid() id!: string;
  @uuid() huntId!: string;
  @text({ min: 3, max: 40 }) name!: string;
  @text({ min: 1, max: 255 }) captainSub!: string;
  @text({ min: 1, max: 100 }) captainName!: string;
  @decimal() speedMs!: number;
}
