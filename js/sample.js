/** Synthetic trip. No real person's data. */
export function sampleData() {
    const stops = [
        // name, lat, lng, month (0-11), day
        ['Lisbon', 38.7223, -9.1393, 0, 12], ['Sintra', 38.8029, -9.3817, 0, 14], ['Porto', 41.1579, -8.6291, 1, 3],
        ['Santiago', 42.8782, -8.5448, 1, 20], ['Bilbao', 43.263, -2.935, 2, 8], ['Bordeaux', 44.8378, -0.5792, 2, 27],
        ['Paris', 48.8566, 2.3522, 3, 10], ['Brussels', 50.8503, 4.3517, 3, 28], ['Amsterdam', 52.3676, 4.9041, 4, 9],
        ['Cologne', 50.9375, 6.9603, 4, 30], ['Basel', 47.5596, 7.5886, 5, 16], ['Interlaken', 46.6863, 7.8632, 5, 19],
        ['Milan', 45.4642, 9.19, 6, 6], ['Venice', 45.4408, 12.3155, 6, 24], ['Ljubljana', 46.0569, 14.5058, 7, 11],
        ['Vienna', 48.2082, 16.3738, 8, 2], ['Prague', 50.0755, 14.4378, 8, 25], ['Berlin', 52.52, 13.405, 9, 15],
        ['Copenhagen', 55.6761, 12.5683, 10, 7], ['Reykjavik', 64.1466, -21.9426, 11, 5, true],
    ];
    let seed = 42;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
    const points = [], visits = [];
    const year = 2026;
    stops.forEach(([name, lat, lng, m, day, fly], i) => {
        const arrive = Date.UTC(year, m, day, 12);
        const prev = stops[i - 1];
        if (prev) {
            const [, aLat, aLng] = prev;
            const n = 60;
            const bend = rnd() * 0.5;
            for (let k = 1; k < n; k++) {
                const u = k / n, w = Math.sin(u * Math.PI);
                points.push({
                    lat: aLat + (lat - aLat) * u + w * bend * (fly ? 6 : 0.9) + (fly ? 0 : rnd() * 0.04),
                    lng: aLng + (lng - aLng) * u - w * bend * 0.7 + (fly ? 0 : rnd() * 0.04),
                    t: arrive - 6 * 3.6e6 + u * 6 * 3.6e6, fly,
                });
            }
        }
        const end = arrive + 30 * 3.6e6;
        visits.push({ lat, lng, start: arrive, end, name });
        points.push({ lat, lng, t: arrive, fly });
        for (let k = 1; k < 8; k++)
            points.push({ lat: lat + rnd() * 0.035, lng: lng + rnd() * 0.05, t: arrive + k * 3.6e6 });
        points.push({ lat, lng, t: end });
    });
    return { points, visits, format: 'Sample trip' };
}
