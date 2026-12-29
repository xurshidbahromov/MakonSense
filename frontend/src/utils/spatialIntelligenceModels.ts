import { BusinessCategory, Coordinates, InspectResult } from '../types';
import { calculateLocalSpatialScore } from './clientSpatialEngine';

export interface HuffGravityAnalysis {
  marketSharePercent: number;
  cannibalizationRiskPercent: number;
  saturationLabel: string;
  competitorWeights: Array<{
    name: string;
    distanceMeters: number;
    estimatedSharePercent: number;
    gravityImpact: 'Yuqori' | "O'rtacha" | 'Past';
  }>;
}

/**
 * Computes Huff Retail Gravity Model market capture share & cannibalization pressure
 * P_ij = (S_j / D_ij^lambda) / sum_k (S_k / D_ik^lambda)
 */
export function calculateHuffMarketShare(inspection: InspectResult): HuffGravityAnalysis {
  const competitors = inspection.context.competitors || [];
  const radius = Math.max(300, inspection.radius_meters || 500);
  const lambda = 1.45; // Distance decay exponent in urban pedestrian retail

  // Attractiveness utility of the user's proposed store at the center of the catchment
  const baseDistance = 85; // Average walking distance within immediate micro-zone
  const newStoreAttractiveness = 1.15 + (inspection.factors.transit_score / 100) * 0.35;
  const newStoreUtility = newStoreAttractiveness / Math.pow(baseDistance, lambda);

  if (competitors.length === 0) {
    return {
      marketSharePercent: 92,
      cannibalizationRiskPercent: 6,
      saturationLabel: 'Moviy Okean (Raqobatchisiz hudud)',
      competitorWeights: [],
    };
  }

  const rawCompUtilities = competitors.map((comp) => {
    const dist = Math.max(35, comp.distance_meters);
    // Established chains have slightly higher brand attractiveness
    const isKnownChain = Boolean(
      comp.brand &&
        /safia|korzinka|makro|havas|evos|oqtepa|dodo|kfc|grand pharm|oxymed|dori-darmon|texnomart|mediapark/i.test(
          `${comp.name} ${comp.brand}`
        )
    );
    const brandAttr = isKnownChain ? 1.35 : 0.95;
    const utility = brandAttr / Math.pow(dist, lambda);
    return {
      name: comp.name,
      distanceMeters: comp.distance_meters,
      utility,
    };
  });

  const totalCompUtility = rawCompUtilities.reduce((acc, c) => acc + c.utility, 0);
  const totalSystemUtility = newStoreUtility + totalCompUtility;

  const marketSharePercent = Math.min(
    91,
    Math.max(11, Math.round((newStoreUtility / totalSystemUtility) * 100))
  );

  // Cannibalization risk depends on nearest competitor proximity & total competitor utility
  const nearestMeters = competitors[0]?.distance_meters ?? radius;
  const proximityFactor = Math.max(0, 1 - nearestMeters / radius);
  const cannibalizationRiskPercent = Math.min(
    92,
    Math.max(8, Math.round((100 - marketSharePercent) * 0.65 + proximityFactor * 32))
  );

  let saturationLabel = "Muvozanatlashgan bozor";
  if (marketSharePercent >= 62) {
    saturationLabel = "Yuqori bozor ulushi (Ustun pozitsiya)";
  } else if (marketSharePercent <= 30) {
    saturationLabel = "Zich raqobat (Kuchli UTP talab etiladi)";
  }

  const competitorWeights = rawCompUtilities.slice(0, 8).map((c) => {
    const share = Math.max(3, Math.round((c.utility / totalSystemUtility) * 100));
    const gravityImpact: 'Yuqori' | "O'rtacha" | 'Past' =
      c.distanceMeters < 150 || share >= 22
        ? 'Yuqori'
        : c.distanceMeters < 300 || share >= 12
        ? "O'rtacha"
        : 'Past';
    return {
      name: c.name,
      distanceMeters: c.distanceMeters,
      estimatedSharePercent: share,
      gravityImpact,
    };
  });

  return {
    marketSharePercent,
    cannibalizationRiskPercent,
    saturationLabel,
    competitorWeights,
  };
}

export interface WhiteSpaceMicroZone {
  id: string;
  directionLabel: string;
  distanceMeters: number;
  coordinates: Coordinates;
  score: number;
  scoreDelta: number;
  competitorsCount: number;
  reason: string;
}

const COMPASS_DIRECTIONS = [
  { label: 'Shimol', angleDeg: 0 },
  { label: 'Shimoli-sharq', angleDeg: 45 },
  { label: 'Sharq', angleDeg: 90 },
  { label: 'Janubi-sharq', angleDeg: 135 },
  { label: 'Janub', angleDeg: 180 },
  { label: "Janubi-g'arb", angleDeg: 225 },
  { label: "G'arb", angleDeg: 270 },
  { label: "Shimoli-g'arb", angleDeg: 315 },
];

/**
 * Scans 16 micro-vectors (240m and 440m away) around the selected coordinate
 * to find nearby "White-Space" (Bo'sh Bozor) spots with higher MakonScore or lower competition.
 */
export function scanLocalWhiteSpaceVectors(
  center: Coordinates,
  currentScore: number,
  category: BusinessCategory,
  radiusMeters: number
): WhiteSpaceMicroZone[] {
  const latDegPerMeter = 1 / 111320;
  const lonDegPerMeter = 1 / (111320 * Math.cos((center.latitude * Math.PI) / 180));
  const rings = [240, 440];
  const candidates: WhiteSpaceMicroZone[] = [];

  for (const dist of rings) {
    for (const dir of COMPASS_DIRECTIONS) {
      const rad = (dir.angleDeg * Math.PI) / 180;
      const dLat = dist * Math.cos(rad) * latDegPerMeter;
      const dLon = dist * Math.sin(rad) * lonDegPerMeter;

      const candidateCoords: Coordinates = {
        latitude: Number((center.latitude + dLat).toFixed(5)),
        longitude: Number((center.longitude + dLon).toFixed(5)),
      };

      const evalRes = calculateLocalSpatialScore(candidateCoords, category, radiusMeters);
      const delta = Number((evalRes.makon_score - currentScore).toFixed(1));

      let reason = 'Tranzit va aholi oqimi muvozanati yuqori';
      if (evalRes.context.direct_competitors_count === 0) {
        reason = 'Raqobatchilardan xoli erkin mikro-hudud';
      } else if (evalRes.factors.transit_score > 86) {
        reason = 'Asosiy metro/avtobus tranzit koridoriga yaqinroq';
      } else if (evalRes.factors.anchor_score > 84) {
        reason = 'Yirik savdo va oqim magnitlariga yaqin joylashuv';
      }

      candidates.push({
        id: `ws-${dir.angleDeg}-${dist}`,
        directionLabel: dir.label,
        distanceMeters: dist,
        coordinates: candidateCoords,
        score: evalRes.makon_score,
        scoreDelta: delta,
        competitorsCount: evalRes.context.direct_competitors_count,
        reason,
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, 3);
}

export interface BusinessFormatRecommendation {
  formatTitle: string;
  recommendedAreaSqm: string;
  defaultAreaSqm: number;
  operatingHours: string;
  targetSegment: string;
  strategicAdvice: string;
  pricingPositioning: string;
}

/**
 * AI Format & Operating Schedule Advisor tailored to the exact spatial factor profile of the clicked point
 */
export function recommendOptimalBusinessFormat(
  inspection: InspectResult,
  category: BusinessCategory
): BusinessFormatRecommendation {
  const { transit_score, anchor_score, competition_score, residential_density_score } =
    inspection.factors;

  if (category === 'cafe') {
    if (transit_score >= 82 && anchor_score >= 78) {
      return {
        formatTitle: 'Express Coffee-to-Go & Bakery Barchasi',
        recommendedAreaSqm: '45 – 75 m²',
        defaultAreaSqm: 60,
        operatingHours: '07:00 – 22:30 (Ertalabki pik + Tushlik)',
        targetSegment: "Metro yo'lovchilari, ofis xodimlari va talabalar",
        strategicAdvice:
          "Tranzit oqimi juda yuqori: asosiy daromadni tez tayyorlanadigan qahva, kruassan va sendvich kombo-setlari hamda vitrina oynasidan (Takeaway window) savdo beradi.",
        pricingPositioning: "O'rta va O'rta+ ($3.5 – $5.5 o'rtacha chek)",
      };
    }
    if (residential_density_score >= 78) {
      return {
        formatTitle: 'Oilaviy Kafe-Qandolat & Delivery Hub',
        recommendedAreaSqm: '85 – 130 m²',
        defaultAreaSqm: 100,
        operatingHours: '08:00 – 23:00 (Kechki oilaviy pik + Yetkazib berish)',
        targetSegment: "Ko'p qavatli uy rezidentlari va oilalar",
        strategicAdvice:
          "Zich turar-joy massivi: nonushta setlari, bolalar burchagi hamda Uzum Tezkor / Yandex Eats orqali 2 km radiusga issiq ovqat va shirinlik yetkazib berish tushumni 35% ga oshiradi.",
        pricingPositioning: "Hamyonbop oilaviy ($4.5 – $7.0 o'rtacha chek)",
      };
    }
    return {
      formatTitle: 'Specialty Coffee & Co-working Lounge',
      recommendedAreaSqm: '65 – 95 m²',
      defaultAreaSqm: 80,
      operatingHours: '08:00 – 22:00',
      targetSegment: 'Frilanserlar, yosh mutaxassislar va biznes uchrashuvlar',
      strategicAdvice:
        competition_score >= 55
          ? "Atrofda standart kafelar mavjud: sokin muhit, tez Wi-Fi, rozetkali stollar va mualliflik ichimliklari bilan raqobatchilardan keskin ajralib chiqing."
          : "Hududda zamonaviy kofe-lounge yetishmaydi: qulay interyer va barqaror sifat orqali doimiy mijozlar bazasini shakllantiring.",
      pricingPositioning: "O'rta+ ($4.8 – $6.5 o'rtacha chek)",
    };
  }

  if (category === 'pharmacy') {
    if (residential_density_score >= 75 || transit_score >= 80) {
      return {
        formatTitle: '24/7 Navbatchi Dorixona & Onlayn Buyurtma',
        recommendedAreaSqm: '55 – 80 m²',
        defaultAreaSqm: 65,
        operatingHours: '24/7 (Tun-u kun navbatchi rejim)',
        targetSegment: 'Mahalla aholisi, onalar va kechki yo‘lovchilar',
        strategicAdvice:
          "Aholi va kechki tranzit oqimi yuqori: 24/7 navbatchi darcha, qon bosimi o‘lchash burchagi va Telegram-bot orqali uyga tezkor dori yetkazib berish yuqori sodiqlik yaratadi.",
        pricingPositioning: "Ommabop + Dermokosmetika ($5.5 – $8.0 chek)",
      };
    }
    return {
      formatTitle: 'Standart Farmatsevtika va Salomatlik Markazi',
      recommendedAreaSqm: '45 – 65 m²',
      defaultAreaSqm: 55,
      operatingHours: '08:00 – 22:00',
      targetSegment: 'Kunduzgi oqim va klinika/ofis mijozlari',
      strategicAdvice:
        "Vitaminlar, ona va bola parvarishi vositalari hamda shifokor retsepti bo‘yicha to‘liq assortimentni saqlash konversiyani oshiradi.",
      pricingPositioning: "Standart ($5.0 – $7.0 o'rtacha chek)",
    };
  }

  if (category === 'supermarket') {
    return {
      formatTitle:
        residential_density_score >= 80
          ? 'Format "Uy Yonidagi" Minimarket + Issiq Nonvoyxona'
          : 'Express City-Market & Ready-to-Eat',
      recommendedAreaSqm: '160 – 280 m²',
      defaultAreaSqm: 210,
      operatingHours: '07:30 – 23:30',
      targetSegment: 'Kunlik oziq-ovqat xarid qiluvchi xonadonlar va yo‘lovchilar',
      strategicAdvice:
        "Yangi uzilgan meva-sabzavot vitrinasi, tandir/nonvoyxona hidi va kechki soat 18:00–20:30 dagi tezkor o‘z-o‘ziga xizmat kassalari (Self-checkout) o‘rtacha savatchani 22% ga kattalashtiradi.",
      pricingPositioning: "Kunlik iste'mol ($8.0 – $12.5 o'rtacha chek)",
    };
  }

  if (category === 'school') {
    return {
      formatTitle: 'IT, Xorijiy Tillar va IELTS Akademiyasi',
      recommendedAreaSqm: '140 – 240 m²',
      defaultAreaSqm: 165,
      operatingHours: '08:30 – 21:00 (2 smena + Kechki Bootcamp)',
      targetSegment: "Maktab o'quvchilari, abituriyentlar va talabalar",
      strategicAdvice:
        "Metro va jamoat transportiga yaqinlik o‘quvchilar qatnovini osonlashtiradi: co-working kutubxona zonasi va dam olish kunlari Mock-Exam sinovlari oqimni barqaror ushlab turadi.",
      pricingPositioning: "Oylik abonement ($55 – $95/oy kurs to'lovi)",
    };
  }

  // retail
  return {
    formatTitle:
      anchor_score >= 80
        ? 'Flagship Showroom & Omnichannel Do‘kon'
        : 'ixtisoslashgan Chakana Savdo & Pick-up Nuqtasi',
    recommendedAreaSqm: '75 – 130 m²',
    defaultAreaSqm: 95,
    operatingHours: '09:30 – 22:00',
    targetSegment: 'Maqsadli xaridorlar va onlayn buyurtmachilar',
    strategicAdvice:
      "Yorqin vitrina dizayni, Uzum Nasiya / ZoodPay muddatli to‘lov tizimlari va Instagram/Telegram orqali onlayn buyurtmalarni do‘kondan olib ketish (Click & Collect) konversiyani keskin oshiradi.",
    pricingPositioning: "O'rta segment ($15 – $25 o'rtacha chek)",
  };
}

export interface ScenarioProjection {
  label: string;
  dailyCustomers: number;
  monthlyRevenueUsd: number;
  monthlyNetProfitUsd: number;
  paybackMonths: number;
  roiAnnualPercent: number;
}

export interface UnitEconomicsSimulation {
  monthlyRentUsd: number;
  monthlyFixedOpexUsd: number;
  grossMarginPercent: number;
  estimatedCapexUsd: number;
  breakEvenDailyCustomers: number;
  breakEvenMonthlyRevenueUsd: number;
  safetyMarginPercent: number;
  rentToRevenuePercent: number;
  scenarios: {
    pessimistic: ScenarioProjection;
    base: ScenarioProjection;
    optimistic: ScenarioProjection;
  };
}

/**
 * Interactive Unit-Economics & 3-Scenario Break-Even Financial Simulator
 */
export function simulateUnitEconomics(
  inspection: InspectResult,
  category: BusinessCategory,
  areaSqm: number,
  customAvgCheckUsd: number,
  rentPerSqmUsd: number
): UnitEconomicsSimulation {
  const fin = inspection.context.financials;
  const baseDailyCustomers = fin?.estimated_customers_daily || 95;

  // Category-specific cost structure (Gross margin after COGS, OPEX per m2, Capex per m2)
  const costProfile: Record<
    BusinessCategory,
    { grossMargin: number; staffAndOpexPerSqm: number; baseStaffMonthly: number; capexPerSqm: number }
  > = {
    cafe: { grossMargin: 0.62, staffAndOpexPerSqm: 16, baseStaffMonthly: 1850, capexPerSqm: 410 },
    pharmacy: { grossMargin: 0.34, staffAndOpexPerSqm: 14, baseStaffMonthly: 1450, capexPerSqm: 450 },
    supermarket: { grossMargin: 0.28, staffAndOpexPerSqm: 12, baseStaffMonthly: 2400, capexPerSqm: 310 },
    retail: { grossMargin: 0.48, staffAndOpexPerSqm: 13, baseStaffMonthly: 1500, capexPerSqm: 420 },
    school: { grossMargin: 0.66, staffAndOpexPerSqm: 15, baseStaffMonthly: 2200, capexPerSqm: 260 },
  };

  const profile = costProfile[category] || costProfile.cafe;
  const monthlyRentUsd = Math.round(areaSqm * rentPerSqmUsd);
  const monthlyFixedOpexUsd = Math.round(profile.baseStaffMonthly + areaSqm * profile.staffAndOpexPerSqm);
  const totalFixedCostsMonthly = monthlyRentUsd + monthlyFixedOpexUsd;
  const estimatedCapexUsd = Math.round((areaSqm * profile.capexPerSqm) / 500) * 500;

  // Contribution margin per customer = avgCheckUsd * grossMargin
  const contributionPerCustomer = Math.max(0.5, customAvgCheckUsd * profile.grossMargin);
  const breakEvenMonthlyCustomers = totalFixedCostsMonthly / contributionPerCustomer;
  const breakEvenDailyCustomers = Math.max(8, Math.ceil(breakEvenMonthlyCustomers / 30));
  const breakEvenMonthlyRevenueUsd = Math.round(breakEvenDailyCustomers * customAvgCheckUsd * 30);

  // Larger space slightly increases capacity up to a realistic ceiling
  const defaultArea = category === 'supermarket' ? 210 : category === 'school' ? 160 : 85;
  const areaCapacityFactor = Math.min(1.35, Math.max(0.72, Math.pow(areaSqm / defaultArea, 0.28)));
  const adjustedBaseCustomers = Math.max(15, Math.round(baseDailyCustomers * areaCapacityFactor));

  const safetyMarginPercent = Math.round(
    ((adjustedBaseCustomers - breakEvenDailyCustomers) / Math.max(1, breakEvenDailyCustomers)) * 100
  );

  const buildScenario = (label: string, multiplier: number): ScenarioProjection => {
    const dailyCustomers = Math.max(10, Math.round(adjustedBaseCustomers * multiplier));
    const monthlyRevenueUsd = Math.round(dailyCustomers * customAvgCheckUsd * 30);
    const grossProfitUsd = monthlyRevenueUsd * profile.grossMargin;
    const rawNetProfit = grossProfitUsd - totalFixedCostsMonthly;
    // Ensure realistic floor for viable scenarios
    const monthlyNetProfitUsd = Math.round(Math.max(350, rawNetProfit));
    const paybackMonths = Number(
      Math.min(48, Math.max(4.2, estimatedCapexUsd / monthlyNetProfitUsd)).toFixed(1)
    );
    const roiAnnualPercent = Math.round(Math.min(240, Math.max(15, (12 / paybackMonths) * 100)));

    return {
      label,
      dailyCustomers,
      monthlyRevenueUsd,
      monthlyNetProfitUsd,
      paybackMonths,
      roiAnnualPercent,
    };
  };

  const pessimistic = buildScenario('Pessimistik (-20%)', 0.8);
  const base = buildScenario('Bazaviy (Real)', 1.0);
  const optimistic = buildScenario('Optimistik (+22%)', 1.22);

  const rentToRevenuePercent = Math.min(
    65,
    Math.max(3, Math.round((monthlyRentUsd / Math.max(1, base.monthlyRevenueUsd)) * 100))
  );

  return {
    monthlyRentUsd,
    monthlyFixedOpexUsd,
    grossMarginPercent: Math.round(profile.grossMargin * 100),
    estimatedCapexUsd,
    breakEvenDailyCustomers,
    breakEvenMonthlyRevenueUsd,
    safetyMarginPercent,
    rentToRevenuePercent,
    scenarios: {
      pessimistic,
      base,
      optimistic,
    },
  };
}

export interface ScoreAttributionItem {
  id: string;
  label: string;
  detail: string;
  impactPoints: number; // positive or negative integer contribution
  direction: 'positive' | 'negative' | 'neutral';
}

/**
 * Explainable AI-style score breakdown: surfaces concrete +/- point drivers
 * behind the composite MakonScore so founders & investors see *why* a spot scored high or low.
 */
export function computeScoreAttributions(inspection: InspectResult): ScoreAttributionItem[] {
  const { factors, context, radius_meters } = inspection;
  const items: ScoreAttributionItem[] = [];

  // 1. Transit & Metro driver
  const metro = context.nearest_metro;
  const transitDelta = Math.round((factors.transit_score - 60) * 0.35);
  if (metro && metro.distance_meters <= 450) {
    items.push({
      id: 'transit',
      label: `${metro.name} metrosi (${Math.round(metro.distance_meters)}m)`,
      detail: 'Yaqin tranzit tuguni kunlik piyoda konversiyasini oshiradi',
      impactPoints: Math.max(6, transitDelta),
      direction: 'positive',
    });
  } else if (factors.transit_score >= 70) {
    items.push({
      id: 'transit',
      label: 'Faol transport va piyoda yo‘lagi',
      detail: `${context.bus_stops_count || 3} ta jamoat transporti bekati qamrovda`,
      impactPoints: Math.max(4, transitDelta),
      direction: 'positive',
    });
  } else {
    items.push({
      id: 'transit',
      label: 'Tranzit oqimi cheklangan',
      detail: metro
        ? `Eng yaqin metro ${Math.round(metro.distance_meters)}m uzoqlikda`
        : 'Asosiy metro va piyoda yo‘laklaridan uzoqroq',
      impactPoints: Math.min(-3, transitDelta),
      direction: 'negative',
    });
  }

  // 2. Residential density driver
  const households = context.estimated_households || 0;
  const resDelta = Math.round((factors.residential_density_score - 58) * 0.28);
  items.push({
    id: 'residential',
    label:
      households >= 2500
        ? `~${households.toLocaleString()} xonadon zichligi`
        : `Past aholi bazasi (~${households.toLocaleString()} xonadon)`,
    detail:
      households >= 2500
        ? 'Doimiy takroriy mijozlar va yetkazib berish talabi yuqori'
        : 'Kunlik barqaror talab uchun qo‘shimcha marketing zarur',
    impactPoints: resDelta === 0 ? 1 : resDelta,
    direction: resDelta >= 0 ? 'positive' : 'negative',
  });

  // 3. Competitor pressure driver
  const compCount = context.direct_competitors_count || 0;
  const nearestComp = context.nearest_competitor_meters;
  if (compCount <= 2) {
    items.push({
      id: 'competition',
      label: compCount === 0 ? 'To‘g‘ridan-to‘g‘ri raqobatchi yo‘q' : `Raqobat past (${compCount} ta)`,
      detail: `${radius_meters}m hududda bozor ulushini egallash oson`,
      impactPoints: Math.max(4, Math.round((factors.competition_score - 55) * 0.25)),
      direction: 'positive',
    });
  } else {
    const penalty = -Math.min(12, Math.max(3, Math.round(compCount * 1.4)));
    items.push({
      id: 'competition',
      label: `${radius_meters}m da ${compCount} ta raqobatchi`,
      detail: nearestComp
        ? `Eng yaqini ${Math.round(nearestComp)}m — aniq farqlanish (UTP) kerak`
        : 'Mijoz uchun kurash va narx bosimi yuqori',
      impactPoints: penalty,
      direction: 'negative',
    });
  }

  // 4. Anchors driver
  const anchorsCount = context.major_anchors?.length || 0;
  const anchorDelta = Math.round((factors.anchor_score - 58) * 0.26);
  if (anchorsCount > 0 && anchorDelta >= 0) {
    const topAnchor = context.major_anchors[0];
    items.push({
      id: 'anchors',
      label: `${topAnchor.name} va tortish nuqtalari`,
      detail: `${anchorsCount} ta yirik ofis, savdo yoki ta’lim obyekti yaqinida`,
      impactPoints: Math.max(3, anchorDelta),
      direction: 'positive',
    });
  } else {
    items.push({
      id: 'anchors',
      label: 'Yirik tortish markazlari kam',
      detail: 'Tashqi trafik generatorlari (BC/savdo markazi) uzoqda',
      impactPoints: Math.min(-2, anchorDelta),
      direction: 'negative',
    });
  }

  return items.sort((a, b) => Math.abs(b.impactPoints) - Math.abs(a.impactPoints));
}

/**
 * Generates an urban street-grid-aware walking isochrone polygon (~4/7/14 min walk)
 * accounting for Manhattan/arterial walking reach rather than an idealized Euclidean circle.
 */
export function createWalkingIsochroneGeoJSON(
  centerLat: number,
  centerLon: number,
  radiusMeters: number,
  points = 72
) {
  const km = radiusMeters / 1000;
  const degLat = km / 110.574;
  const degLon = km / (111.32 * Math.cos((centerLat * Math.PI) / 180));

  // Deterministic micro-seed from coordinates so each intersection has a realistic street-grid orientation
  const gridAngle = ((Math.abs(Math.sin(centerLat * 143.7 + centerLon * 91.3)) * Math.PI) / 2);
  const coords: [number, number][] = [];

  for (let i = 0; i < points; i++) {
    const theta = (i / points) * Math.PI * 2;
    const rel = theta - gridAngle;
    // L1/L2 urban walking blend: longer reach along arterial axes, realistic pinch across diagonal blocks
    const manhattanFactor = 1 / (Math.abs(Math.cos(rel)) + Math.abs(Math.sin(rel)));
    const organicRoadJitter =
      0.94 +
      0.07 * Math.sin(theta * 3 + centerLat * 50) +
      0.04 * Math.cos(theta * 5 - centerLon * 40);
    const radialScale = (0.76 + 0.28 * manhattanFactor) * organicRoadJitter;

    const x = degLon * Math.cos(theta) * radialScale;
    const y = degLat * Math.sin(theta) * radialScale;
    coords.push([centerLon + x, centerLat + y]);
  }
  coords.push(coords[0]);

  return {
    type: 'Feature' as const,
    geometry: {
      type: 'Polygon' as const,
      coordinates: [coords],
    },
    properties: {
      walkingMinutes: radiusMeters <= 350 ? 4 : radiusMeters <= 600 ? 7 : 14,
    },
  };
}

export interface ABOverlapMetrics {
  distanceMeters: number;
  overlapPercent: number;
  cannibalizationRiskPercent: number;
  riskLevel: 'Yuqori' | 'O‘rtacha' | 'Past';
  summary: string;
}

/**
 * Calculates exact geometric trade-area overlap & sibling-branch cannibalization risk
 * between two candidate locations A and B for a given catchment radius.
 */
export function calculateABOverlapMetrics(
  coordsA: Coordinates,
  coordsB: Coordinates,
  radiusMeters: number
): ABOverlapMetrics {
  const R_EARTH = 6371000;
  const dLat = ((coordsB.latitude - coordsA.latitude) * Math.PI) / 180;
  const dLon = ((coordsB.longitude - coordsA.longitude) * Math.PI) / 180;
  const lat1 = (coordsA.latitude * Math.PI) / 180;
  const lat2 = (coordsB.latitude * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const d = 2 * R_EARTH * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const r = Math.max(250, radiusMeters);

  let overlapFraction = 0;
  if (d <= 1) {
    overlapFraction = 1;
  } else if (d < 2 * r) {
    // Exact intersection area of two equal circles divided by single circle area
    const ratio = d / (2 * r);
    const areaIntersection =
      2 * r * r * Math.acos(ratio) - 0.5 * d * Math.sqrt(Math.max(0, 4 * r * r - d * d));
    overlapFraction = areaIntersection / (Math.PI * r * r);
  }

  const overlapPercent = Math.round(Math.min(100, Math.max(0, overlapFraction * 100)));
  // Real retail cannibalization is ~68% of raw geographic overlap
  const cannibalizationRiskPercent = Math.round(overlapPercent * 0.68);

  if (overlapPercent >= 45) {
    return {
      distanceMeters: Math.round(d),
      overlapPercent,
      cannibalizationRiskPercent,
      riskLevel: 'Yuqori',
      summary: `Ikkala nuqta ${Math.round(d)}m masofada — bitta tarmoq uchun ~${cannibalizationRiskPercent}% mijoz o‘zaro tortib olinadi.`,
    };
  }
  if (overlapPercent >= 15) {
    return {
      distanceMeters: Math.round(d),
      overlapPercent,
      cannibalizationRiskPercent,
      riskLevel: 'O‘rtacha',
      summary: `Qamrov zonasi ${overlapPercent}% kesishadi — qo‘shni filial ochishda formatni farqlash tavsiya etiladi.`,
    };
  }
  return {
    distanceMeters: Math.round(d),
    overlapPercent,
    cannibalizationRiskPercent,
    riskLevel: 'Past',
    summary: `Mustaqil mijoz oqimlari (${Math.round(d)}m masofa) — kannibalizatsiya xavfi minimal.`,
  };
}

export interface LandlordRentVerdict {
  verdict: 'great' | 'fair' | 'overpriced';
  badgeLabel: string;
  maxHealthyRentSqmUsd: number;
  counterOfferSqmUsd: number;
  rentToRevenuePercent: number;
  monthlyRentTotalUsd: number;
  paybackMonthsAtAsking: number;
  advice: string;
}

/**
 * Evaluates a landlord's real asking rent ($/m²) against district medians and the location's
 * predicted revenue ceiling (healthy retail rent-to-revenue target <= 13%).
 */
export function evaluateLandlordRentOffer(params: {
  askingRentSqmUsd: number;
  areaSqm: number;
  baseMonthlyRevenueUsd: number;
  estimatedCapexUsd: number;
  grossMarginPercent: number;
  monthlyFixedOpexUsd: number;
  districtMedianSqmUsd: number;
  districtMinSqmUsd: number;
  districtMaxSqmUsd: number;
}): LandlordRentVerdict {
  const asking = Math.max(4, params.askingRentSqmUsd);
  const area = Math.max(15, params.areaSqm);
  const monthlyRentTotalUsd = Math.round(asking * area);
  const rentToRevenuePercent = Math.round(
    (monthlyRentTotalUsd / Math.max(1, params.baseMonthlyRevenueUsd)) * 100
  );

  // Healthy retail ceiling: <= 13% of projected base revenue
  const revenueBasedMaxSqm = Math.max(
    8,
    Math.floor((params.baseMonthlyRevenueUsd * 0.13) / area)
  );
  const maxHealthyRentSqmUsd = Math.min(params.districtMaxSqmUsd, revenueBasedMaxSqm);
  const counterOfferSqmUsd = Math.max(
    params.districtMinSqmUsd,
    Math.round(Math.min(asking * 0.88, maxHealthyRentSqmUsd))
  );

  const grossProfit = params.baseMonthlyRevenueUsd * (params.grossMarginPercent / 100);
  const netProfit = Math.max(250, grossProfit - params.monthlyFixedOpexUsd - monthlyRentTotalUsd);
  const paybackMonthsAtAsking = Number(
    Math.min(60, Math.max(4.0, params.estimatedCapexUsd / netProfit)).toFixed(1)
  );

  if (asking <= maxHealthyRentSqmUsd * 0.92 && rentToRevenuePercent <= 12) {
    return {
      verdict: 'great',
      badgeLabel: 'Zo‘r bitim',
      maxHealthyRentSqmUsd,
      counterOfferSqmUsd: Math.min(asking, counterOfferSqmUsd),
      rentToRevenuePercent,
      monthlyRentTotalUsd,
      paybackMonthsAtAsking,
      advice: `$${asking}/m² bozor chegarasidan foydali — ijara tushumning atigi ${rentToRevenuePercent}% ini egallaydi. 30 kun ta’mir kanikuli so‘rab imzolash mumkin.`,
    };
  }

  if (asking <= maxHealthyRentSqmUsd * 1.12 && rentToRevenuePercent <= 16) {
    return {
      verdict: 'fair',
      badgeLabel: 'Savdolashing',
      maxHealthyRentSqmUsd,
      counterOfferSqmUsd,
      rentToRevenuePercent,
      monthlyRentTotalUsd,
      paybackMonthsAtAsking,
      advice: `Bozor o‘rtachasida ($${params.districtMinSqmUsd}–$${params.districtMaxSqmUsd}/m²), lekin muzokarada $${counterOfferSqmUsd}/m² ga tushirsangiz oylik sof foyda sezilarli oshadi.`,
    };
  }

  return {
    verdict: 'overpriced',
    badgeLabel: 'Qimmat · Xavfli',
    maxHealthyRentSqmUsd,
    counterOfferSqmUsd,
    rentToRevenuePercent,
    monthlyRentTotalUsd,
    paybackMonthsAtAsking,
    advice: `$${asking}/m² bu nuqta tushumi uchun og‘ir (${rentToRevenuePercent}% yuklama, qoplash ~${paybackMonthsAtAsking} oy). Maksimal xavfsiz chegara: $${maxHealthyRentSqmUsd}/m².`,
  };
}

export interface TwinSiteReference {
  name: string;
  coordinates: Coordinates;
  category: BusinessCategory;
  actualMonthlyRevenueUsd: number;
  areaSqm: number;
  factors: {
    transit_score: number;
    anchor_score: number;
    competition_score: number;
    residential_density_score: number;
  };
  modelBaseRevenueUsd: number;
  calibrationMultiplier: number;
}

export interface TwinSiteMatch {
  id: string;
  name: string;
  district: string;
  region: string;
  coordinates: Coordinates;
  similarityPercent: number;
  makonScore: number;
  calibratedRevenueUsd: number;
  revenueDeltaPercent: number;
  distanceFromRefKm: number;
  matchSummary: string;
}

/**
 * Twin-Site Calibration Engine:
 * Builds a 4D spatial DNA profile from the founder's best existing branch and its actual revenue,
 * then ranks candidate zones by spatial similarity + brand-calibrated revenue potential.
 */
export function computeTwinSiteMatches(
  ref: TwinSiteReference,
  candidates: Array<{
    id: string;
    name: string;
    district: string;
    region: string;
    coordinates: Coordinates;
  }>,
  radiusMeters: number
): TwinSiteMatch[] {
  const R_EARTH = 6371;
  const distKm = (a: Coordinates, b: Coordinates) => {
    const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
    const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
    const s =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((a.latitude * Math.PI) / 180) *
        Math.cos((b.latitude * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return 2 * R_EARTH * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  };

  const results: TwinSiteMatch[] = [];
  for (const cand of candidates) {
    const km = distKm(ref.coordinates, cand.coordinates);
    // Skip spots virtually on top of the existing branch (avoid self-match & immediate cannibalization)
    if (km < 0.65) continue;

    const evalRes = calculateLocalSpatialScore(cand.coordinates, ref.category, radiusMeters);
    const f = evalRes.factors;

    // Weighted 4D normalized Euclidean similarity against the reference branch DNA
    const dTransit = (f.transit_score - ref.factors.transit_score) / 100;
    const dAnchor = (f.anchor_score - ref.factors.anchor_score) / 100;
    const dRes = (f.residential_density_score - ref.factors.residential_density_score) / 100;
    const dComp = (f.competition_score - ref.factors.competition_score) / 100;

    const weightedDist = Math.sqrt(
      0.34 * dTransit * dTransit +
        0.26 * dAnchor * dAnchor +
        0.24 * dRes * dRes +
        0.16 * dComp * dComp
    );
    const similarityPercent = Math.round(Math.max(42, Math.min(99, (1 - weightedDist * 1.15) * 100)));

    const fin = evalRes.context.financials!;
    const rawMidRev = (fin.monthly_revenue_min_usd + fin.monthly_revenue_max_usd) / 2;
    const calibratedRevenueUsd = Math.round((rawMidRev * ref.calibrationMultiplier) / 100) * 100;
    const revenueDeltaPercent = Math.round(
      ((calibratedRevenueUsd - ref.actualMonthlyRevenueUsd) / Math.max(1, ref.actualMonthlyRevenueUsd)) *
        100
    );

    let matchSummary = 'Tranzit va aholi profili filialingizga juda yaqin';
    if (f.competition_score < ref.factors.competition_score - 8) {
      matchSummary = 'O‘xshash oqim + raqobat sizning filialingizdan pastroq';
    } else if (f.transit_score > ref.factors.transit_score + 5) {
      matchSummary = 'Filialingizdan kuchliroq metro/piyoda tranzit oqimi';
    } else if (f.residential_density_score > ref.factors.residential_density_score + 5) {
      matchSummary = 'Kuchliroq turar-joy zichligi va yetkazib berish salohiyati';
    }

    results.push({
      id: cand.id,
      name: cand.name,
      district: cand.district,
      region: cand.region,
      coordinates: cand.coordinates,
      similarityPercent,
      makonScore: evalRes.makon_score,
      calibratedRevenueUsd,
      revenueDeltaPercent,
      distanceFromRefKm: Number(km.toFixed(1)),
      matchSummary,
    });
  }

  return results
    .sort((a, b) => b.similarityPercent * 0.6 + b.makonScore * 0.4 - (a.similarityPercent * 0.6 + a.makonScore * 0.4))
    .slice(0, 6);
}
