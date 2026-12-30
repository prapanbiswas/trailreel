import assert from "node:assert/strict";
import { parseTimeline, parseLatLng } from "../js/parse.js";
import { buildTrack, rejectSpikes } from "../js/processing.js";
import { distKm, segmentDistKm } from "../js/geo.js";
import { parseGpx } from "../js/gpx.js";
import { sampleData } from "../js/sample.js";
const t = "2026-01-01T00:00:00Z", t2 = "2026-01-01T01:00:00Z";
assert.deepEqual(parseLatLng("23.5\xB0, 89.5\xB0"), [23.5, 89.5]);
assert.deepEqual(parseLatLng("geo:-33.9,151.2"), [-33.9, 151.2]);
assert.equal(parseLatLng("nonsense"), null);
const ios = parseTimeline([
  { startTime: t, endTime: t2, visit: { topCandidate: { placeLocation: "geo:23.8,90.4" } } },
  { startTime: t2, endTime: t2, timelinePath: [{ point: "geo:23.7,90.3", durationMinutesOffsetFromStartTime: "30" }] }
]);
assert.equal(ios.format, "iOS location-history");
assert.equal(ios.points.length, 3);
assert.equal(ios.points[2].t, Date.parse(t2) + 18e5);
assert.equal(parseTimeline({ locations: [{ latitudeE7: 238e6, longitudeE7: 904e6, timestampMs: "1767225600000" }, { latitudeE7: 1, longitudeE7: 1, accuracy: 5e3, timestamp: t }] }).points.length, 1);
const monthly = parseTimeline({ timelineObjects: [{ placeVisit: { location: { latitudeE7: 238e6, longitudeE7: 904e6, name: "Cafe" }, duration: { startTimestamp: t, endTimestamp: t2 } } }] });
assert.equal(monthly.visits[0].name, "Cafe");
assert.throws(() => parseTimeline({ hello: 1 }), /Unrecognised/);
const spiky = [{ lat: 23, lng: 90, t: 0 }, { lat: 28, lng: 95, t: 6e4 }, { lat: 23.001, lng: 90.001, t: 12e4 }];
assert.equal(rejectSpikes(spiky).length, 2);
const gpx = parseGpx(`<gpx><wpt lat="23.8" lon="90.4"><name>Tea &amp; snacks</name><time>${t}</time></wpt><trk><trkseg><trkpt lon="90.3" lat="23.7"><time>${t2}</time></trkpt><trkpt lat="23.6" lon="90.2"/></trkseg></trk></gpx>`);
assert.equal(gpx.points.length, 2);
assert.equal(gpx.visits[0].name, "Tea & snacks");
assert.throws(() => parseGpx("<gpx></gpx>"), /No GPX points/);
const raw = sampleData();
let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let n = 0; n < 200; n++) {
  const c = raw.points[Math.floor(rnd() * raw.points.length)];
  const zone = { lat: c.lat + (rnd() - 0.5) * 0.02, lng: c.lng + (rnd() - 0.5) * 0.02, km: 0.2 + rnd() * 4.8 };
  const track = buildTrack(raw, { from: 0, to: Infinity, zones: [zone], hideFlights: false });
  track.pts.forEach((p, i) => {
    assert.ok(distKm(p.lat, p.lng, zone.lat, zone.lng) > zone.km, "point inside zone");
    const a = track.pts[i - 1];
    if (a && !p.brk) assert.ok(segmentDistKm(zone.lat, zone.lng, a.lat, a.lng, p.lat, p.lng) > zone.km * 0.999, `line crosses zone ${n}`);
  });
  for (const v of track.visits) assert.ok(distKm(v.lat, v.lng, zone.lat, zone.lng) > zone.km);
  for (const v of track.stats.top) assert.ok(distKm(v.lat, v.lng, zone.lat, zone.lng) > zone.km);
}
const big = { locations: Array.from({ length: 2e5 }, (_, i) => ({ latitudeE7: 238e6 + Math.sin(i / 500) * 2e6 + i * 20, longitudeE7: 904e6 + i * 25, timestampMs: String(17672256e5 + i * 6e4) })) };
const began = Date.now();
const bigTrack = buildTrack(parseTimeline(big), { from: 0, to: Infinity, zones: [], hideFlights: false });
console.log(`unit tests passed; 200k points processed in ${Date.now() - began} ms, ${bigTrack.pts.length} drawn`);
