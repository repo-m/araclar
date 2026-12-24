/* Brutto-Netto 2026 (Turkce arayuz icin hesap cekirdegi). Bilgi amacli, resmi Programmablaufplan DEGILDIR.
 * Degerler (2026), kaynaklar:
 *  - Sozlesme/BBG: DRV Rechengroessen 2026: RV/ALV BBG 8.450 EUR/ay (101.400/yil); KV/PV BBG 5.812,50 EUR/ay (69.750/yil)
 *    https://www.deutsche-rentenversicherung.de/DRV/DE/Ueber-uns-und-Presse/Presse/Meldungen/2025/250910-sv-rechengroessen-vo-2026.html
 *  - RV 18,6 % (isci 9,3), ALV 2,6 % (isci 1,3), KV 14,6 % (isci 7,3) + ortalama Zusatzbeitrag 2,9 % (isci yarisi; kasaya gore degisir, kullanici girer)
 *  - PV 3,6 % (isci 1,8; Sachsen 2,3 cunku isveren 1,3), cocuksuz (23+ yas) +0,6; 2.-5. cocuk icin cocuk basina -0,25 (cocuk<25)
 *    https://www.aok.de/fk/plus/sozialversicherung/pflegeversicherung/beitrag-zur-pflegeversicherung/
 *  - Gelir vergisi tarifesi 2026: § 32a EStG https://www.gesetze-im-internet.de/estg/__32a.html (Grundfreibetrag 12.348)
 *  - Soli: Freigrenze 20.350 EUR vergi (III: 40.700), %5,5, Milderungszone %11,9 (SolzG § 4)
 *  - Kilise vergisi %8 (BW, BY) veya %9 (diger eyaletler)
 * Basitlestirmeler: Vorsorgepauschale = RV + PV + KV (%7,0 + yarim Zusatzbeitrag), ALV nur bis Hoechstbetrag; Klassen I-VI und Kinderfreibetrag (Soli/KiSt) gegen BMF-Schnittstelle LSt2026ext auf den Cent geprueft (tests/calc.test.js),
 * ek ucret/13. maas yok, ozel sigorta yok, tek ay x12. */
(function (root) {
  const C = {
    bbgRV: 101400, bbgKV: 69750, rv: 0.093, alv: 0.013, kv: 0.073,
    pvBase: 0.018, pvSaxony: 0.023, pvChildless: 0.006, pvPerChild: 0.0025,
    pausch: 1230, sonder: 36, entlastungII: 4260, soliFree: 20350, soliFreeIII: 40700,
    w1: 14071, w2: 34939, w3: 222260, kfb: 9756,
  };
  const fl = Math.floor;
  const r2 = (x) => Math.round(x * 100) / 100;
  function tarif(zve) { // § 32a EStG 2026, tam Euro asagi yuvarlama
    const x = fl(Math.max(zve, 0));
    if (x <= 12348) return 0;
    if (x <= 17799) { const y = (x - 12348) / 10000; return fl((914.51 * y + 1400) * y); }
    if (x <= 69878) { const z = (x - 17799) / 10000; return fl((173.1 * z + 2397) * z + 1034.87); }
    if (x <= 277825) return fl(0.42 * x - 11135.63);
    return fl(0.45 * x - 19470.38);
  }
  // Steuerklasse V/VI: PAP MST5_6 / UP5_6 (Grenzen W1-W3 aus dem PAP 2026)
  function up56(zx) {
    const d = (tarif(zx * 1.25) - tarif(zx * 0.75)) * 2;
    return Math.max(fl(zx * 0.14), d);
  }
  function tarif56(zx) {
    zx = fl(zx);
    if (zx > C.w2) {
      let st = up56(C.w2);
      if (zx > C.w3) st += fl((C.w3 - C.w2) * 0.42) + fl((zx - C.w3) * 0.45); else st += fl((zx - C.w2) * 0.42);
      return fl(st);
    }
    let st = up56(zx);
    if (zx > C.w1) { const hoch = up56(C.w1) + (zx - C.w1) * 0.42; if (hoch < st) st = hoch; }
    return fl(st);
  }
  // o: {grossMonthly, taxClass 1-6, church 0|0.08|0.09, children 0-5, age23plus, saxony, zusatz (% e.g. 2.9)}
  function netSalary(o) {
    const g = Math.max(+o.grossMonthly || 0, 0), yr = g * 12, cls = +o.taxClass || 1;
    const children = Math.max(0, Math.min(+o.children || 0, 10));
    const zus = (o.zusatz == null ? 2.9 : +o.zusatz) / 100;
    const rv = Math.min(yr, C.bbgRV) * C.rv, alv = Math.min(yr, C.bbgRV) * C.alv;
    const kv = Math.min(yr, C.bbgKV) * (C.kv + zus / 2);
    let pv = o.saxony ? C.pvSaxony : C.pvBase;
    if (children === 0 && o.age23plus !== false) pv += C.pvChildless;
    if (children >= 2) pv -= Math.min(children - 1, 4) * C.pvPerChild;
    pv = Math.min(yr, C.bbgKV) * pv;
    const sv = rv + alv + kv + pv;
    const kvDed = Math.min(yr, C.bbgKV) * (0.07 + zus / 2); // Vorsorgepauschale: KV ohne Krankengeld-Anteil (7,0 % + halber Zusatzbeitrag), ALV nicht abziehbar (verifiziert gegen BMF-Schnittstelle 2026)
    const kvpvDed = kvDed + pv;
    // PAP 2026: ALV wird nur bis zum Hoechstbetrag (1.900 EUR, Klasse III: 3.000) mit KV/PV zusammen beruecksichtigt; Klasse VI nicht (gegen BMF geprueft)
    const kvpvAlv = cls === 6 ? kvpvDed : Math.max(kvpvDed, Math.min(kvpvDed + alv, cls === 3 ? 3000 : 1900));
    const vorsorge = rv + kvpvAlv; // vergi indirimi
    let base = yr - vorsorge;
    if (cls !== 6) base -= C.pausch;
    if (cls <= 5) base -= C.sonder;
    if (cls === 2) base -= C.entlastungII;
    base = Math.max(base, 0);
    let tax;
    if (cls === 3) tax = 2 * tarif(base / 2);
    else if (cls === 5 || cls === 6) tax = tarif56(base);
    else tax = tarif(base);
    // Kinderfreibetrag (9.756 EUR je Kind, beide Elternteile): nur Bemessungsgrundlage fuer Soli und Kirchensteuer (PAP: ZKF); Klasse II/III voll, I/IV je Kind halb
    const zkf = children * ({ 1: 0.5, 2: 1, 3: 1, 4: 0.5 }[cls] || 0);
    let taxK = tax;
    if (zkf > 0) {
      const b2 = Math.max(base - zkf * C.kfb, 0);
      taxK = cls === 3 ? 2 * tarif(b2 / 2) : tarif(b2);
    }
    const free = cls === 3 ? C.soliFreeIII : C.soliFree;
    const soli = taxK > free ? Math.min(0.055 * taxK, 0.119 * (taxK - free)) : 0;
    const church = (+o.church || 0) * taxK;
    const net = yr - sv - tax - soli - church;
    const m = (v) => r2(v / 12);
    const mt = (v) => fl(v / 12 * 100 + 1e-6) / 100; // Lohnsteuer/Soli/KiSt monatlich: Cent abgeschnitten wie im PAP
    return { gross: r2(g), rv: m(rv), alv: m(alv), kv: m(kv), pv: m(pv), sv: m(sv), tax: mt(tax), soli: mt(soli), church: Math.ceil(mt(taxK) * (+o.church || 0) * 100 - 0.5 - 1e-6) / 100 /* halber Cent nach unten */, net: m(net), netYear: r2(net) };
  }
  const api = { netSalary, tarif, C };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Salary = api;
})(typeof self !== 'undefined' ? self : this);
