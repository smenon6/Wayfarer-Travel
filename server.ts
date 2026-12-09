import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { GenerateContentResponse } from '@google/genai';
import type {
  ActivityPick,
  CityPlan,
  FlightLeg,
  GroundingSource,
  HotelPick,
  IntercityTransitLeg,
  TripPlan,
  TripRequest,
} from './src/types/trip.ts';
import {
  addDaysIso,
  buildActivityLinks,
  buildFlightLinks,
  buildHotelLinks,
  buildIntercityTransitLinks,
  buildLocalTransitLinks,
  diffDaysIso,
  sanitizeHttpsUrl,
} from './src/lib/linkBuilders.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const tripPlanSchema = {
  type: Type.OBJECT,
  properties: {
    tripTitle: { type: Type.STRING },
    overviewSummary: { type: Type.STRING },
    routeOptimizationNote: { type: Type.STRING },
    idealRecommendedTotalDays: { type: Type.STRING },
    idealTripLengthNote: { type: Type.STRING },
    timingAssessment: {
      type: Type.OBJECT,
      properties: {
        userTimingLabel: { type: Type.STRING },
        verdict: {
          type: Type.STRING,
          description:
            'Must be exactly one of: "Ideal Time", "Good Shoulder Season", "Mixed Conditions", "Off-Peak / Challenging"',
        },
        verdictReason: { type: Type.STRING },
        bestTimeOverall: { type: Type.STRING },
        bestTimeDetails: { type: Type.STRING },
      },
      required: [
        'userTimingLabel',
        'verdict',
        'verdictReason',
        'bestTimeOverall',
        'bestTimeDetails',
      ],
    },
    budgetEstimate: {
      type: Type.OBJECT,
      properties: {
        currency: { type: Type.STRING },
        perPersonMidRangeTotal: { type: Type.STRING },
        flightsEstimate: { type: Type.STRING },
        hotelsEstimatePerNight: { type: Type.STRING },
        transitEstimate: { type: Type.STRING },
        activitiesAndFoodEstimate: { type: Type.STRING },
        budgetNote: { type: Type.STRING },
      },
      required: [
        'currency',
        'perPersonMidRangeTotal',
        'flightsEstimate',
        'hotelsEstimatePerNight',
        'transitEstimate',
        'activitiesAndFoodEstimate',
        'budgetNote',
      ],
    },
    flights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          legLabel: { type: Type.STRING },
          fromCity: { type: Type.STRING },
          fromAirportCode: { type: Type.STRING },
          toCity: { type: Type.STRING },
          toAirportCode: { type: Type.STRING },
          suggestedDate: { type: Type.STRING },
          typicalAirlines: { type: Type.ARRAY, items: { type: Type.STRING } },
          typicalPriceRange: { type: Type.STRING },
          bookingTip: { type: Type.STRING },
        },
        required: [
          'legLabel',
          'fromCity',
          'fromAirportCode',
          'toCity',
          'toAirportCode',
          'suggestedDate',
          'typicalAirlines',
          'typicalPriceRange',
          'bookingTip',
        ],
      },
    },
    cities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          cityName: { type: Type.STRING },
          country: { type: Type.STRING },
          airportCode: { type: Type.STRING },
          stayRecommendation: {
            type: Type.OBJECT,
            properties: {
              recommendedDays: { type: Type.INTEGER },
              recommendedRange: { type: Type.STRING },
              isDayTrip: { type: Type.BOOLEAN },
              dayTripFromCity: { type: Type.STRING },
              travelAgentView: { type: Type.STRING },
              influencerConsensus: { type: Type.STRING },
              bestNeighborhoods: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'recommendedDays',
              'recommendedRange',
              'travelAgentView',
              'influencerConsensus',
              'bestNeighborhoods',
            ],
          },
          seasonalNote: { type: Type.STRING },
          practicalityFlag: {
            type: Type.OBJECT,
            description:
              'Evaluate whether including this stop actually makes practical sense given (1) total nights available, (2) fit with the other listed cities, (3) match with traveler interests/activities, and (4) ease and cost of getting there compared to the average transit cost/time on this trip.',
            properties: {
              flagged: {
                type: Type.BOOLEAN,
                description:
                  'MUST be true whenever this city is a geographic outlier, disproportionately slow or expensive to reach compared to the other stops, crowds the trip length, or poorly matches the traveler’s stated interests.',
              },
              reason: {
                type: Type.STRING,
                description:
                  'When flagged is true, 1-2 concrete sentences explaining why it does not make practical sense (citing transit cost/duration vs. the rest of the trip, cramped nights, or activity mismatch). Empty string if flagged is false.',
              },
              suggestion: {
                type: Type.STRING,
                description:
                  'When flagged is true, 1 crisp actionable alternative (e.g. skip for a separate trip and reallocate nights, or swap to a closer nearby stop). Empty string if flagged is false.',
              },
            },
            required: ['flagged', 'reason', 'suggestion'],
          },
          hotels: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                neighborhood: { type: Type.STRING },
                pricePerNight: { type: Type.STRING },
                tierLabel: { type: Type.STRING },
                socialBuzzSource: { type: Type.STRING },
                whyPopular: { type: Type.STRING },
                officialOrReferenceUrl: { type: Type.STRING },
              },
              required: [
                'name',
                'neighborhood',
                'pricePerNight',
                'tierLabel',
                'whyPopular',
              ],
            },
          },
          localTransportation: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              airportTransfer: { type: Type.STRING },
              transitPassName: { type: Type.STRING },
              estimatedDailyTransitCost: { type: Type.STRING },
              ticketNeeded: { type: Type.BOOLEAN },
              ticketAdvice: { type: Type.STRING },
              officialTransitUrl: { type: Type.STRING },
            },
            required: [
              'summary',
              'airportTransfer',
              'transitPassName',
              'estimatedDailyTransitCost',
              'ticketNeeded',
              'ticketAdvice',
            ],
          },
          activities: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                category: { type: Type.STRING },
                duration: { type: Type.STRING },
                estimatedCost: { type: Type.STRING },
                whyRecommended: { type: Type.STRING },
                bookingAdvice: { type: Type.STRING },
                officialTicketUrl: { type: Type.STRING },
              },
              required: [
                'title',
                'category',
                'duration',
                'estimatedCost',
                'whyRecommended',
                'bookingAdvice',
              ],
            },
          },
        },
        required: [
          'cityName',
          'country',
          'airportCode',
          'stayRecommendation',
          'practicalityFlag',
          'seasonalNote',
          'hotels',
          'localTransportation',
          'activities',
        ],
      },
    },
    intercityTransit: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          fromCity: { type: Type.STRING },
          toCity: { type: Type.STRING },
          recommendedMode: { type: Type.STRING },
          operator: { type: Type.STRING },
          duration: { type: Type.STRING },
          estimatedCost: { type: Type.STRING },
          ticketRequiredInAdvance: { type: Type.BOOLEAN },
          bookingTip: { type: Type.STRING },
          officialTicketUrl: { type: Type.STRING },
        },
        required: [
          'fromCity',
          'toCity',
          'recommendedMode',
          'operator',
          'duration',
          'estimatedCost',
          'ticketRequiredInAdvance',
          'bookingTip',
        ],
      },
    },
  },
  required: [
    'tripTitle',
    'overviewSummary',
    'routeOptimizationNote',
    'idealRecommendedTotalDays',
    'idealTripLengthNote',
    'timingAssessment',
    'budgetEstimate',
    'flights',
    'cities',
    'intercityTransit',
  ],
};

function getHardNightLimit(req: TripRequest): number | undefined {
  if (req.dateMode === 'exact' && req.startDate && req.endDate) {
    const exactNights = diffDaysIso(req.startDate, req.endDate);
    return exactNights > 0 ? exactNights : undefined;
  }
  if (typeof req.flexibleTotalDays === 'number' && req.flexibleTotalDays > 0) {
    return Math.round(req.flexibleTotalDays);
  }
  return undefined;
}

function buildPrompt(req: TripRequest): string {
  const isPreferredOrder = req.cityOrderMode === 'preferred';
  const destinationsList = req.destinations
    .map((d, i) => (isPreferredOrder ? `${i + 1}. ${d}` : `- ${d}`))
    .join('\n');
  const hardLimitNights = getHardNightLimit(req);

  let timingInstruction = '';
  if (req.dateMode === 'exact' && req.startDate && req.endDate && hardLimitNights) {
    timingInstruction = `Exact travel dates: ${req.startDate} to ${req.endDate} (HARD STOP: ${hardLimitNights} nights MAXIMUM total). Allocate recommendedDays across all cities so the sum is strictly <= ${hardLimitNights} nights (ideally matching ${hardLimitNights} nights total, with any day trips counting as 0 nights).`;
  } else if (hardLimitNights) {
    timingInstruction = `Target season: ${req.flexibleMonth || 'Upcoming season'}. HARD STOP: The traveler specified a maximum trip length of ${hardLimitNights} nights/days total. The sum of recommendedDays across ALL cities MUST be strictly <= ${hardLimitNights} (ideally matching ${hardLimitNights} nights, with day trips counting as 0 nights). NEVER exceed ${hardLimitNights} total nights.`;
  } else {
    timingInstruction = `Flexible timing: ${req.flexibleMonth || 'Upcoming season'}. Recommend the ideal total duration by summing realistic per-city stays (counting day trips as 0 nights).`;
  }

  const returnTarget = req.returnCity?.trim() || req.originCity;
  const manyCities = req.destinations.length > 6;
  const activityCountInstruction = manyCities ? '3-4' : '5';
  const hotelCountInstruction = manyCities ? '2-3' : '3';

  const routingRule = isPreferredOrder
    ? `1. STRICT PREFERRED ORDER (USER-SPECIFIED): The traveler explicitly chose the exact stop sequence above (1 through ${req.destinations.length}). You MUST keep the cities array in this EXACT order without reordering any stop:
   - Start from ${req.originCity} to Stop 1 (${req.destinations[0]}), travel sequentially from Stop 1 -> Stop 2 -> ... -> Stop ${req.destinations.length} (${req.destinations[req.destinations.length - 1]}), and finish with the return flight back to ${returnTarget}.
   - Between each consecutive pair, choose the most practical and affordable transit option (high-speed rail, bus, ferry, or short regional flight).
   - Explain in routeOptimizationNote that the itinerary follows the traveler's chosen stop order and summarizes the best way to link each leg affordably.`
    : `1. CHEAPEST ROUND-TRIP ROUTE & COUNTRY CLUSTERING (HIGHEST PRIORITY): Do NOT simply repeat the order the user typed the cities unless it already yields the cheapest round-trip. Find the route order across ALL ${req.destinations.length} cities that gives the traveler the LOWEST TOTAL ROUND-TRIP TRANSPORTATION COST from ${req.originCity} and back to ${returnTarget}:
   - MINIMIZE TOTAL AIRFARE + INTERCITY TRANSIT COST: Pick the international entry hub and exit hub that yield the cheapest combined outbound/return airfares from ${req.originCity} to ${returnTarget}, and link cities in between via inexpensive domestic high-speed rail, ferries, or coaches instead of costly extra flights.
   - NEVER BACKTRACK OR RE-ENTER A COUNTRY (STRICT): Visit all cities in the same country/region consecutively before crossing an international border! NEVER leave Country A to visit Country B and then return to Country A (e.g., NEVER China -> South Korea -> China, Japan -> Korea -> Japan, or Italy -> France -> Italy).
   - Compare loop/line directions (including reversing the route) and pick whichever produces the cheapest overall round-trip across all listed cities.
   - Output the cities array strictly in this cheapest, non-backtracking visit order, and explain in routeOptimizationNote why this order minimizes round-trip flight and intercity transit costs.`;

  return `Plan the most practical, seamless, and well-paced multi-city trip for a traveler.

Origin / Departure Location: ${req.originCity}
Return Destination Location: ${returnTarget}
${
  isPreferredOrder
    ? 'Preferred Destination Sequence (KEEP THIS EXACT ORDER):'
    : 'Requested Destination Cities (find the cheapest round-trip order covering ALL of these):'
}
${destinationsList}
Timing: ${timingInstruction}
Traveler Interests: ${req.interests?.trim() || 'Balanced mix of iconic sights, great local food, walkable neighborhoods, culture, and popular day experiences.'}

CRITICAL ROUTING, QUALITY & PRICING RULES:
${routingRule}
2. MID-RANGE SWEET SPOT ONLY: Do NOT suggest ultra-luxury $700+/night hotels, private jets, or VIP $400+ private tours. Do NOT suggest bare-bones dorm hostels or sketchy budget hacks either. Choose the average, most popular, well-reviewed 3.5 to 4-star choices (~$130–$280/night depending on the city) and popular mainstream activities that travel agents and online travel communities consistently recommend.
3. TIMING ADVICE: Tell the traveler clearly whether their chosen dates/month are the best time to go, a good shoulder season, mixed, or challenging (weather, crowds, major local holidays/closures), and state the overall best months to visit these cities.
4. DAY TRIPS VS. OVERNIGHT STAYS & HARD NIGHT CAP:
   - DAY TRIPS (0 NIGHTS): If any listed city does NOT make sense to spend a night in and is much smarter as a day trip from a nearby base hub in the itinerary (for example: Versailles from Paris, Pisa or Siena from Florence, Nara from Kyoto/Osaka, Kamakura or Nikko from Tokyo, Bruges from Brussels, Toledo/Segovia from Madrid, Macau from Hong Kong), keep it in the cities list in route order, set stayRecommendation.isDayTrip = true, stayRecommendation.dayTripFromCity = "<Base Hub City>", stayRecommendation.recommendedDays = 0, and leave hotels = [] (no hotel check-in needed). Still provide full round-trip transit and activities for that day trip!
   - HARD DURATION STOP${hardLimitNights ? ` (${hardLimitNights} NIGHTS MAX)` : ''}: ${
    hardLimitNights
      ? `The total sum of stayRecommendation.recommendedDays across ALL cities MUST be <= ${hardLimitNights} nights (strict hard stop — NEVER exceed ${hardLimitNights}). Use day trips (0 nights) or trim shorter stops as needed so the trip fits inside ${hardLimitNights} nights.`
      : 'Recommend realistic nights per overnight stop while using 0-night day trips wherever moving hotels is unnecessary.'
  }
   - STILL INCLUDE IDEAL RECOMMENDED DAYS FOR THE FULL TRIP: Always populate idealRecommendedTotalDays (e.g., "9–11 days") and idealTripLengthNote (1–2 sentences explaining what travel agents and online creators consider the ideal total trip length to experience all listed cities comfortably, even if the current itinerary is fitted to a shorter hard cap).
   - For EVERY city, explain concisely (1–2 sentences) in travelAgentView and influencerConsensus why that overnight duration or day-trip approach is recommended.
5. FLIGHTS (OUTBOUND, INTERCITY IF NEEDED, AND RETURN): Strictly follow the final cities order:
   - First flight leg MUST be the outbound flight from ${req.originCity} to the FIRST overnight hub in your cities list.
   - Include mid-trip flights ONLY between consecutive cities that cannot be easily linked by high-speed rail, ferry, or coach.
   - Final flight leg MUST be the return flight from the LAST overnight hub back to ${returnTarget}. Include accurate 3-letter IATA airport codes.
6. PLACES TO STAY (SOCIAL MEDIA, INFLUENCER & TRAVELER FAVORITES): For each OVERNIGHT city (recommendedDays >= 1), provide ${hotelCountInstruction} real, popular mid-range or trending value places to stay based on what social media creators (TikTok, YouTube, Instagram, Xiaohongshu) and online travel communities actually recommend — not generic corporate chain filler!
   - Include authentic viral/local overnight experiences alongside beloved central 3.5–4 star boutique hotels whenever popular on social media (for example: in Shanghai include a famous affordable 24-hour luxury spa/bathhouse stay like Shuiguo, New Star, or Qushui Lanting alongside popular boutique hotels; in Seoul include trending Hongdae/Myeongdong boutique stays, a modern hanok stay, or an overnight jjimjilbang; in Tokyo/Osaka include viral design hotels or Dormy Inn onsen stays).
   - Put a crisp platform/buzz label in socialBuzzSource (e.g., "Viral on TikTok & Xiaohongshu", "YouTube Creator Favorite", "Reddit r/travel Top Pick") and explain in whyPopular what travelers online love about it (value, location, amenities).
   - For DAY TRIP cities (isDayTrip = true, recommendedDays = 0), set hotels to an empty array []. Include official URLs only if confident they are real.
7. TRANSPORTATION & BOOKING LINKS:
   - Intercity Transit: For each consecutive pair of cities in your FINAL cities order (city[0] -> city[1], city[1] -> city[2], etc.), specify the exact recommended mode (high-speed rail, ferry, coach, or regional flight), operator name, realistic duration, cost, whether advance tickets are needed, and ALWAYS put the recommended official or primary booking website URL (e.g., https://www.trip.com/trains/china/, https://www.12306.cn/en/index.html, https://www.letskorail.com/, https://www.trenitalia.com/en.html, https://www.thetrainline.com/, https://www.eurostar.com/) in officialTicketUrl whenever you recommend a booking website.
   - Local City Transit: How to get from the airport/station into town, which local transit card/pass to get (e.g., Suica, T-money, Navigo, Oyster, Alipay Metro), daily cost, whether advance tickets are needed, and official transit website URL if known.
8. ACTIVITIES: Provide ${activityCountInstruction} popular, well-rated, mid-range or free activities per city matching the traveler's interests. Mention realistic ticket costs and advance booking windows, plus official attraction ticket URLs when known.
9. CITY PRACTICALITY CHECK & FLAGGING (ALWAYS INCLUDE ALL CITIES, BUT FLAG BAD FITS):
   - Always include EVERY city the user listed so they can still view the full itinerary they asked for.
   - Be brutally honest like a seasoned travel agent! For EACH city, evaluate ALL FOUR factors:
     (a) Total nights available (${hardLimitNights ? `${hardLimitNights} nights` : 'the trip window'}) vs. how rushed the stop becomes,
     (b) Geographic and thematic fit with the other listed cities,
     (c) Alignment with the traveler's stated interests/activities (${req.interests?.trim() || 'balanced sightseeing & food'}),
     (d) Intercity transit ease and cost compared to the rest of the trip — if reaching a city requires a long-haul/expensive flight or slow detour that costs dramatically more or takes far longer than the average transit between the other cities, FLAG IT.
   - Set practicalityFlag.flagged = true whenever a city fails one or more of these checks (for example: flying across continents for 1–2 nights, adding a pricey distant detour to an otherwise tight rail trip, or shoehorning a stop that does not match their preferred activities when nights are tight). Give a specific reason and concrete suggestion. Only set flagged = false when the city genuinely fits well.
10. Ensure every URL you include is a real, valid, official HTTPS URL (never invent fake URLs).${
    manyCities
      ? ' Keep every text description brief (1 crisp sentence) so all cities fit cleanly.'
      : ''
  }`;
}

function extractGroundingSources(response: GenerateContentResponse): GroundingSource[] {
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];
  for (const chunk of chunks) {
    const uri = sanitizeHttpsUrl(chunk?.web?.uri);
    const title = chunk?.web?.title?.trim();
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        title: title || new URL(uri).hostname.replace(/^www\./, ''),
        url: uri,
      });
    }
  }
  return sources.slice(0, 12);
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = /429|500|502|503|504|UNAVAILABLE|RESOURCE_EXHAUSTED/i.test(msg);
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 800 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function parseJsonSafely(text: string | undefined): Record<string, unknown> {
  if (!text) {
    throw new Error('Empty response received from AI model.');
  }
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as Record<string, unknown>;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function hasCountryZigZag(rawCities: unknown): boolean {
  if (!Array.isArray(rawCities) || rawCities.length < 3) return false;
  const seen = new Set<string>();
  let prevCountry = '';
  for (const item of rawCities) {
    const countryRaw =
      typeof item === 'object' && item !== null && 'country' in item
        ? String((item as { country?: unknown }).country || '')
        : '';
    const norm = countryRaw.trim().toLowerCase();
    if (!norm) continue;
    if (norm !== prevCountry) {
      if (seen.has(norm)) {
        return true;
      }
      seen.add(norm);
      prevCountry = norm;
    }
  }
  return false;
}

async function repairZigZagIfNeeded(
  ai: GoogleGenAI,
  originalPrompt: string,
  rawPlan: Record<string, unknown>,
  systemInstruction: string
): Promise<Record<string, unknown>> {
  if (!hasCountryZigZag(rawPlan.cities)) {
    return rawPlan;
  }

  const badOrder = Array.isArray(rawPlan.cities)
    ? (rawPlan.cities as Array<{ cityName?: string; country?: string }>)
        .map((c) => `${c.cityName} (${c.country})`)
        .join(' -> ')
    : '';

  const repairPrompt = `${originalPrompt}

IMPORTANT CORRECTION NEEDED:
Your previous city order was: ${badOrder}
That route leaves a country and returns to the same country later, which causes expensive backtracking and unnecessary international flights.
You MUST re-sequence the cities so that ALL cities in the same country are visited consecutively in one clean geographic line, minimizing intercity transportation cost (use domestic rail/ferry between same-country cities before crossing the international border once).
Update flights, cities, intercityTransit, budgetEstimate, and routeOptimizationNote so everything matches the new non-backtracking order.`;

  try {
    const repairedResp = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: repairPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: tripPlanSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      20000,
      'Route cluster repair'
    );
    const repaired = parseJsonSafely(repairedResp.text);
    if (!hasCountryZigZag(repaired.cities)) {
      return repaired;
    }
  } catch {
    // Keep original if repair fails
  }
  return rawPlan;
}

async function generateGroundedTripJson(
  ai: GoogleGenAI,
  prompt: string,
  cityOrderMode: 'cheapest' | 'preferred',
  cityCount: number
): Promise<{ rawPlan: Record<string, unknown>; groundingSources: GroundingSource[] }> {
  const isPreferredOrder = cityOrderMode === 'preferred';
  const searchTimeout = cityCount > 5 ? 16000 : 12000;
  const standardTimeout = cityCount > 5 ? 20000 : 15000;
  const liteTimeout = cityCount > 5 ? 45000 : 25000;

  const systemInstruction = isPreferredOrder
    ? 'You are an experienced, candid independent travel advisor who synthesizes official transit/attraction facts, travel agent pacing standards, and real online traveler consensus. Keep each text field concise, specific, and practical (1-2 sentences). Strictly keep the traveler’s exact city stop order without reordering any stop. Never hesitate to set practicalityFlag.flagged = true when a requested city makes poor sense due to tight nights, mismatched activities, or disproportionate transit time/cost compared to the rest of the trip. Output strictly valid JSON matching the requested schema.'
    : 'You are an experienced, candid independent travel advisor who synthesizes official transit/attraction facts, travel agent pacing standards, and real online traveler consensus. Keep each text field concise, specific, and practical (1-2 sentences). Always sequence cities to produce the cheapest overall round-trip across all listed cities by clustering countries and avoiding backtracking. Never hesitate to set practicalityFlag.flagged = true when a requested city makes poor sense due to tight nights, mismatched activities, or disproportionate transit time/cost compared to the rest of the trip. Output strictly valid JSON matching the requested schema.';

  const finalizePlan = async (parsed: Record<string, unknown>) => {
    if (isPreferredOrder) return parsed;
    return repairZigZagIfNeeded(ai, prompt, parsed, systemInstruction);
  };

  // 1. Fast single-attempt Search Grounding + JSON on gemini-4-hydrogen
  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
          responseMimeType: 'application/json',
          responseSchema: tripPlanSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      searchTimeout,
      'Search grounded trip generation'
    );
    const rawPlan = await finalizePlan(parseJsonSafely(response.text));
    const groundingSources = extractGroundingSources(response);
    return { rawPlan, groundingSources };
  } catch (primaryErr) {
    const errMsg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
    if (/API_KEY_INVALID|PERMISSION_DENIED|GEMINI_API_KEY/i.test(errMsg)) {
      throw primaryErr;
    }
  }

  // 2. Fast single-attempt standard JSON on gemini-4-hydrogen
  try {
    const resp = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: tripPlanSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      standardTimeout,
      'Gemini 4 Hydrogen trip generation'
    );
    const rawPlan = await finalizePlan(parseJsonSafely(resp.text));
    return { rawPlan, groundingSources: [] };
  } catch (secondErr) {
    const errMsg = secondErr instanceof Error ? secondErr.message : String(secondErr);
    if (/API_KEY_INVALID|PERMISSION_DENIED|GEMINI_API_KEY/i.test(errMsg)) {
      throw secondErr;
    }
  }

  // 3. Resilient fallback to gemini-3.1-flash-lite with LOW thinking
  const liteResp = await withTimeout(
    callWithRetry(
      () =>
        ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: tripPlanSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      1
    ),
    liteTimeout,
    'Flash Lite trip generation'
  );
  const rawPlan = await finalizePlan(parseJsonSafely(liteResp.text));
  return { rawPlan, groundingSources: [] };
}

function enrichTripPlan(
  raw: Record<string, unknown>,
  req: TripRequest,
  groundingSources: GroundingSource[]
): TripPlan {
  const rawCities = Array.isArray(raw.cities) ? (raw.cities as CityPlan[]) : [];
  const hardLimitNights = getHardNightLimit(req);

  // Normalize raw day counts (supporting 0-night day trips)
  const normalizedDayStates = rawCities.map((city) => {
    const rawDays = city.stayRecommendation?.recommendedDays;
    const explicitDayTrip =
      Boolean(city.stayRecommendation?.isDayTrip) ||
      (typeof rawDays === 'number' && rawDays === 0);
    return {
      isDayTrip: explicitDayTrip,
      dayTripFromCity: city.stayRecommendation?.dayTripFromCity?.trim() || undefined,
      days: explicitDayTrip ? 0 : Math.max(1, Number(rawDays) || 3),
    };
  });

  // Enforce hard trip duration cap deterministically so total nights NEVER exceeds user's hard stop
  if (hardLimitNights !== undefined) {
    let totalNights = normalizedDayStates.reduce((sum, s) => sum + s.days, 0);
    while (totalNights > hardLimitNights) {
      let maxIdx = -1;
      let maxDays = 1;
      for (let i = 0; i < normalizedDayStates.length; i++) {
        if (normalizedDayStates[i].days > maxDays) {
          maxDays = normalizedDayStates[i].days;
          maxIdx = i;
        }
      }
      if (maxIdx !== -1) {
        normalizedDayStates[maxIdx].days -= 1;
        totalNights -= 1;
      } else {
        // Every overnight city is at 1 night; convert a non-first 1-night stop into a 0-night day trip
        let convertIdx = -1;
        for (let i = normalizedDayStates.length - 1; i >= 0; i--) {
          if (normalizedDayStates[i].days === 1 && i !== 0) {
            convertIdx = i;
            break;
          }
        }
        if (convertIdx === -1) {
          convertIdx = normalizedDayStates.findIndex((s) => s.days === 1);
        }
        if (convertIdx === -1) break;
        const baseCity =
          rawCities.find((_, i) => i !== convertIdx && normalizedDayStates[i].days >= 1)
            ?.cityName || rawCities[0]?.cityName;
        normalizedDayStates[convertIdx].days = 0;
        normalizedDayStates[convertIdx].isDayTrip = true;
        normalizedDayStates[convertIdx].dayTripFromCity =
          normalizedDayStates[convertIdx].dayTripFromCity || baseCity;
        totalNights -= 1;
      }
    }
  }

  let cursorDate =
    req.dateMode === 'exact' && req.startDate && /^\d{4}-\d{2}-\d{2}$/.test(req.startDate)
      ? req.startDate
      : undefined;

  const cities: CityPlan[] = rawCities.map((city, idx) => {
    const state = normalizedDayStates[idx];
    const days = state.days;
    const isDayTrip = state.isDayTrip || days === 0;
    const checkInDate = !isDayTrip ? cursorDate : undefined;
    const checkOutDate = !isDayTrip && cursorDate ? addDaysIso(cursorDate, days) : undefined;
    if (checkOutDate) {
      cursorDate = checkOutDate;
    }

    const hotels: HotelPick[] = isDayTrip
      ? []
      : (Array.isArray(city.hotels) ? city.hotels : []).map((h) => ({
          name: h.name,
          neighborhood: h.neighborhood,
          pricePerNight: h.pricePerNight,
          tierLabel: h.tierLabel,
          socialBuzzSource: h.socialBuzzSource?.trim() || undefined,
          whyPopular: h.whyPopular,
          officialOrReferenceUrl: sanitizeHttpsUrl(h.officialOrReferenceUrl),
          bookingLinks: buildHotelLinks({
            hotelName: h.name,
            cityName: city.cityName,
            checkIn: checkInDate,
            checkOut: checkOutDate,
            officialUrl: h.officialOrReferenceUrl,
            mentionedTexts: [h.whyPopular, h.tierLabel, h.socialBuzzSource],
          }),
        }));

    const localTransit = city.localTransportation;
    const activities: ActivityPick[] = (Array.isArray(city.activities) ? city.activities : []).map(
      (act) => ({
        title: act.title,
        category: act.category,
        duration: act.duration,
        estimatedCost: act.estimatedCost,
        whyRecommended: act.whyRecommended,
        bookingAdvice: act.bookingAdvice,
        officialTicketUrl: sanitizeHttpsUrl(act.officialTicketUrl),
        bookingLinks: buildActivityLinks({
          title: act.title,
          cityName: city.cityName,
          officialTicketUrl: act.officialTicketUrl,
          mentionedTexts: [act.bookingAdvice, act.whyRecommended],
        }),
      })
    );

    return {
      cityName: city.cityName,
      country: city.country,
      airportCode: city.airportCode,
      stayRecommendation: {
        recommendedDays: days,
        recommendedRange: isDayTrip
          ? 'Day trip (0 nights)'
          : city.stayRecommendation?.recommendedRange || `${days} nights`,
        isDayTrip,
        dayTripFromCity: isDayTrip ? state.dayTripFromCity : undefined,
        checkInDate,
        checkOutDate,
        travelAgentView: city.stayRecommendation?.travelAgentView || '',
        influencerConsensus: city.stayRecommendation?.influencerConsensus || '',
        bestNeighborhoods: Array.isArray(city.stayRecommendation?.bestNeighborhoods)
          ? city.stayRecommendation.bestNeighborhoods
          : [],
      },
      practicalityFlag:
        city.practicalityFlag?.flagged && city.practicalityFlag.reason?.trim()
          ? {
              flagged: true,
              reason: city.practicalityFlag.reason.trim(),
              suggestion: city.practicalityFlag.suggestion?.trim() || '',
            }
          : undefined,
      seasonalNote: city.seasonalNote || '',
      hotels,
      localTransportation: {
        summary: localTransit?.summary || '',
        airportTransfer: localTransit?.airportTransfer || '',
        transitPassName: localTransit?.transitPassName || 'Local Metro & Bus Pass',
        estimatedDailyTransitCost: localTransit?.estimatedDailyTransitCost || '$5 – $12 / day',
        ticketNeeded: Boolean(localTransit?.ticketNeeded),
        ticketAdvice: localTransit?.ticketAdvice || '',
        officialTransitUrl: sanitizeHttpsUrl(localTransit?.officialTransitUrl),
        transitLinks: buildLocalTransitLinks({
          cityName: city.cityName,
          transitPassName: localTransit?.transitPassName || 'transit pass',
          officialTransitUrl: localTransit?.officialTransitUrl,
          mentionedTexts: [
            localTransit?.summary,
            localTransit?.airportTransfer,
            localTransit?.ticketAdvice,
          ],
        }),
      },
      activities,
    };
  });

  const rawFlights = Array.isArray(raw.flights) ? (raw.flights as FlightLeg[]) : [];
  const flights: FlightLeg[] = rawFlights.map((leg, idx) => {
    let resolvedDate = leg.suggestedDate;
    if (req.dateMode === 'exact' && req.startDate) {
      if (idx === 0) resolvedDate = req.startDate;
      if (idx === rawFlights.length - 1 && req.endDate) resolvedDate = req.endDate;
    }
    return {
      legLabel: leg.legLabel,
      fromCity: leg.fromCity,
      fromAirportCode: leg.fromAirportCode,
      toCity: leg.toCity,
      toAirportCode: leg.toAirportCode,
      suggestedDate: resolvedDate,
      typicalAirlines: Array.isArray(leg.typicalAirlines) ? leg.typicalAirlines : [],
      typicalPriceRange: leg.typicalPriceRange,
      bookingTip: leg.bookingTip,
      directLinks: buildFlightLinks({
        fromCity: leg.fromCity,
        fromCode: leg.fromAirportCode,
        toCity: leg.toCity,
        toCode: leg.toAirportCode,
        date: resolvedDate,
        mentionedTexts: [leg.bookingTip],
      }),
    };
  });

  const rawIntercity = Array.isArray(raw.intercityTransit)
    ? (raw.intercityTransit as IntercityTransitLeg[])
    : [];
  const intercityTransit: IntercityTransitLeg[] = rawIntercity.map((leg) => ({
    fromCity: leg.fromCity,
    toCity: leg.toCity,
    recommendedMode: leg.recommendedMode,
    operator: leg.operator,
    duration: leg.duration,
    estimatedCost: leg.estimatedCost,
    ticketRequiredInAdvance: Boolean(leg.ticketRequiredInAdvance),
    bookingTip: leg.bookingTip,
    officialTicketUrl: sanitizeHttpsUrl(leg.officialTicketUrl),
    ticketPurchaseLinks: buildIntercityTransitLinks({
      fromCity: leg.fromCity,
      toCity: leg.toCity,
      officialTicketUrl: leg.officialTicketUrl,
      operator: leg.operator,
      recommendedMode: leg.recommendedMode,
      mentionedTexts: [leg.bookingTip, leg.operator, leg.recommendedMode],
    }),
  }));

  return {
    id: `trip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    request: req,
    tripTitle: String(raw.tripTitle || req.destinations.join(' & ')),
    overviewSummary: String(raw.overviewSummary || ''),
    routeOptimizationNote: raw.routeOptimizationNote
      ? String(raw.routeOptimizationNote)
      : undefined,
    maxTotalNights: hardLimitNights,
    idealRecommendedTotalDays: raw.idealRecommendedTotalDays
      ? String(raw.idealRecommendedTotalDays)
      : undefined,
    idealTripLengthNote: raw.idealTripLengthNote ? String(raw.idealTripLengthNote) : undefined,
    timingAssessment: raw.timingAssessment as TripPlan['timingAssessment'],
    budgetEstimate: raw.budgetEstimate as TripPlan['budgetEstimate'],
    flights,
    cities,
    intercityTransit,
    groundingSources,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/plan-trip', async (req, res) => {
    try {
      const body = req.body as Partial<TripRequest>;
      const originCity = typeof body.originCity === 'string' ? body.originCity.trim() : '';
      const destinations = Array.isArray(body.destinations)
        ? body.destinations.map((d) => String(d).trim()).filter(Boolean)
        : [];

      if (!originCity) {
        res.status(400).json({ error: 'Please enter a departure city or airport.' });
        return;
      }
      if (destinations.length === 0 || destinations.length > 15) {
        res.status(400).json({ error: 'Please enter between 1 and 15 destination cities.' });
        return;
      }

      const cityOrderMode: 'cheapest' | 'preferred' =
        body.cityOrderMode === 'preferred' ? 'preferred' : 'cheapest';

      const tripRequest: TripRequest = {
        originCity,
        returnCity:
          typeof body.returnCity === 'string' && body.returnCity.trim()
            ? body.returnCity.trim()
            : undefined,
        destinations,
        cityOrderMode,
        dateMode: body.dateMode === 'exact' ? 'exact' : 'flexible',
        startDate: body.startDate?.trim() || undefined,
        endDate: body.endDate?.trim() || undefined,
        flexibleMonth: body.flexibleMonth?.trim() || undefined,
        flexibleTotalDays:
          typeof body.flexibleTotalDays === 'number' && body.flexibleTotalDays > 0
            ? body.flexibleTotalDays
            : undefined,
        interests: body.interests?.trim() || undefined,
      };

      const ai = getAiClient();
      const prompt = buildPrompt(tripRequest);
      const { rawPlan, groundingSources } = await generateGroundedTripJson(
        ai,
        prompt,
        cityOrderMode,
        destinations.length
      );
      const enriched = enrichTripPlan(rawPlan, tripRequest, groundingSources);

      res.json(enriched);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to generate itinerary.';
      console.error('Error generating trip plan:', message);

      if (/API_KEY_INVALID|PERMISSION_DENIED|GEMINI_API_KEY/i.test(message)) {
        res.status(500).json({
          error:
            'The AI service key is missing or invalid. Please check your key in Settings > Secrets.',
        });
        return;
      }
      if (/"code":\s*429|RESOURCE_EXHAUSTED|Too Many Requests/i.test(message)) {
        res.status(429).json({
          error: 'The trip planner is temporarily rate-limited. Please try again in a moment.',
        });
        return;
      }
      if (/"code":\s*503|UNAVAILABLE|high demand/i.test(message)) {
        res.status(503).json({
          error:
            'The travel AI service is experiencing temporary high demand right now. Please wait a few seconds and click Build Trip Plan again.',
        });
        return;
      }
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Wayfarer server running on http://localhost:${PORT}`);
  });
}

startServer();
