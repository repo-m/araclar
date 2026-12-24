const test = require('node:test'), assert = require('node:assert');
const { netSalary, tarif } = require('../salary.js');
const { rentIncrease } = require('../rent.js');
test('tarif zones (EStG 2026)', () => {
  assert.equal(tarif(12348), 0);
  assert.equal(tarif(12349), 0);
  assert.equal(tarif(17799), 1034);
  assert.equal(tarif(17800), 1035);
  assert.equal(tarif(100000), Math.floor(0.42 * 100000 - 11135.63));
  assert.equal(tarif(300000), Math.floor(0.45 * 300000 - 19470.38));
});
test('tarif is monotonic', () => { let p = 0; for (let x = 0; x < 300000; x += 997) { const t = tarif(x); assert.ok(t >= p); p = t; } });
test('net salary sanity 3000 class I', () => {
  const r = netSalary({ grossMonthly: 3000, taxClass: 1, church: 0, children: 0, zusatz: 2.9 });
  assert.ok(r.net > 1950 && r.net < 2150, r.net);
  assert.equal(r.soli, 0);
  assert.equal(r.church, 0);
  assert.ok(Math.abs(r.rv - 279) < 0.01 && Math.abs(r.alv - 39) < 0.01);
});
test('components add up', () => {
  const r = netSalary({ grossMonthly: 5000, taxClass: 1, church: 0.09, children: 0 });
  assert.ok(Math.abs(r.gross - r.sv - r.tax - r.soli - r.church - r.net) < 0.05);
  assert.ok(r.church > 0);
});
test('BBG caps and class III < class I tax', () => {
  const hi = netSalary({ grossMonthly: 20000, taxClass: 1, children: 1 });
  assert.equal(hi.rv, 8450 * 0.093);
  assert.ok(Math.abs(hi.kv - 5812.5 * (0.073 + 0.029 / 2)) < 0.01);
  assert.ok(netSalary({ grossMonthly: 5000, taxClass: 3, children: 1 }).tax < netSalary({ grossMonthly: 5000, taxClass: 1, children: 1 }).tax);
});
test('PV rules', () => {
  const pv = (o) => netSalary({ grossMonthly: 4000, taxClass: 1, ...o }).pv;
  assert.ok(pv({ children: 0 }) > pv({ children: 1 }));
  assert.ok(pv({ children: 3 }) < pv({ children: 1 }));
  assert.ok(pv({ children: 1, saxony: true }) > pv({ children: 1 }));
  assert.equal(pv({ children: 1 }), 72); // 4000*1.8%
});
test('class VI higher tax than I', () => {
  assert.ok(netSalary({ grossMonthly: 3000, taxClass: 6 }).tax > netSalary({ grossMonthly: 3000, taxClass: 1 }).tax);
});
test('rent increase', () => {
  assert.deepEqual(rentIncrease(10000, 31.13), { appliedPct: 31.13, newRent: 13113, increase: 3113, capped: false });
  const c = rentIncrease(10000, 31.13, 50);
  assert.equal(c.appliedPct, 31.13); assert.equal(c.capped, true);
  assert.equal(rentIncrease(10000, 31.13, 20).newRent, 12000);
  assert.equal(rentIncrease(0, 30).newRent, 0);
});
// Reference values: BMF Lohnsteuerrechner external interface (bmf-steuerrechner.de, code LSt2026ext), checked 6 Dec 2026.
// Params: monthly, KRV=0, no church, no children, PVZ=1 (childless), age 30, Zusatzbeitrag as given. [gross, class, zusatz, Lohnsteuer, Soli]
test('Lohnsteuer + Soli match BMF PAP 2026', () => {
  const ref = [
    [3000, 1, 2.9, 293.08, 0], [5500, 1, 2.9, 921.25, 0], [3000, 3, 2.9, 35.33, 0], [5500, 3, 2.9, 506.83, 0],
    [9000, 1, 2.9, 2212.75, 61.51], [12000, 1, 2.9, 3472.75, 191], [12000, 3, 2.9, 2558.83, 0],
    [16000, 3, 2.9, 4224.66, 99.12], [9000, 1, 3.1, 2210.33, 61.22],
  ];
  for (const [g, k, z, lst, soli] of ref) {
    const r = netSalary({ grossMonthly: g, taxClass: k, church: 0, children: 0, zusatz: z });
    assert.ok(Math.abs(r.tax - lst) <= 0.02, `LSt ${g}/${k}: ${r.tax} vs ${lst}`);
    assert.ok(Math.abs(r.soli - soli) <= 0.02, `Soli ${g}/${k}: ${r.soli} vs ${soli}`);
  }
});
// Classes II/IV/V/VI and children (ZKF affects Soli + church tax; PVZ/PVA = care insurance surcharge/discounts). Same BMF interface, LZZ=2 (monthly), checked 6 Dec 2026.
// [gross, class, children, church rate, zusatz, Lohnsteuer, Soli, Kirchensteuer]; app children -> BMF ZKF: I 0.5/child, II 1, III 1, IV 1, V/VI 0; PVZ=1 only without children, PVA=min(children-1,4)
test('classes II/IV/V/VI + children match BMF PAP 2026 to the cent', () => {
  const ref = [
    [3000, 2, 1, 0, 2.9, 203.41, 0, 0], [9000, 2, 1, 0.09, 2.9, 2078.25, 4.87, 156.31], [14000, 2, 2, 0.09, 2.9, 4184.33, 192.57, 315.13],
    [5500, 4, 0, 0, 2.9, 921.25, 0, 0], [9000, 4, 2, 0.09, 2.9, 2233.5, 23.34, 170.28], [16000, 4, 3, 0.08, 2.9, 5179.58, 256.7, 373.39],
    [3000, 5, 0, 0, 2.9, 625.66, 0, 0], [1000, 5, 0, 0, 2.9, 95.16, 0, 0], [12000, 5, 2, 0.09, 3.1, 4066.83, 223.67, 366.01],
    [2000, 6, 0, 0, 2.9, 342.33, 0, 0], [8000, 6, 0, 0, 2.9, 2430.41, 87.41, 0], [25000, 6, 0, 0, 2.9, 9704.58, 533.75, 0],
    [12000, 6, 1, 0.09, 3.1, 4105, 225.77, 369.45],
    [5000, 1, 1, 0.09, 2.9, 792.58, 0, 59.17], [7500, 1, 2, 0.08, 2.9, 1640.58, 0, 104.38],
    [20000, 3, 3, 0.09, 2.9, 5931.5, 180.34, 441.64], [3000, 4, 5, 0.09, 2.9, 306.25, 0, 0],
  ];
  for (const [g, k, n, ch, z, lst, soli, kist] of ref) {
    const r = netSalary({ grossMonthly: g, taxClass: k, church: ch, children: n, zusatz: z });
    const id = `${g}/${k}/${n}kids`;
    assert.ok(Math.abs(r.tax - lst) < 0.005, `LSt ${id}: ${r.tax} vs ${lst}`);
    assert.ok(Math.abs(r.soli - soli) < 0.005, `Soli ${id}: ${r.soli} vs ${soli}`);
    assert.ok(Math.abs(r.church - kist) < 0.005, `KiSt ${id}: ${r.church} vs ${kist}`);
  }
});
test('care insurance: childless surcharge and child discounts', () => {
  const pv = (o) => netSalary({ grossMonthly: 4000, taxClass: 4, ...o }).pv;
  assert.equal(pv({ children: 0 }), 96);        // 1.8 + 0.6 %
  assert.equal(pv({ children: 0, age23plus: false }), 72);
  assert.equal(pv({ children: 1 }), 72);
  assert.equal(pv({ children: 3 }), 52);        // 1.8 - 2 x 0.25 %
  assert.equal(pv({ children: 6 }), 32);        // discount capped at 4 children
});
// Saxony (PVS=1), same BMF interface, monthly, Zusatzbeitrag 2.9, church 9 %, checked 7 Dec 2026. Church = 9 % of BMF "BK".
// [gross, class, children, Lohnsteuer, Soli, BK]
test('Saxony matches BMF PAP 2026', () => {
  const ref = [
    [3000, 1, 0, 289, 0, 289], [4500, 1, 1, 651.58, 0, 523.66], [5000, 4, 3, 792.58, 0, 407.91], [3500, 3, 0, 106.5, 0, 106.5],
    [2500, 5, 0, 460.41, 0, 460.41], [7000, 1, 0, 1418.33, 0, 1418.33], [2000, 6, 0, 338.08, 0, 338.08], [9000, 2, 2, 2072.16, 0, 1391.16],
  ];
  for (const [g, k, n, lst, soli, bk] of ref) {
    const r = netSalary({ grossMonthly: g, taxClass: k, children: n, church: 0.09, zusatz: 2.9, saxony: true });
    assert.ok(Math.abs(r.tax - lst) < 0.005, `LSt ${g}/${k}: ${r.tax} vs ${lst}`);
    assert.ok(Math.abs(r.soli - soli) < 0.005);
    assert.ok(Math.abs(r.church - bk * 0.09) < 0.01, `KiSt ${g}/${k}: ${r.church}`);
  }
});
