import { DateTime } from 'luxon';
import { z } from 'zod';

export const campaignInput = z.object({
  accountId: z.string().regex(/^[a-f0-9]{24}$/i),
  idempotencyKey: z.string().min(1).max(128),
  topic: z.string().max(800).default(''), niche: z.string().max(120).optional(),
  tone: z.string().max(80).default('Professional'),
  postsPerDay: z.number().int().min(1).max(24).default(2),
  startDate: z.iso.date().optional(), endDate: z.iso.date().optional(),
  startHour: z.number().int().min(0).max(23).default(0),
  endHour: z.number().int().min(1).max(24).default(24),
  interval: z.number().int().min(1).max(1440).default(15),
  exclude: z.array(z.number().int().min(1).max(7)).default([])
});
export function plan(input, zone, busy = [], now = Date.now(), preferred = []) {
  const local = DateTime.fromMillis(now, { zone });
  let day = input.startDate ? DateTime.fromISO(input.startDate, { zone }) : local.startOf('day');
  const end = input.endDate ? DateTime.fromISO(input.endDate, { zone }) : day;
  if (!day.isValid || !end.isValid || end < day || end.diff(day, 'days').days > 365 || day < local.startOf('day')) throw Error('Invalid dates or timezone');
  const slots = [];
  const gap = input.interval * 60000;
  for (; day <= end && slots.length < 28; day = day.plus({ days: 1 })) {
    if (input.exclude.includes(day.weekday)) continue;
    const start = Math.max(+day.set({ hour: input.startHour }), Math.ceil(now / 60000) * 60000 + 60000);
    const stop = input.endHour === 24 ? +day.plus({ days: 1 }) : +day.set({ hour: input.endHour });
    const count = Math.min(input.postsPerDay, 28 - slots.length);
    const choices = preferred.map(value => {
      const [hour, minute] = value.split(':').map(Number);
      const slot = day.set({ hour, minute });
      return slot.hour === hour ? +slot : NaN;
    }).filter(t => t >= start && t < stop).sort((a,b) => a - b);
    if (preferred.length && choices.length < count) throw Error('Not enough eligible preferred times');
    for (let i = 0; i < count; i++) {
      if (preferred.length) {
        const time = choices[i];
        if ([...busy, ...slots].some(t => Math.abs(+t - time) < gap)) throw Error('Preferred slot occupied');
        slots.push(time);
        continue;
      }
      let time = Math.max(start + Math.floor((stop - start) * i / count), (slots.at(-1) || 0) + gap);
      while (time < stop && busy.some(t => Math.abs(+t - time) < gap)) time += 60000;
      if (time >= stop) throw Error('Not enough time in publishing window');
      slots.push(time);
    }
  }
  if (!slots.length) throw Error('No eligible dates');
  return slots;
}
