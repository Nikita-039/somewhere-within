'use client';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type * as Leaflet from 'leaflet';
import { toast } from '@/lib/data/store';

export type Pin = { id: string; lat: number; lng: number; label: string; colour?: string; n?: number | string; href?: string };
export function TravelMap({ pins, routes = [], onPick, height = 420, onOpen }: { pins: Pin[]; routes?: { colour: string; at: [number, number][] }[]; onPick?: (p: { lat: number; lng: number }) => void; height?: number; onOpen?: (p: Pin) => void }) {
  const box = useRef<HTMLDivElement>(null), L = useRef<typeof Leaflet | null>(null), map = useRef<Leaflet.Map | null>(null), layer = useRef<Leaflet.LayerGroup | null>(null), cb = useRef({ onPick, onOpen }), framed = useRef('');
  const [ready, setReady] = useState(false); cb.current = { onPick, onOpen };
  useEffect(() => {
    let dead = false;
    import('leaflet').then(mod => {
      if (dead || !box.current) return;
      const l = (L.current = (mod as any).default ?? mod) as typeof Leaflet, m = (map.current = l.map(box.current, { scrollWheelZoom: false, worldCopyJump: true }).setView([22.5, 79], 4));
      l.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(m);
      m.on('click', e => { const p = e.latlng.wrap(); cb.current.onPick?.({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) }); });
      layer.current = l.layerGroup().addTo(m); setReady(true);
    });
    return () => { dead = true; map.current?.remove(); map.current = null; };
  }, []);
  const key = JSON.stringify([pins, routes]);
  useEffect(() => {
    const l = L.current, m = map.current, g = layer.current; if (!ready || !l || !m || !g) return;
    g.clearLayers();
    for (const r of routes) if (r.at.length > 1) l.polyline(r.at, { color: r.colour, weight: 3, dashArray: '2 8', lineCap: 'round' }).addTo(g);
    for (const p of pins) {
      const el = document.createElement('span'); el.className = 'pin'; el.style.setProperty('--pin', p.colour ?? 'var(--deep)');
      const b = document.createElement('b'); b.textContent = String(p.n ?? ''); el.append(b);
      const tip = document.createElement('span'); tip.textContent = p.label;
      l.marker([p.lat, p.lng], { icon: l.divIcon({ html: el, className: '', iconSize: [30, 30], iconAnchor: [15, 34] }), title: p.label, alt: p.label }).bindTooltip(tip, { direction: 'top', offset: [0, -32] }).on('click', () => cb.current.onOpen?.(p)).addTo(g);
    }
    const where = pins.map(p => `${p.lat},${p.lng}`).join();
    if (pins.length && where !== framed.current) { framed.current = where; m.fitBounds(l.latLngBounds(pins.map(p => [p.lat, p.lng])), { padding: [46, 46], maxZoom: 13 }); }
  }, [key, ready]); // eslint-disable-line
  return <div ref={box} style={{ height }} className={`w-full ${onPick ? '[&.leaflet-container]:cursor-crosshair' : ''}`} role="application" aria-label="Map" />;
}
/** Looks a place up by name, only when asked to. */
export function FindPlace({ onFound, initial = '', button = 'Find on the map' }: { onFound: (p: { lat: number; lng: number; name: string }) => void; initial?: string; button?: string }) {
  const [q, setQ] = useState(initial), [list, setList] = useState<any[] | null>(null), [busy, setBusy] = useState(false);
  const go = async (e: FormEvent) => {
    e.preventDefault(); e.stopPropagation(); if (!q.trim()) return; setBusy(true);
    try { const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=en&q=${encodeURIComponent(q.trim())}`); if (!r.ok) throw 0; setList(await r.json()); }
    catch { toast('I couldn’t reach the map search. You can also click the map to place a pin.'); } finally { setBusy(false); }
  };
  return <div><form onSubmit={go} className="flex gap-2"><input className="field" aria-label="Search for a place" placeholder="Search for a place" value={q} onChange={e => setQ(e.target.value)} /><button className="btn ghost" disabled={busy}>{busy ? 'Looking…' : button}</button></form>
    {list && <ul className="mt-2">{list.map(p => <li key={p.place_id}><button type="button" className="w-full border-b border-line py-2.5 text-left hover:text-accent" onClick={() => { onFound({ lat: +Number(p.lat).toFixed(6), lng: +Number(p.lon).toFixed(6), name: p.name || p.display_name.split(',')[0] }); setList(null); }}>{p.display_name}</button></li>)}{!list.length && <li className="py-2 text-soft">I couldn’t find that. Try the nearest town.</li>}</ul>}</div>;
}
