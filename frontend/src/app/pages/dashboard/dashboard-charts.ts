import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { DashboardCharts } from '../../models/library.models';

// Line chart margins in px. The width follows the card, so text stays at its real size on any screen.
const H = 220, L = 30, R = 78, T = 12, B = 26, PH = H - T - B;

// Colours checked with a colour-blindness validator. On loan is blue in every chart.
const SERIES = [
  { key: 'onLoan', name: 'On loan', color: '#257de0' },
  { key: 'overdue', name: 'Overdue', color: '#dc3c3d' }
] as const;
const COPY_STATUS = [
  { key: 'ISSUED', name: 'On loan', color: '#257de0', ink: '#fff' },
  { key: 'AVAILABLE', name: 'Available', color: '#f47230', ink: '#fff' },
  { key: 'MAINTENANCE', name: 'In maintenance', color: '#00b894', ink: '#fff' },
  { key: 'LOST', name: 'Lost', color: '#f2a600', ink: '#0b0b0b' }
];
// Same validated categorical order as the copy-status bar.
const MEMBER_STATUS = [
  { key: 'ACTIVE', name: 'Active', color: '#257de0', ink: '#fff' },
  { key: 'SUSPENDED', name: 'Suspended', color: '#f47230', ink: '#fff' },
  { key: 'INACTIVE', name: 'Inactive', color: '#00b894', ink: '#fff' }
];
const MAX_CATEGORIES = 6;
// Pie geometry in SVG units: centre and radius.
const C = 70, RAD = 66;
const onPie = (turn: number, r = RAD) => {
  const a = turn * 2 * Math.PI - Math.PI / 2;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
};

const shortDate = (iso: string) => new Date(iso + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const pct = (share: number) => Math.round(share * 100) + '%';

interface Tip { chart: 'copies' | 'categories' | 'members'; left: string; top: string; title: string; value: string; note: string; color: string; }

@Component({
  selector: 'app-dashboard-charts',
  template: `
    <div class="row g-3 mb-4">
      <div class="col-lg-7">
        <section class="card card-soft h-100"><div class="card-body">
          <h3 class="h6 mb-0">Loans over the last 30 days</h3>
          <p class="small text-secondary mb-2">Copies out at the end of each day, and how many of them were past their due date</p>
          <div class="legend mb-1">
            @for (s of series; track s.key) {
              <span><i class="line-key" [style.background]="s.color"></i>@if (s.key === 'overdue') { <span class="me-1" aria-hidden="true">⚠</span> }{{ s.name }}</span>
            }
          </div>
          @if (trend(); as t) {
            <div class="plot" #plot>
              <svg [attr.viewBox]="'0 0 ' + t.W + ' ' + H" role="img" tabindex="0" [attr.aria-label]="trendLabel()"
                   (pointermove)="pointAt($event)" (pointerleave)="day.set(null)" (focus)="day.set(t.n - 1)" (blur)="day.set(null)" (keydown)="step($event)">
                @for (tick of t.ticks; track tick.v) {
                  <line [attr.x1]="L" [attr.x2]="L + t.PW" [attr.y1]="tick.y" [attr.y2]="tick.y" [attr.stroke]="tick.v ? '#e7e7e7' : '#c2c2c2'" stroke-width="1" />
                  <text [attr.x]="L - 8" [attr.y]="tick.y + 4" text-anchor="end" class="axis">{{ tick.v }}</text>
                }
                @for (label of t.dates; track label.x) {
                  <text [attr.x]="label.x" [attr.y]="H - 6" [attr.text-anchor]="label.anchor" class="axis">{{ label.text }}</text>
                }
                @if (day() !== null) { <line [attr.x1]="t.x(day()!)" [attr.x2]="t.x(day()!)" [attr.y1]="T" [attr.y2]="T + PH" stroke="#c2c2c2" stroke-width="1" /> }
                @for (line of t.lines; track line.key) {
                  <path [attr.d]="line.path" fill="none" [attr.stroke]="line.color" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
                }
                @for (line of t.lines; track line.key) {
                  <circle [attr.cx]="day() !== null ? t.x(day()!) : line.end.x" [attr.cy]="day() !== null ? t.y(t.days[day()!][line.key]) : line.end.y" r="4" [attr.fill]="line.color" stroke="#fff" stroke-width="2" />
                  @if (!t.endsClash) { <text [attr.x]="L + t.PW + 10" [attr.y]="line.end.y + 4" class="end-label">{{ line.end.v }} {{ line.name.toLowerCase() }}</text> }
                }
              </svg>
              @if (lineTip(); as tip) {
                <div class="tip" aria-live="polite" [class.flip]="tip.flip" [style.left.%]="tip.left" [style.top.%]="tip.top">
                  <div class="tip-title">{{ tip.date }}</div>
                  @for (row of tip.rows; track row.key) { <div><i class="line-key" [style.background]="row.color"></i><strong>{{ row.value }}</strong> {{ row.name.toLowerCase() }}</div> }
                </div>
              }
            </div>
            <details class="mt-2"><summary class="small text-secondary">Show data table</summary>
              <table class="table table-sm small mt-2"><thead><tr><th>Date</th><th class="text-end">On loan</th><th class="text-end">Overdue</th></tr></thead>
                <tbody>@for (d of t.days; track d.date) { <tr><td>{{ d.date }}</td><td class="text-end">{{ d.onLoan }}</td><td class="text-end">{{ d.overdue }}</td></tr> }</tbody></table>
            </details>
          }
        </div></section>
      </div>

      <div class="col-lg-5">
        <section class="card card-soft h-100"><div class="card-body d-flex flex-column">
          <h3 class="h6 mb-0">Members by status</h3>
          <p class="small text-secondary mb-3">Share of all {{ members().total }} registered members in each membership status</p>
          @if (members().total) {
            <div class="pie-layout">
              <div class="pie-wrap">
                <svg viewBox="0 0 140 140" role="group" [attr.aria-label]="membersLabel()">
                  @for (s of members().slices; track s.key) {
                    @if (s.count) {
                      <path class="slice" tabindex="0" [attr.d]="s.path" [attr.fill]="s.color" stroke="#fff" stroke-width="2" stroke-linejoin="round"
                            [attr.aria-label]="s.name + ': ' + s.count + ' members, ' + pct(s.share)"
                            (pointerenter)="showMember(s)" (focus)="showMember(s)" (pointerleave)="tip.set(null)" (blur)="tip.set(null)" />
                    }
                  }
                  @for (s of members().slices; track s.key) {
                    <!-- Share printed only on slices big enough to hold it; the legend lists every share. -->
                    @if (s.share >= 0.1) { <text class="slice-label" [attr.x]="s.label.x" [attr.y]="s.label.y" [attr.fill]="s.ink">{{ pct(s.share) }}</text> }
                  }
                </svg>
                @if (tip()?.chart === 'members') { <ng-container [ngTemplateOutlet]="tipBox" /> }
              </div>
              <ul class="pie-legend">
                @for (s of members().slices; track s.key) {
                  <li><i class="swatch" [style.background]="s.color"></i>@if (s.key === 'SUSPENDED') { <span class="me-1" aria-hidden="true">⚠</span> }{{ s.name }}
                    <span class="ms-auto num">{{ s.count }}</span><span class="num pct text-secondary">{{ pct(s.share) }}</span></li>
                }
              </ul>
            </div>
          } @else { <div class="text-secondary small">No members registered yet.</div> }
        </div></section>
      </div>

      <div class="col-lg-7">
        <section class="card card-soft h-100"><div class="card-body">
          <h3 class="h6 mb-0">Copy status</h3>
          <p class="small text-secondary mb-3">Where all {{ copies().total }} copies are right now</p>
          @if (copies().total) {
            <div class="segments" role="img" [attr.aria-label]="copiesLabel()">
              @for (p of copies().parts; track p.key) {
                @if (p.count) {
                  <div class="segment" tabindex="0" [style.flex-grow]="p.count" [style.background]="p.color" [style.color]="p.ink"
                       [attr.aria-label]="p.name + ': ' + p.count + ' copies, ' + pct(p.share)"
                       (pointerenter)="showCopy(p)" (focus)="showCopy(p)" (pointerleave)="tip.set(null)" (blur)="tip.set(null)">
                    <!-- Share printed only where it fits: 12% of the narrowest card still leaves room for "100%". -->
                    @if (p.share >= 0.12) { {{ pct(p.share) }} }
                  </div>
                }
              }
              @if (tip()?.chart === 'copies') { <ng-container [ngTemplateOutlet]="tipBox" /> }
            </div>
            <div class="legend mt-2">
              @for (p of copies().parts; track p.key) { <span><i class="swatch" [style.background]="p.color"></i>{{ p.name }}<span class="text-secondary ms-1">{{ p.count }}</span></span> }
            </div>
          } @else { <div class="text-secondary small">No copies registered yet.</div> }
        </div></section>
      </div>

      <div class="col-lg-5">
        <section class="card card-soft h-100"><div class="card-body">
          <h3 class="h6 mb-0">Loans by category</h3>
          <p class="small text-secondary mb-3">All loans ever issued, most borrowed category first</p>
          <div class="ranked">
            @for (c of categories().rows; track c.label; let i = $index) {
              <div class="rank-row" tabindex="0" [attr.aria-label]="c.label + ': ' + c.count + ' loans'"
                   (pointerenter)="showCategory(c, $event)" (focus)="showCategory(c, $event)" (pointerleave)="tip.set(null)" (blur)="tip.set(null)">
                <span class="rank-name" [title]="c.label">{{ c.label }}</span>
                <span class="rank-track"><span class="bar" [style.width]="'calc((100% - 2.5rem) * ' + c.width + ')'"></span><span class="rank-value">{{ c.count }}</span></span>
              </div>
            } @empty { <div class="text-secondary small">No books in the catalogue yet.</div> }
            @if (tip()?.chart === 'categories') { <ng-container [ngTemplateOutlet]="tipBox" /> }
          </div>
        </div></section>
      </div>
    </div>

    <ng-template #tipBox>
      @if (tip(); as tip) {
        <div class="tip above" [style.left]="tip.left" [style.top]="tip.top">
          <div class="tip-title">{{ tip.title }}</div>
          <div><i class="line-key" [style.background]="tip.color"></i><strong>{{ tip.value }}</strong><span class="text-secondary ms-1">{{ tip.note }}</span></div>
        </div>
      }
    </ng-template>
  `,
  imports: [NgTemplateOutlet],
  styles: [`
    .legend { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 12px; color: #666; }
    .legend > span { display: inline-flex; align-items: center; }
    .line-key { display: inline-block; width: 14px; height: 2px; border-radius: 1px; margin-right: 6px; vertical-align: middle; }
    .swatch { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 6px; }
    .plot { position: relative; }
    .plot svg { display: block; width: 100%; height: auto; overflow: visible; outline-offset: 4px; }
    .axis { font-size: 11px; fill: #666; font-variant-numeric: tabular-nums; }
    .end-label { font-size: 12px; fill: #191919; }
    .tip { position: absolute; z-index: 5; pointer-events: none; white-space: nowrap; background: #fff; border: 1px solid rgba(11,11,11,.1);
           border-radius: 8px; box-shadow: 0 4px 14px rgba(0,0,0,.08); padding: 6px 10px; font-size: 12px; color: #191919; transform: translate(12px, -50%); }
    .tip.flip { transform: translate(calc(-100% - 12px), -50%); }
    .tip.above { transform: translate(-50%, calc(-100% - 8px)); }
    .tip-title { color: #666; margin-bottom: 2px; }
    .segments { position: relative; display: flex; gap: 2px; height: 28px; }
    .segment { flex-basis: 0; min-width: 0; border-radius: 4px; display: flex; align-items: center; padding-left: 8px; font-size: 12px; font-weight: 600; cursor: default; }
    .segment:hover, .segment:focus-visible, .rank-row:hover .bar, .rank-row:focus-visible .bar { filter: brightness(1.12); }
    .ranked { position: relative; }
    .rank-row { display: grid; grid-template-columns: minmax(90px, 38%) 1fr; align-items: center; height: 30px; font-size: 13px; cursor: default; }
    .rank-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px; }
    .rank-track { display: flex; align-items: center; height: 100%; border-left: 1px solid #c2c2c2; }
    .bar { height: 16px; background: #257de0; border-radius: 0 4px 4px 0; }
    .rank-value { margin-left: 6px; font-variant-numeric: tabular-nums; }
    .pie-layout { flex: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 16px 28px; }
    .pie-wrap { position: relative; width: 150px; flex: none; }
    .pie-wrap svg { display: block; width: 100%; height: auto; overflow: visible; }
    .slice { cursor: default; }
    .slice:hover, .slice:focus-visible { filter: brightness(1.12); }
    .slice-label { font-size: 11px; font-weight: 600; text-anchor: middle; dominant-baseline: central; pointer-events: none; }
    .pie-legend { list-style: none; margin: 0; padding: 0; flex: 1 1 200px; font-size: 13px; }
    .pie-legend li { display: flex; align-items: center; height: 30px; border-bottom: 1px solid #f0f0f0; }
    .num { font-variant-numeric: tabular-nums; }
    .pct { width: 3.25rem; text-align: right; }
  `]
})
export class DashboardChartsComponent {
  data = input.required<DashboardCharts>();
  readonly H = H; readonly L = L; readonly T = T; readonly PH = PH;
  private plot = viewChild<ElementRef<HTMLElement>>('plot');
  /** Rendered width of the line chart in px. */
  width = signal(640);
  readonly series = SERIES;
  readonly pct = pct;
  /** Day under the pointer or keyboard focus, or null. */
  day = signal<number | null>(null);
  tip = signal<Tip | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.plot()?.nativeElement;
      if (!el) return;
      const observer = new ResizeObserver(([entry]) => this.width.set(Math.max(280, Math.round(entry.contentRect.width))));
      observer.observe(el);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  trend = computed(() => {
    const days = this.data().loanTrend, n = days.length;
    if (!n) return null;
    const W = this.width(), PW = W - L - R;
    const top = Math.max(4, ...days.map(d => d.onLoan));
    const stepBy = Math.ceil(top / 4), yMax = stepBy * Math.ceil(top / stepBy);
    const x = (i: number) => L + (n > 1 ? i * PW / (n - 1) : PW / 2);
    const y = (v: number) => T + PH - v / yMax * PH;
    const lines = SERIES.map(s => ({
      ...s,
      path: days.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[s.key]).toFixed(1)}`).join(''),
      end: { x: x(n - 1), y: y(days[n - 1][s.key]), v: days[n - 1][s.key] }
    }));
    const ticks = Array.from({ length: yMax / stepBy + 1 }, (_, k) => ({ v: k * stepBy, y: y(k * stepBy) }));
    const dates = [0, Math.floor((n - 1) / 2), n - 1].map(i => ({
      x: x(i), text: i === n - 1 ? 'Today' : shortDate(days[i].date), anchor: i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'
    }));
    // End labels that would overlap are dropped; the legend, tooltip and table still carry the values.
    return { W, PW, days, n, x, y, lines, ticks, dates, endsClash: Math.abs(lines[0].end.y - lines[1].end.y) < 14 };
  });

  lineTip = computed(() => {
    const i = this.day(), t = this.trend();
    if (i === null || !t) return null;
    const d = t.days[i];
    return {
      left: t.x(i) / t.W * 100, top: t.y(d.onLoan) / H * 100, flip: i > t.n * 0.6,
      date: i === t.n - 1 ? 'Today' : shortDate(d.date),
      rows: SERIES.map(s => ({ ...s, value: d[s.key] }))
    };
  });

  trendLabel = computed(() => {
    const t = this.trend();
    if (!t) return '';
    const today = t.days[t.n - 1];
    return `Line chart of loans over the last ${t.n} days. Today ${today.onLoan} on loan, ${today.overdue} overdue. Use the arrow keys to read each day.`;
  });

  copies = computed(() => {
    const rows = this.data().copyStatus;
    const total = rows.reduce((sum, r) => sum + r.count, 0);
    let start = 0;
    const parts = COPY_STATUS.map(c => {
      const count = rows.find(r => r.label === c.key)?.count ?? 0;
      const part = { ...c, count, share: total ? count / total : 0, start };
      start += part.share;
      return part;
    });
    return { total, parts };
  });

  copiesLabel = computed(() => 'Copy status: ' + this.copies().parts.map(p => `${p.name} ${p.count}`).join(', '));

  categories = computed(() => {
    const all = this.data().loansByCategory;
    const rest = all.slice(MAX_CATEGORIES - 1);
    const shown = all.length > MAX_CATEGORIES
      ? [...all.slice(0, MAX_CATEGORIES - 1), { label: `Other (${rest.length})`, count: rest.reduce((sum, r) => sum + r.count, 0) }]
      : all;
    const max = Math.max(1, ...shown.map(r => r.count));
    const total = all.reduce((sum, r) => sum + r.count, 0);
    return { total, rows: shown.map(r => ({ ...r, width: r.count / max })) };
  });

  members = computed(() => {
    const rows = this.data().memberStatus;
    const total = rows.reduce((sum, r) => sum + r.count, 0);
    let start = 0;
    const slices = MEMBER_STATUS.map(m => {
      const count = rows.find(r => r.label === m.key)?.count ?? 0, share = total ? count / total : 0;
      const a = onPie(start), b = onPie(start + share);
      // A whole circle can't be drawn as one arc, so a 100% slice is two half arcs.
      const path = share >= 1
        ? `M${C},${C - RAD}A${RAD},${RAD} 0 1 1 ${C},${C + RAD}A${RAD},${RAD} 0 1 1 ${C},${C - RAD}Z`
        : `M${C},${C}L${a.x.toFixed(2)},${a.y.toFixed(2)}A${RAD},${RAD} 0 ${share > 0.5 ? 1 : 0} 1 ${b.x.toFixed(2)},${b.y.toFixed(2)}Z`;
      const slice = { ...m, count, share, path, label: share >= 1 ? { x: C, y: C } : onPie(start + share / 2, RAD * 0.62) };
      start += share;
      return slice;
    });
    return { total, slices };
  });

  membersLabel = computed(() =>
    'Pie chart of members by status: ' + this.members().slices.map(s => `${s.name} ${s.count} (${pct(s.share)})`).join(', '));

  pointAt(event: PointerEvent) {
    const t = this.trend();
    if (!t || t.n < 2) return;
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const vx = (event.clientX - box.left) * t.W / box.width;
    this.day.set(Math.min(t.n - 1, Math.max(0, Math.round((vx - L) / (t.PW / (t.n - 1))))));
  }

  step(event: KeyboardEvent) {
    const t = this.trend();
    if (!t) return;
    const d = this.day() ?? t.n - 1;
    if (event.key === 'ArrowLeft') this.day.set(Math.max(0, d - 1));
    else if (event.key === 'ArrowRight') this.day.set(Math.min(t.n - 1, d + 1));
    else return;
    event.preventDefault();
  }

  showCopy(p: { name: string; count: number; share: number; start: number; color: string }) {
    this.tip.set({
      chart: 'copies', left: (p.start + p.share / 2) * 100 + '%', top: '0px', title: p.name,
      value: `${p.count} ${p.count === 1 ? 'copy' : 'copies'}`, note: `${pct(p.share)} of ${this.copies().total}`, color: p.color
    });
  }

  showMember(s: { name: string; count: number; share: number; label: { x: number; y: number }; color: string }) {
    this.tip.set({
      chart: 'members', left: s.label.x / 140 * 100 + '%', top: s.label.y / 140 * 100 + '%', title: s.name,
      value: `${s.count} ${s.count === 1 ? 'member' : 'members'}`, note: `${pct(s.share)} of ${this.members().total}`, color: s.color
    });
  }

  showCategory(c: { label: string; count: number }, event: Event) {
    const row = event.currentTarget as HTMLElement, total = this.categories().total;
    this.tip.set({
      chart: 'categories', left: '50%', top: row.offsetTop + 'px', title: c.label,
      value: `${c.count} ${c.count === 1 ? 'loan' : 'loans'}`, note: total ? `${pct(c.count / total)} of all loans` : '', color: '#257de0'
    });
  }
}
