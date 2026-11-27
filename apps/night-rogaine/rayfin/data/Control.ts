import { entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type ControlKind = 'standard' | 'bonus' | 'mandatory';

/** Orienteering checkpoint placed on the campus ground. */
@entity()
@role('authenticated', 'read')
@role('authenticated', ['create', 'update', 'delete'], {
  policy: (claims, item) => claims.sub.eq(item.organiserSub),
})
export class Control {
  @uuid() id!: string;
  @uuid() huntId!: string;
  @text({ min: 1, max: 255 }) organiserSub!: string;
  @text({ min: 1, max: 6 }) code!: string;
  @text({ min: 1, max: 60 }) label!: string;
  @int() xM!: number;
  @int() yM!: number;
  @int() points!: number;
  @set('standard', 'bonus', 'mandatory') kind!: ControlKind;
  @text({ min: 8, max: 64 }) tokenHash!: string;
}
