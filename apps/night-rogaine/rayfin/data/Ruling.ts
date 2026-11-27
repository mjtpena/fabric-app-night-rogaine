import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type RulingOutcome = 'accepted' | 'rejected';

/** Immutable organiser ruling on a held punch. */
@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.organiserSub),
})
export class Ruling {
  @uuid() id!: string;
  @uuid() punchId!: string;
  @uuid() huntId!: string;
  @text({ min: 1, max: 255 }) organiserSub!: string;
  @set('accepted', 'rejected') outcome!: RulingOutcome;
  @text({ max: 200, optional: true }) note?: string;
  @date() at!: Date;
}
