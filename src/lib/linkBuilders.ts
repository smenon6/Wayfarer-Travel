import type { BookingLink } from '../types/trip';

export function sanitizeHttpsUrl(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function diffDaysIso(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return 0;
  const start = Date.UTC(sy, sm - 1, sd);
  const end = Date.UTC(ey, em - 1, ed);
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

export interface ProviderLinkContext {
  type: 'flight' | 'hotel' | 'intercity' | 'local' | 'activity';
  fromCity?: string;
  toCity?: string;
  cityName?: string;
  query?: string;
}

interface ProviderDefinition {
  provider: string;
  label: string;
  pattern: RegExp;
  buildUrl: (ctx: ProviderLinkContext) => string;
}

const ASIA_CITY_RE =
  /\b(beijing|shanghai|xi'?an|chengdu|guangzhou|shenzhen|hong kong|hangzhou|suzhou|guilin|chongqing|seoul|busan|jeju|incheon|tokyo|kyoto|osaka|hiroshima|fukuoka|sapporo|nagoya|taipei|kaohsiung|bangkok|chiang mai|phuket|hanoi|ho chi minh|singapore|kuala lumpur|manila|bali|jakarta)\b/i;

const CHINA_CITY_RE =
  /\b(beijing|shanghai|xi'?an|chengdu|guangzhou|shenzhen|hangzhou|suzhou|guilin|chongqing|nanjing|tianjin|harbin|kunming|xiamen|qingdao|sanya)\b/i;

function isAsiaRoute(fromCity?: string, toCity?: string): boolean {
  return ASIA_CITY_RE.test(`${fromCity || ''} ${toCity || ''}`);
}

function isChinaRoute(fromCity?: string, toCity?: string): boolean {
  return CHINA_CITY_RE.test(`${fromCity || ''} ${toCity || ''}`);
}

const KNOWN_PROVIDERS: ProviderDefinition[] = [
  {
    provider: 'Trip.com',
    label: 'Trip.com',
    pattern: /\btrip\.com\b/i,
    buildUrl: (ctx) => {
      if (ctx.type === 'flight') return 'https://www.trip.com/flights/';
      if (ctx.type === 'hotel') return 'https://www.trip.com/hotels/';
      if (ctx.type === 'intercity') {
        return isChinaRoute(ctx.fromCity, ctx.toCity)
          ? 'https://www.trip.com/trains/china/'
          : 'https://www.trip.com/trains/';
      }
      if (ctx.type === 'activity') {
        const q = encodeURIComponent(ctx.query || ctx.cityName || '');
        return q
          ? `https://www.trip.com/things-to-do/search/?keyword=${q}`
          : 'https://www.trip.com/things-to-do/';
      }
      return 'https://www.trip.com/';
    },
  },
  {
    provider: '12306',
    label: '12306 Official Rail',
    pattern: /\b(?:railway\s*)?12306(?:\.cn)?\b/i,
    buildUrl: () => 'https://www.12306.cn/en/index.html',
  },
  {
    provider: 'Korail',
    label: 'Korail (KTX)',
    pattern: /\b(?:lets?korail(?:\.com)?|korail)\b/i,
    buildUrl: () => 'https://www.letskorail.com/',
  },
  {
    provider: 'Klook',
    label: 'Klook',
    pattern: /\bklook(?:\.com)?\b/i,
    buildUrl: (ctx) => {
      const q = encodeURIComponent(
        ctx.query ||
          (ctx.fromCity && ctx.toCity ? `${ctx.fromCity} ${ctx.toCity}` : ctx.cityName || '')
      );
      return q
        ? `https://www.klook.com/search/result/?query=${q}`
        : 'https://www.klook.com/';
    },
  },
  {
    provider: '12Go',
    label: '12Go',
    pattern: /\b12go(?:\.asia)?\b/i,
    buildUrl: () => 'https://12go.asia/en',
  },
  {
    provider: 'Trainline',
    label: 'Trainline',
    pattern: /\b(?:the)?trainline(?:\.com)?\b/i,
    buildUrl: () => 'https://www.thetrainline.com/',
  },
  {
    provider: 'Rail Europe',
    label: 'Rail Europe',
    pattern: /\brail\s*europe(?:\.com)?\b/i,
    buildUrl: () => 'https://www.raileurope.com/',
  },
  {
    provider: 'Eurail',
    label: 'Eurail',
    pattern: /\beurail(?:\.com)?\b/i,
    buildUrl: () => 'https://www.eurail.com/',
  },
  {
    provider: 'SmartEX',
    label: 'SmartEX Shinkansen',
    pattern: /\bsmart-?ex(?:\.jp)?\b/i,
    buildUrl: () => 'https://smart-ex.jp/en/index.php',
  },
  {
    provider: 'JR East',
    label: 'JR East',
    pattern: /\bjr\s*east\b/i,
    buildUrl: () => 'https://www.jreast.co.jp/multi/en/',
  },
  {
    provider: 'JR West',
    label: 'JR West',
    pattern: /\bjr\s*west\b/i,
    buildUrl: () => 'https://www.westjr.co.jp/global/en/',
  },
  {
    provider: 'Trenitalia',
    label: 'Trenitalia',
    pattern: /\btrenitalia(?:\.com)?\b/i,
    buildUrl: () => 'https://www.trenitalia.com/en.html',
  },
  {
    provider: 'Italo',
    label: 'Italo',
    pattern: /\bitalo(?:treno)?(?:\.it)?\b/i,
    buildUrl: () => 'https://www.italotreno.it/en',
  },
  {
    provider: 'Eurostar',
    label: 'Eurostar',
    pattern: /\beurostar(?:\.com)?\b/i,
    buildUrl: () => 'https://www.eurostar.com/',
  },
  {
    provider: 'SNCF Connect',
    label: 'SNCF Connect',
    pattern: /\bsncf(?:\s*connect)?\b/i,
    buildUrl: () => 'https://www.sncf-connect.com/en-en/',
  },
  {
    provider: 'Deutsche Bahn',
    label: 'Deutsche Bahn',
    pattern: /\b(?:deutsche\s*bahn|bahn\.de)\b/i,
    buildUrl: () => 'https://int.bahn.de/en',
  },
  {
    provider: 'Renfe',
    label: 'Renfe',
    pattern: /\brenfe(?:\.com)?\b/i,
    buildUrl: () => 'https://www.renfe.com/es/en',
  },
  {
    provider: 'FlixBus',
    label: 'FlixBus',
    pattern: /\bflixbus(?:\.com)?\b/i,
    buildUrl: () => 'https://www.flixbus.com/',
  },
  {
    provider: 'Viator',
    label: 'Viator',
    pattern: /\bviator(?:\.com)?\b/i,
    buildUrl: (ctx) => {
      const q = encodeURIComponent(ctx.query || ctx.cityName || '');
      return q
        ? `https://www.viator.com/searchResults/all?text=${q}`
        : 'https://www.viator.com/';
    },
  },
  {
    provider: 'Civitatis',
    label: 'Civitatis',
    pattern: /\bcivitatis(?:\.com)?\b/i,
    buildUrl: () => 'https://www.civitatis.com/en/',
  },
  {
    provider: 'Agoda',
    label: 'Agoda',
    pattern: /\bagoda(?:\.com)?\b/i,
    buildUrl: (ctx) => {
      const q = encodeURIComponent(ctx.query || ctx.cityName || '');
      return q
        ? `https://www.agoda.com/search?textToSearch=${q}`
        : 'https://www.agoda.com/';
    },
  },
  {
    provider: 'Expedia',
    label: 'Expedia',
    pattern: /\bexpedia(?:\.com)?\b/i,
    buildUrl: () => 'https://www.expedia.com/',
  },
  {
    provider: 'Hotels.com',
    label: 'Hotels.com',
    pattern: /\bhotels\.com\b/i,
    buildUrl: () => 'https://www.hotels.com/',
  },
  {
    provider: 'Airbnb',
    label: 'Airbnb',
    pattern: /\bairbnb(?:\.com)?\b/i,
    buildUrl: (ctx) => {
      const q = encodeURIComponent(ctx.cityName || ctx.query || '');
      return q ? `https://www.airbnb.com/s/${q}/homes` : 'https://www.airbnb.com/';
    },
  },
  {
    provider: 'Naver Map',
    label: 'Naver Map',
    pattern: /\bnaver\s*map\b/i,
    buildUrl: () => 'https://map.naver.com/',
  },
  {
    provider: 'KakaoMap',
    label: 'KakaoMap',
    pattern: /\bkakao\s*map\b/i,
    buildUrl: () => 'https://map.kakao.com/',
  },
  {
    provider: 'Alipay',
    label: 'Alipay',
    pattern: /\balipay\b/i,
    buildUrl: () => 'https://global.alipay.com/',
  },
];

export const INLINE_LINKABLE_PATTERNS: Array<{
  pattern: RegExp;
  getUrl: (matchText: string) => string;
}> = [
  {
    pattern: /https?:\/\/[^\s<>()]+[^\s<>().,;:!?"')\]]/gi,
    getUrl: (m) => sanitizeHttpsUrl(m) || '',
  },
  {
    pattern: /\btrip\.com\b/gi,
    getUrl: () => 'https://www.trip.com/',
  },
  {
    pattern: /\b12306(?:\.cn)?\b/gi,
    getUrl: () => 'https://www.12306.cn/en/index.html',
  },
  {
    pattern: /\b(?:lets?korail(?:\.com)?|korail)\b/gi,
    getUrl: () => 'https://www.letskorail.com/',
  },
  {
    pattern: /\bklook(?:\.com)?\b/gi,
    getUrl: () => 'https://www.klook.com/',
  },
  {
    pattern: /\b12go(?:\.asia)?\b/gi,
    getUrl: () => 'https://12go.asia/en',
  },
  {
    pattern: /\bbooking\.com\b/gi,
    getUrl: () => 'https://www.booking.com/',
  },
  {
    pattern: /\bgoogle flights\b/gi,
    getUrl: () => 'https://www.google.com/travel/flights',
  },
  {
    pattern: /\bskyscanner(?:\.com)?\b/gi,
    getUrl: () => 'https://www.skyscanner.com/',
  },
  {
    pattern: /\bkayak(?:\.com)?\b/gi,
    getUrl: () => 'https://www.kayak.com/',
  },
  {
    pattern: /\bgetyourguide(?:\.com)?\b/gi,
    getUrl: () => 'https://www.getyourguide.com/',
  },
  {
    pattern: /\bviator(?:\.com)?\b/gi,
    getUrl: () => 'https://www.viator.com/',
  },
  {
    pattern: /\bcivitatis(?:\.com)?\b/gi,
    getUrl: () => 'https://www.civitatis.com/en/',
  },
  {
    pattern: /\brome2rio(?:\.com)?\b/gi,
    getUrl: () => 'https://www.rome2rio.com/',
  },
  {
    pattern: /\bomio(?:\.com)?\b/gi,
    getUrl: () => 'https://www.omio.com/',
  },
  {
    pattern: /\b(?:the)?trainline(?:\.com)?\b/gi,
    getUrl: () => 'https://www.thetrainline.com/',
  },
  {
    pattern: /\brail\s*europe(?:\.com)?\b/gi,
    getUrl: () => 'https://www.raileurope.com/',
  },
  {
    pattern: /\beurail(?:\.com)?\b/gi,
    getUrl: () => 'https://www.eurail.com/',
  },
  {
    pattern: /\bsmart-?ex(?:\.jp)?\b/gi,
    getUrl: () => 'https://smart-ex.jp/en/index.php',
  },
  {
    pattern: /\btrenitalia(?:\.com)?\b/gi,
    getUrl: () => 'https://www.trenitalia.com/en.html',
  },
  {
    pattern: /\bitalo(?:treno)?(?:\.it)?\b/gi,
    getUrl: () => 'https://www.italotreno.it/en',
  },
  {
    pattern: /\beurostar(?:\.com)?\b/gi,
    getUrl: () => 'https://www.eurostar.com/',
  },
  {
    pattern: /\bsncf(?:\s*connect)?\b/gi,
    getUrl: () => 'https://www.sncf-connect.com/en-en/',
  },
  {
    pattern: /\bdeutsche\s*bahn\b/gi,
    getUrl: () => 'https://int.bahn.de/en',
  },
  {
    pattern: /\brenfe(?:\.com)?\b/gi,
    getUrl: () => 'https://www.renfe.com/es/en',
  },
  {
    pattern: /\bflixbus(?:\.com)?\b/gi,
    getUrl: () => 'https://www.flixbus.com/',
  },
  {
    pattern: /\bagoda(?:\.com)?\b/gi,
    getUrl: () => 'https://www.agoda.com/',
  },
  {
    pattern: /\bexpedia(?:\.com)?\b/gi,
    getUrl: () => 'https://www.expedia.com/',
  },
  {
    pattern: /\bnaver\s*map\b/gi,
    getUrl: () => 'https://map.naver.com/',
  },
  {
    pattern: /\bkakao\s*map\b/gi,
    getUrl: () => 'https://map.kakao.com/',
  },
];

function extractExplicitDomainLinks(combinedText: string): BookingLink[] {
  const results: BookingLink[] = [];
  const urlOrDomainRe =
    /(?:https?:\/\/[^\s<>()]+[^\s<>().,;:!?"')\]]|\b(?:[a-z0-9-]+\.)+(?:com|cn|jp|kr|org|net|eu|uk|de|fr|it|es|asia)(?:\/[^\s<>().,;:!?"')\]]*)?\b)/gi;

  const matches = combinedText.match(urlOrDomainRe) || [];
  for (const raw of matches) {
    const safe = sanitizeHttpsUrl(raw);
    if (!safe) continue;
    try {
      const host = new URL(safe).hostname.replace(/^www\./, '');
      results.push({
        label: host,
        url: safe,
        provider: host,
      });
    } catch {
      // ignore invalid URL
    }
  }
  return results;
}

export function extractMentionedProviderLinks(
  texts: Array<string | undefined>,
  ctx: ProviderLinkContext
): BookingLink[] {
  const combined = texts.filter(Boolean).join(' ');
  if (!combined.trim()) return [];

  const found: BookingLink[] = [];
  const seenProviders = new Set<string>();
  const seenHosts = new Set<string>();

  for (const def of KNOWN_PROVIDERS) {
    if (def.pattern.test(combined) && !seenProviders.has(def.provider.toLowerCase())) {
      const url = def.buildUrl(ctx);
      seenProviders.add(def.provider.toLowerCase());
      try {
        seenHosts.add(new URL(url).hostname.replace(/^www\./, '').toLowerCase());
      } catch {
        // ignore
      }
      found.push({
        label: def.label,
        url,
        provider: def.provider,
      });
    }
  }

  for (const extra of extractExplicitDomainLinks(combined)) {
    const hostKey = (extra.provider || extra.label).toLowerCase();
    if (!seenHosts.has(hostKey)) {
      seenHosts.add(hostKey);
      found.push(extra);
    }
  }

  return found;
}

function dedupeLinks(links: BookingLink[]): BookingLink[] {
  const seenUrls = new Set<string>();
  const seenLabels = new Set<string>();
  const out: BookingLink[] = [];
  for (const link of links) {
    const normUrl = link.url.toLowerCase();
    const normLabel = link.label.toLowerCase();
    if (seenUrls.has(normUrl) || seenLabels.has(normLabel)) continue;
    seenUrls.add(normUrl);
    seenLabels.add(normLabel);
    out.push(link);
  }
  return out;
}

export function buildFlightLinks(params: {
  fromCity: string;
  fromCode?: string;
  toCity: string;
  toCode?: string;
  date?: string;
  mentionedTexts?: Array<string | undefined>;
}): BookingLink[] {
  const origin = (params.fromCode && params.fromCode.length === 3 ? params.fromCode : params.fromCity).trim();
  const dest = (params.toCode && params.toCode.length === 3 ? params.toCode : params.toCity).trim();
  const datePart = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? ` on ${params.date}` : '';

  const googleQuery = encodeURIComponent(`Flights from ${origin} to ${dest}${datePart}`);
  const googleFlightsUrl = `https://www.google.com/travel/flights?q=${googleQuery}`;

  const kayakDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? `/${params.date}` : '';
  const kayakUrl =
    params.fromCode && params.toCode && params.fromCode.length === 3 && params.toCode.length === 3
      ? `https://www.kayak.com/flights/${params.fromCode.toUpperCase()}-${params.toCode.toUpperCase()}${kayakDate}?sort=bestflight_a`
      : `https://www.kayak.com/flights?q=${encodeURIComponent(`${params.fromCity} to ${params.toCity}`)}`;

  const skyscannerUrl = `https://www.skyscanner.com/transport/flights/${encodeURIComponent(
    origin.toLowerCase().replace(/\s+/g, '-')
  )}/${encodeURIComponent(dest.toLowerCase().replace(/\s+/g, '-'))}/`;

  const base: BookingLink[] = [
    { label: 'Google Flights', url: googleFlightsUrl, provider: 'Google Flights' },
    { label: 'Kayak', url: kayakUrl, provider: 'Kayak' },
    { label: 'Skyscanner', url: skyscannerUrl, provider: 'Skyscanner' },
  ];

  const mentioned = extractMentionedProviderLinks(params.mentionedTexts || [], {
    type: 'flight',
    fromCity: params.fromCity,
    toCity: params.toCity,
  });

  return dedupeLinks([...base, ...mentioned]);
}

export function buildHotelLinks(params: {
  hotelName: string;
  cityName: string;
  checkIn?: string;
  checkOut?: string;
  officialUrl?: string;
  mentionedTexts?: Array<string | undefined>;
}): BookingLink[] {
  const links: BookingLink[] = [];
  const safeOfficial = sanitizeHttpsUrl(params.officialUrl);
  if (safeOfficial) {
    links.push({ label: 'Official Site', url: safeOfficial, provider: 'Official' });
  }

  const query = encodeURIComponent(`${params.hotelName} ${params.cityName}`);
  const bookingParams = new URLSearchParams({
    ss: `${params.hotelName}, ${params.cityName}`,
  });
  if (params.checkIn && /^\d{4}-\d{2}-\d{2}$/.test(params.checkIn)) {
    bookingParams.set('checkin', params.checkIn);
  }
  if (params.checkOut && /^\d{4}-\d{2}-\d{2}$/.test(params.checkOut)) {
    bookingParams.set('checkout', params.checkOut);
  }
  links.push({
    label: 'Booking.com',
    url: `https://www.booking.com/searchresults.html?${bookingParams.toString()}`,
    provider: 'Booking.com',
  });

  links.push({
    label: 'Google Hotels',
    url: `https://www.google.com/travel/hotels?q=${query}`,
    provider: 'Google Hotels',
  });

  const mentioned = extractMentionedProviderLinks(params.mentionedTexts || [], {
    type: 'hotel',
    cityName: params.cityName,
    query: `${params.hotelName} ${params.cityName}`,
  });

  return dedupeLinks([...links, ...mentioned]);
}

export function buildIntercityTransitLinks(params: {
  fromCity: string;
  toCity: string;
  officialTicketUrl?: string;
  operator?: string;
  recommendedMode?: string;
  mentionedTexts?: Array<string | undefined>;
}): BookingLink[] {
  const isFlight = /\bflight\b/i.test(params.recommendedMode || '');
  const links: BookingLink[] = [];
  const safeOfficial = sanitizeHttpsUrl(params.officialTicketUrl);
  if (safeOfficial) {
    const cleanOp = params.operator?.trim();
    const isGenericOp = !cleanOp || /^(various|multiple|any|airlines)$/i.test(cleanOp);
    const isTripDomain = /trip\.com/i.test(safeOfficial);
    links.push({
      label: isTripDomain
        ? isFlight
          ? 'Trip.com Flights'
          : 'Trip.com Trains'
        : isGenericOp
          ? isFlight
            ? 'Flight Booking'
            : 'Official Operator'
          : `${cleanOp} Tickets`,
      url: safeOfficial,
      provider: isTripDomain ? 'Trip.com' : 'Official',
    });
  }

  const mentioned = extractMentionedProviderLinks(params.mentionedTexts || [], {
    type: isFlight ? 'flight' : 'intercity',
    fromCity: params.fromCity,
    toCity: params.toCity,
    query: `${params.fromCity} to ${params.toCity}`,
  });
  links.push(...mentioned);

  const fromSlug = encodeURIComponent(params.fromCity.trim());
  const toSlug = encodeURIComponent(params.toCity.trim());
  links.push({
    label: 'Rome2Rio Route & Tickets',
    url: `https://www.rome2rio.com/s/${fromSlug}/${toSlug}`,
    provider: 'Rome2Rio',
  });

  if (isFlight) {
    links.push({
      label: 'Google Flights',
      url: `https://www.google.com/travel/flights?q=${encodeURIComponent(
        `Flights from ${params.fromCity} to ${params.toCity}`
      )}`,
      provider: 'Google Flights',
    });
    links.push({
      label: 'Trip.com Flights',
      url: 'https://www.trip.com/flights/',
      provider: 'Trip.com',
    });
  } else if (isAsiaRoute(params.fromCity, params.toCity)) {
    links.push({
      label: 'Trip.com Trains',
      url: isChinaRoute(params.fromCity, params.toCity)
        ? 'https://www.trip.com/trains/china/'
        : 'https://www.trip.com/trains/',
      provider: 'Trip.com',
    });
  } else {
    links.push({
      label: 'Omio Compare',
      url: `https://www.omio.com/search?q=${encodeURIComponent(`${params.fromCity} to ${params.toCity}`)}`,
      provider: 'Omio',
    });
  }

  return dedupeLinks(links);
}

export function buildLocalTransitLinks(params: {
  cityName: string;
  transitPassName: string;
  officialTransitUrl?: string;
  mentionedTexts?: Array<string | undefined>;
}): BookingLink[] {
  const links: BookingLink[] = [];
  const safeOfficial = sanitizeHttpsUrl(params.officialTransitUrl);
  if (safeOfficial) {
    links.push({ label: 'Official Transit Info', url: safeOfficial, provider: 'Official' });
  }

  const mentioned = extractMentionedProviderLinks(params.mentionedTexts || [], {
    type: 'local',
    cityName: params.cityName,
    query: `${params.cityName} ${params.transitPassName}`,
  });
  links.push(...mentioned);

  links.push({
    label: 'Transit Guide & Fares',
    url: `https://www.google.com/search?q=${encodeURIComponent(
      `${params.cityName} ${params.transitPassName} official transit tickets`
    )}`,
    provider: 'Search',
  });
  return dedupeLinks(links);
}

export function buildActivityLinks(params: {
  title: string;
  cityName: string;
  officialTicketUrl?: string;
  mentionedTexts?: Array<string | undefined>;
}): BookingLink[] {
  const links: BookingLink[] = [];
  const safeOfficial = sanitizeHttpsUrl(params.officialTicketUrl);
  if (safeOfficial) {
    links.push({ label: 'Official Tickets', url: safeOfficial, provider: 'Official' });
  }

  const mentioned = extractMentionedProviderLinks(params.mentionedTexts || [], {
    type: 'activity',
    cityName: params.cityName,
    query: `${params.title} ${params.cityName}`,
  });
  links.push(...mentioned);

  links.push({
    label: 'GetYourGuide',
    url: `https://www.getyourguide.com/s/?q=${encodeURIComponent(`${params.title} ${params.cityName}`)}`,
    provider: 'GetYourGuide',
  });
  return dedupeLinks(links);
}
