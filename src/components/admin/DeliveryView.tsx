'use client';

import { useState } from 'react';
import { Bike, Truck, Zap } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Zone } from '@/store/types';
import { nextDays, slotLabel, slotState } from '@/lib/delivery';
import { Badge, Segmented, Switch } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { Meter } from './charts';
import { Card, Guard, Initial, PageHead, Table, td, th, useCan } from './ui';
import { cn } from '@/lib/utils';

function NumCell({ value, onSave, disabled, suffix }: { value: number; onSave: (v: number) => void; disabled?: boolean; suffix?: string }) {
  const [v, setV] = useState(String(value));
  return (
    <span className="inline-flex items-center gap-1.5">
      <input
        type="number"
        min={0}
        value={v}
        disabled={disabled}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => +v !== value && onSave(Math.max(0, +v))}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        className="field num h-9 w-20 px-2.5 text-small"
      />
      {suffix && <span className="text-caption text-subtle">{suffix}</span>}
    </span>
  );
}

export default function DeliveryView() {
  const { tx, nm, lang, dayLabel } = useLang();
  const store = useStore();
  const toast = useToast();
  const { edit } = useCan('delivery');
  const days = nextDays(2, store.now);
  const [day, setDay] = useState(days[0]);
  const save = (z: Zone, patch: Partial<Zone>, msg: string) => {
    store.updateZone(z.id, patch);
    toast(msg, { sub: nm(z.name) });
  };
  const couriers = (store.s.staff ?? []).filter((x) => x.courier);
  const zoneOrders = (id: string) => (store.s.orders ?? []).filter((o) => o.address.zone === id && o.status !== 'cancelled' && o.status !== 'delivered').length;

  return (
    <Guard m="delivery">
      <PageHead title={tx('التوصيل', 'Delivery')} sub={tx('المناطق والمصاريف ومواعيد التوصيل. أي تعديل بيظهر في صفحة الدفع على طول.', 'Zones, fees and time slots. Changes show up at checkout right away.')} />

      <Card title={tx('مناطق التوصيل', 'Delivery zones')} body="p-0 sm:p-0">
        <Table
          className="mt-3"
          head={
            <>
              <th className={th}>{tx('المنطقة', 'Zone')}</th>
              <th className={th}>{tx('مصاريف التوصيل', 'Fee')}</th>
              <th className={th}>{tx('أقل طلب', 'Min order')}</th>
              <th className={th}>{tx('وقت السريع', 'Express time')}</th>
              <th className={th}>{tx('توصيل سريع', 'Express')}</th>
              <th className={th}>{tx('طلبات مفتوحة', 'Open orders')}</th>
              <th className={cn(th, 'text-end')}>{tx('شغّالة', 'Active')}</th>
            </>
          }
        >
          {(store.s.zones ?? []).map((z) => (
            <tr key={z.id} className={cn(!z.active && 'opacity-55')}>
              <td className={cn(td, 'font-semibold')}>{nm(z.name)}</td>
              <td className={td}><NumCell value={z.fee} disabled={!edit} suffix={tx('ج.م', 'EGP')} onSave={(v) => save(z, { fee: v }, tx(`مصاريف التوصيل بقت ${v} ج.م`, `Delivery fee is now EGP ${v}`))} /></td>
              <td className={td}><NumCell value={z.min} disabled={!edit} suffix={tx('ج.م', 'EGP')} onSave={(v) => save(z, { min: v }, tx(`أقل طلب بقى ${v} ج.م`, `Minimum order is now EGP ${v}`))} /></td>
              <td className={td}><NumCell value={z.eta} disabled={!edit} suffix={tx('دقيقة', 'min')} onSave={(v) => save(z, { eta: v }, tx(`وقت التوصيل السريع ${v} دقيقة`, `Express time ${v} min`))} /></td>
              <td className={td}><Switch on={z.express} disabled={!edit || !z.active} label={tx('توصيل سريع', 'Express')} onChange={(v) => save(z, { express: v }, v ? tx('التوصيل السريع اتفتح', 'Express on') : tx('التوصيل السريع اتقفل', 'Express off'))} /></td>
              <td className={cn(td, 'num')}>{zoneOrders(z.id) || <span className="text-subtle">—</span>}</td>
              <td className={cn(td, 'text-end')}><Switch on={z.active} disabled={!edit} label={tx('شغّالة', 'Active')} onChange={(v) => save(z, { active: v }, v ? tx('المنطقة اتفتحت', 'Zone opened') : tx('المنطقة اتقفلت', 'Zone closed'))} /></td>
            </tr>
          ))}
        </Table>
      </Card>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card
          title={tx('مواعيد التوصيل', 'Time slots')}
          sub={tx('الميعاد بيتقفل قبل بدايته بـ٤٥ دقيقة أو لما يكمل.', 'A slot closes 45 minutes before it starts, or when it’s full.')}
          action={<Segmented id="sday" size="sm" value={day} onChange={setDay} options={days.map((d) => ({ value: d, label: dayLabel(new Date(`${d}T12:00:00`).getTime()) }))} />}
        >
          <ul className="divide-y divide-line">
            {(store.s.slots ?? []).map((s) => {
              const used = store.s.slotLoad[`${day}|${s.id}`] ?? 0;
              const st = slotState(store.s, day, s, store.now);
              return (
                <li key={s.id} className={cn('grid items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[110px_minmax(0,1fr)_auto_auto]', !s.active && 'opacity-55')}>
                  <b className="num text-body font-semibold text-ink">{slotLabel(s, lang)}</b>
                  <div>
                    <Meter value={used} max={s.capacity} />
                    <span className="mt-1 block text-caption text-subtle">
                      <bdi className="num">{used}</bdi> / <bdi className="num">{s.capacity}</bdi> {tx('طلب', 'orders')} ·{' '}
                      {st.state === 'full' ? <span className="text-alert">{tx('كامل', 'Full')}</span> : st.state === 'passed' ? tx('اتقفل', 'Closed') : st.state === 'off' ? tx('متوقف', 'Off') : tx('مفتوح', 'Open')}
                    </span>
                  </div>
                  <span className="flex items-center gap-2 text-caption text-subtle">
                    {tx('السعة', 'Capacity')}
                    <NumCell value={s.capacity} disabled={!edit} onSave={(v) => { store.updateSlot(s.id, { capacity: v }); toast(tx('السعة اتحدّثت', 'Capacity updated')); }} />
                  </span>
                  <Switch on={s.active} disabled={!edit} label={tx('شغّال', 'Active')} onChange={(v) => { store.updateSlot(s.id, { active: v }); toast(v ? tx('الميعاد اتفتح', 'Slot on') : tx('الميعاد اتقفل', 'Slot off')); }} />
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title={tx('المناديب', 'Couriers')} sub={tx('مين معاه طلبات في الطريق دلوقتي', 'Who is on the road right now')}>
          <ul className="space-y-3">
            {couriers.map((c) => {
              const route = (store.s.orders ?? []).filter((o) => o.status === 'out' && o.courier === c.id);
              return (
                <li key={c.id} className={cn('flex items-center gap-3', !c.active && 'opacity-50')}>
                  <Initial name={nm(c.name)} />
                  <span className="min-w-0 flex-1">
                    <b className="block text-small font-semibold text-ink">{nm(c.name)}</b>
                    <span className="flex items-center gap-1.5 text-caption text-subtle">
                      {c.courier?.vehicle.en === 'Van' ? <Truck size={12} /> : <Bike size={12} />} {c.courier ? nm(c.courier.vehicle) : ''} · <bdi className="num">{c.courier?.plate}</bdi>
                    </span>
                  </span>
                  {!c.active ? (
                    <Badge tone="neutral">{tx('إجازة', 'Off today')}</Badge>
                  ) : route.length ? (
                    <Badge tone="info" dot>{tx(`${route.length} في الطريق`, `${route.length} on route`)}</Badge>
                  ) : (
                    <Badge tone="ok" dot>{tx('متاح', 'Available')}</Badge>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-raised p-3 text-caption text-muted">
            <Zap size={14} className="mt-0.5 shrink-0" />
            {tx('الطلب بيتوزع أوتوماتيك على المندوب الأقل طلبات لما تدوس "سلّم للمندوب".', 'Orders go to the least busy courier when you press “Hand to courier”.')}
          </div>
        </Card>
      </div>
    </Guard>
  );
}
