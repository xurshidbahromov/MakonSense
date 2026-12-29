export interface DistrictMarketBenchmark {
  key: string;
  label: string;
  region: string;
  rentFirstLineMinUsd: number;
  rentFirstLineMaxUsd: number;
  rentMedianUsd: number;
  purchasingPowerIndex: number; // 0 - 100
  avgCommercialVacancyPercent: number;
  marketNote: string;
}

/**
 * Calibrated 2025–2026 Uzbekistan Commercial Real Estate Benchmarks (1st-line street retail, $/m2/month)
 * Based on Tashkent 12 districts & major regional centers market medians.
 */
export const UZBEKISTAN_RENT_BENCHMARKS: DistrictMarketBenchmark[] = [
  {
    key: 'mirobod',
    label: 'Mirobod tumani',
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 28,
    rentFirstLineMaxUsd: 48,
    rentMedianUsd: 36,
    purchasingPowerIndex: 94,
    avgCommercialVacancyPercent: 4.5,
    marketNote: 'Oybek, Taras Shevchenko va Mirabad Avenue — eng yuqori chekli HoReCa va premium retail zonasi.',
  },
  {
    key: 'yakkasaroy',
    label: 'Yakkasaroy tumani',
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 24,
    rentFirstLineMaxUsd: 40,
    rentMedianUsd: 31,
    purchasingPowerIndex: 89,
    avgCommercialVacancyPercent: 5.5,
    marketNote: 'Shota Rustaveli va Bobur ko‘chasi — kuchli savdo koridori va barqaror ofis oqimi.',
  },
  {
    key: 'shayxontohur',
    label: 'Shayxontohur tumani',
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 26,
    rentFirstLineMaxUsd: 46,
    rentMedianUsd: 34,
    purchasingPowerIndex: 90,
    avgCommercialVacancyPercent: 5.0,
    marketNote: 'Tashkent City, Navoiy va Chorsu — maksimal piyoda oqimi va yuqori aylanma zonasi.',
  },
  {
    key: 'yunusobod',
    label: 'Yunusobod tumani',
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 19,
    rentFirstLineMaxUsd: 34,
    rentMedianUsd: 25,
    purchasingPowerIndex: 84,
    avgCommercialVacancyPercent: 6.8,
    marketNote: 'Amir Temur shoh ko‘chasi, Bodomzor va Mega Planet — zich turar-joy va IT/ofis klasteri.',
  },
  {
    key: 'mirzo ulug',
    label: "Mirzo Ulug'bek tumani",
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 20,
    rentFirstLineMaxUsd: 35,
    rentMedianUsd: 26,
    purchasingPowerIndex: 86,
    avgCommercialVacancyPercent: 6.2,
    marketNote: 'Buyuk Ipak Yo‘li va C-1 — o‘rta+ xarid qobiliyatli oilaviy segment va talabalar oqimi.',
  },
  {
    key: 'chilonzor',
    label: 'Chilonzor tumani',
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 17,
    rentFirstLineMaxUsd: 31,
    rentMedianUsd: 23,
    purchasingPowerIndex: 78,
    avgCommercialVacancyPercent: 6.0,
    marketNote: 'Eng zich aholi va yuqori ommabop talab — dorixona, fast-food va supermarketlar uchun kuchli.',
  },
  {
    key: 'olmazor',
    label: 'Olmazor tumani',
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 15,
    rentFirstLineMaxUsd: 26,
    rentMedianUsd: 20,
    purchasingPowerIndex: 75,
    avgCommercialVacancyPercent: 7.4,
    marketNote: 'Beruniy va Talabalar shaharchasi — hamyonbop kafe, ta‘lim va maishiy xizmatlar markazi.',
  },
  {
    key: 'uchtepa',
    label: 'Uchtepa tumani',
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 14,
    rentFirstLineMaxUsd: 24,
    rentMedianUsd: 18,
    purchasingPowerIndex: 73,
    avgCommercialVacancyPercent: 7.8,
    marketNote: 'Barqaror mahalla va kvartal savdosi, raqobat nisbatan mo‘tadil.',
  },
  {
    key: 'yashnobod',
    label: 'Yashnobod tumani',
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 15,
    rentFirstLineMaxUsd: 26,
    rentMedianUsd: 20,
    purchasingPowerIndex: 77,
    avgCommercialVacancyPercent: 8.1,
    marketNote: 'Yangi turar-joy majmualari (Greenwich va b.) hisobiga tez o‘sayotgan iste‘mol zonasi.',
  },
  {
    key: 'sergeli',
    label: 'Sergeli / Yangihayot',
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 12,
    rentFirstLineMaxUsd: 21,
    rentMedianUsd: 16,
    purchasingPowerIndex: 71,
    avgCommercialVacancyPercent: 8.5,
    marketNote: 'Yangi ko‘p qavatli massivlar va past ijara — tez o‘zini oqlaydigan "uy yonidagi" formatlar uchun ideal.',
  },
  {
    key: 'bektemir',
    label: 'Bektemir tumani',
    region: 'Toshkent sh.',
    rentFirstLineMinUsd: 13,
    rentFirstLineMaxUsd: 23,
    rentMedianUsd: 17,
    purchasingPowerIndex: 72,
    avgCommercialVacancyPercent: 7.9,
    marketNote: 'Qo‘yliq va Compass tranzit tuguni — viloyatdan kiruvchi yuqori tranzit oqimi.',
  },
  {
    key: 'samarqand',
    label: 'Samarqand shahri',
    region: 'Samarqand vil.',
    rentFirstLineMinUsd: 14,
    rentFirstLineMaxUsd: 27,
    rentMedianUsd: 20,
    purchasingPowerIndex: 79,
    avgCommercialVacancyPercent: 6.5,
    marketNote: 'Yuqori turistik mavsumiylik va markaziy ko‘chalarda faol HoReCa talabi.',
  },
  {
    key: 'buxoro',
    label: 'Buxoro shahri',
    region: 'Buxoro vil.',
    rentFirstLineMinUsd: 12,
    rentFirstLineMaxUsd: 24,
    rentMedianUsd: 17,
    purchasingPowerIndex: 76,
    avgCommercialVacancyPercent: 7.0,
    marketNote: 'Tarixiy markazda turizm, yangi massivlarda esa kunlik retail va dorixonalar barqaror.',
  },
  {
    key: "farg'ona",
    label: "Farg'ona vodiysi markazlari",
    region: "Farg'ona / Andijon / Namangan",
    rentFirstLineMinUsd: 11,
    rentFirstLineMaxUsd: 22,
    rentMedianUsd: 16,
    purchasingPowerIndex: 74,
    avgCommercialVacancyPercent: 6.4,
    marketNote: 'Aholi zichligi yuqori, ijara past va tezkor aylanmali savdo formatlari yuqori rentabelli.',
  },
];

const DEFAULT_BENCHMARK: DistrictMarketBenchmark = {
  key: 'default',
  label: 'Toshkent sh. (Umumiy)',
  region: 'Toshkent sh.',
  rentFirstLineMinUsd: 16,
  rentFirstLineMaxUsd: 30,
  rentMedianUsd: 22,
  purchasingPowerIndex: 80,
  avgCommercialVacancyPercent: 6.8,
  marketNote: 'Toshkent shahri o‘rtacha 1-qator tijoriy ko‘chmas mulk ko‘rsatkichlari.',
};

export function resolveDistrictMarketBenchmark(
  districtName?: string,
  regionName?: string
): DistrictMarketBenchmark {
  const haystack = `${districtName || ''} ${regionName || ''}`
    .toLowerCase()
    .replace(/[‘’`]/g, "'");

  if (haystack.includes('andijon') || haystack.includes('namangan') || haystack.includes("farg'on") || haystack.includes('fargon')) {
    return UZBEKISTAN_RENT_BENCHMARKS.find((b) => b.key === "farg'ona") || DEFAULT_BENCHMARK;
  }

  for (const bench of UZBEKISTAN_RENT_BENCHMARKS) {
    if (haystack.includes(bench.key)) {
      return bench;
    }
  }
  return DEFAULT_BENCHMARK;
}

export interface DataConfidenceMetrics {
  confidencePercent: number;
  label: string;
  tier: 'high' | 'medium' | 'sparse';
  sourceSummary: string;
  coverageWarning?: string;
  negotiationTargetRentUsd: number;
  benchmark: DistrictMarketBenchmark;
}

export function computeDataConfidenceAndBenchmark(params: {
  districtName?: string;
  regionName?: string;
  isLiveOsm?: boolean;
  scannedObjectsCount?: number;
  isochroneSource?: string;
  makonScore: number;
}): DataConfidenceMetrics {
  const benchmark = resolveDistrictMarketBenchmark(params.districtName, params.regionName);

  // Honest scoring: start conservatively so sparse areas never show misleading 85%+ confidence
  let confidence = 46;
  if (benchmark.key !== 'default') confidence += 10;

  const objCount = params.scannedObjectsCount || 0;
  if (params.isLiveOsm) {
    if (objCount >= 70) confidence += 28;
    else if (objCount >= 30) confidence += 22;
    else if (objCount >= 10) confidence += 15;
    else if (objCount > 0) confidence += 8;
  }

  const hasRealRoadIsochrone = Boolean(
    params.isochroneSource && params.isochroneSource.startsWith('osrm_')
  );
  if (hasRealRoadIsochrone) {
    confidence += 9;
  }

  const confidencePercent = Math.min(96, Math.max(44, confidence));
  const tier: 'high' | 'medium' | 'sparse' =
    confidencePercent >= 80 ? 'high' : confidencePercent >= 64 ? 'medium' : 'sparse';

  const label =
    tier === 'high'
      ? 'Yuqori aniqlik'
      : tier === 'medium'
      ? 'O‘rtacha aniqlik'
      : 'Ma’lumot siyrak';

  const parts: string[] = [];
  if (params.isLiveOsm && objCount > 0) {
    parts.push(`OSM (${objCount} obyekt)`);
  } else {
    parts.push('Bazaviy model');
  }
  if (hasRealRoadIsochrone) {
    parts.push('Real OSRM yo‘l tarmog‘i');
  }
  parts.push(benchmark.label);

  const coverageWarning =
    tier === 'sparse'
      ? 'Bu hududda ochiq xarita obyektlari kam — ijaradan oldin joyida piyoda oqimini tekshiring.'
      : undefined;

  // Target rent to negotiate with landlord (8-12% below 1st-line ceiling, scaled by MakonScore)
  const scoreWeight = Math.min(1, Math.max(0, (params.makonScore - 40) / 55));
  const rawExpected =
    benchmark.rentFirstLineMinUsd +
    scoreWeight * (benchmark.rentFirstLineMaxUsd - benchmark.rentFirstLineMinUsd);
  const negotiationTargetRentUsd = Math.max(
    benchmark.rentFirstLineMinUsd,
    Math.round(rawExpected * 0.9)
  );

  return {
    confidencePercent,
    label,
    tier,
    sourceSummary: parts.join(' · '),
    coverageWarning,
    negotiationTargetRentUsd,
    benchmark,
  };
}
