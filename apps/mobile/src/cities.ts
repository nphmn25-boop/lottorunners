import type { MapPoint } from "./data";

export type City = { name: string; point: MapPoint };

// Towns Lotto Runners serves, with the town-centre coordinates the map opens on.
export const CITIES: City[] = [
  { name: "Windhoek", point: { lat: -22.5609, lng: 17.0658 } },
  { name: "Rundu", point: { lat: -17.9333, lng: 19.7667 } },
  { name: "Oshakati", point: { lat: -17.7881, lng: 15.7044 } },
  { name: "Ondangwa", point: { lat: -17.9156, lng: 15.9703 } },
  { name: "Ongwediva", point: { lat: -17.7833, lng: 15.7667 } },
  { name: "Outapi", point: { lat: -17.5, lng: 14.9833 } },
  { name: "Eenhana", point: { lat: -17.4667, lng: 16.3333 } },
  { name: "Katima Mulilo", point: { lat: -17.5, lng: 24.2667 } },
  { name: "Nkurenkuru", point: { lat: -17.6333, lng: 18.6 } },
  { name: "Tsumeb", point: { lat: -19.2333, lng: 17.7167 } },
  { name: "Grootfontein", point: { lat: -19.5667, lng: 18.1167 } },
  { name: "Otjiwarongo", point: { lat: -20.4637, lng: 16.6477 } },
  { name: "Opuwo", point: { lat: -18.0611, lng: 13.8403 } },
  { name: "Swakopmund", point: { lat: -22.6784, lng: 14.5266 } },
  { name: "Walvis Bay", point: { lat: -22.9576, lng: 14.5053 } },
  { name: "Gobabis", point: { lat: -22.4503, lng: 18.9631 } },
  { name: "Mariental", point: { lat: -24.6333, lng: 17.9667 } },
  { name: "Keetmanshoop", point: { lat: -26.5833, lng: 18.1333 } },
  { name: "Lüderitz", point: { lat: -26.6481, lng: 15.1594 } },
];

function kilometres(a: MapPoint, b: MapPoint) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** The served town closest to a point, e.g. a phone's location fix. */
export function nearestCity(point: MapPoint): City {
  return CITIES.reduce((best, city) =>
    kilometres(city.point, point) < kilometres(best.point, point) ? city : best,
  );
}
