/* Kira artis hesabi. Kural (TBK m.344): konut ve catili isyeri kiralarinda yenileme donemi artisi,
 * onceki kira yilindaki TUFE 12 aylik ortalama degisimini asamaz. 2022'de eklenen gecici %25 sinir 1 Temmuz 2024'te sona erdi.
 * 5 yildan uzun sozlesmelerde (yenileme donemi sonrasi) hakim emsal/hakkaniyet ile belirler: bu hesaplayici onu hesaplamaz.
 * Guncel oran: TUIK Kasim 2026 TUFE, 12 aylik ortalamalara gore degisim %31,13 (aciklanma Aralik 2026 basi; haber kaynaklari:
 * https://www.alomaliye.com/?p=195111 ve https://www.milliyet.com.tr/7713881 ; birincil kaynak: https://data.tuik.gov.tr -> Tuketici Fiyat Endeksi). */
(function (root) {
  const r2 = (x) => Math.round(x * 100) / 100;
  // rate: yuzde (ornek 31.13). capRate: yasal ust sinir (varsa); sozlesme orani rate'i asamaz.
  function rentIncrease(oldRent, ratePct, contractPct) {
    const old = Math.max(+oldRent || 0, 0), cap = Math.max(+ratePct || 0, 0);
    const wanted = contractPct == null || contractPct === '' ? cap : Math.max(+contractPct, 0);
    const applied = Math.min(wanted, cap);
    const newRent = r2(old * (1 + applied / 100));
    return { appliedPct: applied, newRent, increase: r2(newRent - old), capped: wanted > cap };
  }
  const api = { rentIncrease };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rent = api;
})(typeof self !== 'undefined' ? self : this);
