import type { TripPlan } from '../types/trip';
import { sanitizeHttpsUrl } from './linkBuilders';

function escapeHtml(value: string | undefined | null): string {
  if (!value) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugifyTitle(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'itinerary';
}

export function buildPlainTextItinerary(plan: TripPlan): string {
  const returnDestination = plan.request.returnCity?.trim() || plan.request.originCity;
  const totalNights = plan.cities.reduce(
    (sum, city) => sum + city.stayRecommendation.recommendedDays,
    0
  );
  const lines: string[] = [];

  lines.push(plan.tripTitle.toUpperCase());
  lines.push(
    `Route: ${plan.request.originCity} -> ${plan.cities.map((c) => c.cityName).join(' -> ')} -> ${returnDestination}`
  );
  lines.push(`Timing: ${plan.timingAssessment.userTimingLabel} (${plan.timingAssessment.verdict})`);
  lines.push(
    `Total Stay: ${totalNights} nights${
      plan.idealRecommendedTotalDays
        ? ` (Ideal recommended length: ${plan.idealRecommendedTotalDays})`
        : ''
    } | Est. Mid-Range Total: ${plan.budgetEstimate.perPersonMidRangeTotal} per person`
  );
  lines.push('');
  lines.push(plan.overviewSummary);
  if (plan.routeOptimizationNote) {
    lines.push(`Route order: ${plan.routeOptimizationNote}`);
  }
  if (plan.idealTripLengthNote) {
    lines.push(`Ideal trip length: ${plan.idealTripLengthNote}`);
  }
  lines.push('');
  lines.push(
    `WHEN TO GO: ${plan.timingAssessment.bestTimeOverall} — ${plan.timingAssessment.bestTimeDetails}`
  );
  lines.push(`YOUR DATES: ${plan.timingAssessment.verdictReason}`);
  lines.push('');
  lines.push('FLIGHTS');
  for (const leg of plan.flights) {
    lines.push(
      `- ${leg.legLabel}: ${leg.fromCity} (${leg.fromAirportCode}) -> ${leg.toCity} (${leg.toAirportCode}) | ${leg.suggestedDate} | ${leg.typicalPriceRange}`
    );
    lines.push(`  Airlines: ${leg.typicalAirlines.join(', ')} | Tip: ${leg.bookingTip}`);
  }
  lines.push('');

  if (plan.intercityTransit.length > 0) {
    lines.push('INTERCITY TRANSIT');
    for (const transit of plan.intercityTransit) {
      lines.push(
        `- ${transit.fromCity} -> ${transit.toCity}: ${transit.recommendedMode} (${transit.operator}, ${transit.duration}, ${transit.estimatedCost})`
      );
      lines.push(`  Note: ${transit.bookingTip}`);
    }
    lines.push('');
  }

  lines.push('CITY GUIDES');
  plan.cities.forEach((city, idx) => {
    const isDayTrip =
      Boolean(city.stayRecommendation.isDayTrip) || city.stayRecommendation.recommendedDays === 0;
    const dateSpan =
      city.stayRecommendation.checkInDate && city.stayRecommendation.checkOutDate
        ? ` (${city.stayRecommendation.checkInDate} to ${city.stayRecommendation.checkOutDate})`
        : '';
    const durationText = isDayTrip
      ? city.stayRecommendation.dayTripFromCity
        ? `Day trip from ${city.stayRecommendation.dayTripFromCity}`
        : 'Day trip (0 nights)'
      : `${city.stayRecommendation.recommendedDays} nights${dateSpan}`;
    lines.push(`${idx + 1}. ${city.cityName}, ${city.country} — ${durationText}`);
    if (city.practicalityFlag?.flagged) {
      lines.push(`   [FLAGGED STOP] ${city.practicalityFlag.reason}`);
      if (city.practicalityFlag.suggestion) {
        lines.push(`   Suggestion: ${city.practicalityFlag.suggestion}`);
      }
    }
    lines.push(`   Travel Agent View: ${city.stayRecommendation.travelAgentView}`);
    lines.push(`   Creator Consensus: ${city.stayRecommendation.influencerConsensus}`);
    lines.push(`   Best Areas: ${city.stayRecommendation.bestNeighborhoods.join(', ')}`);
    lines.push(
      `   Local Transit: ${city.localTransportation.transitPassName} (${city.localTransportation.estimatedDailyTransitCost}) — ${city.localTransportation.airportTransfer}`
    );
    if (!isDayTrip && city.hotels.length > 0) {
      lines.push('   Hotels:');
      for (const hotel of city.hotels) {
        lines.push(
          `     * ${hotel.name} (${hotel.neighborhood}, ${hotel.pricePerNight}) — ${hotel.whyPopular}`
        );
      }
    } else {
      lines.push('   Hotels: None needed (day trip)');
    }
    lines.push('   Activities:');
    for (const act of city.activities) {
      lines.push(
        `     * ${act.title} (${act.duration}, ${act.estimatedCost}) — ${act.whyRecommended}`
      );
    }
    lines.push('');
  });

  return lines.join('\n');
}

export function buildPrintableHtml(plan: TripPlan): string {
  const returnDestination = plan.request.returnCity?.trim() || plan.request.originCity;
  const totalNights = plan.cities.reduce(
    (sum, city) => sum + city.stayRecommendation.recommendedDays,
    0
  );

  const flightRows = plan.flights
    .map((leg) => {
      const links = leg.directLinks
        .map((l) => {
          const safe = sanitizeHttpsUrl(l.url);
          return safe
            ? `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)}</a>`
            : '';
        })
        .filter(Boolean)
        .join(' &middot; ');
      return `
        <div class="row">
          <div>
            <div class="meta">${escapeHtml(leg.legLabel)} &middot; ${escapeHtml(leg.suggestedDate)} &middot; ${escapeHtml(leg.typicalPriceRange)}</div>
            <strong>${escapeHtml(leg.fromCity)} (${escapeHtml(leg.fromAirportCode)}) &rarr; ${escapeHtml(leg.toCity)} (${escapeHtml(leg.toAirportCode)})</strong>
            <p>${escapeHtml(leg.bookingTip)}</p>
            ${links ? `<div class="links">${links}</div>` : ''}
          </div>
        </div>`;
    })
    .join('');

  const transitRows =
    plan.intercityTransit.length > 0
      ? `
      <section>
        <h2>City-to-City Transportation</h2>
        ${plan.intercityTransit
          .map((leg) => {
            const links = leg.ticketPurchaseLinks
              .map((l) => {
                const safe = sanitizeHttpsUrl(l.url);
                return safe
                  ? `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)}</a>`
                  : '';
              })
              .filter(Boolean)
              .join(' &middot; ');
            return `
              <div class="row">
                <div class="meta">${escapeHtml(leg.recommendedMode)} &middot; ${escapeHtml(leg.operator)} &middot; ${escapeHtml(leg.duration)} &middot; ${escapeHtml(leg.estimatedCost)}</div>
                <strong>${escapeHtml(leg.fromCity)} &rarr; ${escapeHtml(leg.toCity)}</strong>
                <p>${escapeHtml(leg.bookingTip)}</p>
                ${links ? `<div class="links">${links}</div>` : ''}
              </div>`;
          })
          .join('')}
      </section>`
      : '';

  const cityBlocks = plan.cities
    .map((city, idx) => {
      const isDayTrip =
        Boolean(city.stayRecommendation.isDayTrip) ||
        city.stayRecommendation.recommendedDays === 0;
      const stayText = isDayTrip
        ? city.stayRecommendation.dayTripFromCity
          ? `Day trip from ${escapeHtml(city.stayRecommendation.dayTripFromCity)}`
          : 'Day trip (0 nights)'
        : `${city.stayRecommendation.recommendedDays} nights`;
      const dateStr =
        city.stayRecommendation.checkInDate && city.stayRecommendation.checkOutDate
          ? ` &middot; ${escapeHtml(city.stayRecommendation.checkInDate)} to ${escapeHtml(city.stayRecommendation.checkOutDate)}`
          : '';
      const hotelsSection =
        isDayTrip || city.hotels.length === 0
          ? `<p class="sub"><strong>Overnight Stay:</strong> Day trip — no separate hotel check-in needed.</p>`
          : `<h3>Mid-Range Hotels</h3><ul>${city.hotels
              .map(
                (h) => `
          <li>
            <strong>${escapeHtml(h.name)}</strong> (${escapeHtml(h.neighborhood)}, ${escapeHtml(h.tierLabel)}, ${escapeHtml(h.pricePerNight)})
            <div class="sub">${escapeHtml(h.whyPopular)}</div>
          </li>`
              )
              .join('')}</ul>`;
      const activitiesHtml = city.activities
        .map(
          (a) => `
          <li>
            <strong>${escapeHtml(a.title)}</strong> (${escapeHtml(a.category)}, ${escapeHtml(a.duration)}, ${escapeHtml(a.estimatedCost)})
            <div class="sub">${escapeHtml(a.whyRecommended)} Booking: ${escapeHtml(a.bookingAdvice)}</div>
          </li>`
        )
        .join('');

      const flagHtml = city.practicalityFlag?.flagged
        ? `<div class="flag-box"><strong>Flagged Stop — May Not Fit This Itinerary:</strong> ${escapeHtml(city.practicalityFlag.reason)}${
            city.practicalityFlag.suggestion
              ? `<div style="margin-top:4px;"><strong>Suggestion:</strong> ${escapeHtml(city.practicalityFlag.suggestion)}</div>`
              : ''
          }</div>`
        : '';

      return `
        <section class="city-card">
          <div class="meta">Stop ${idx + 1} &middot; ${escapeHtml(city.country)} &middot; ${escapeHtml(city.airportCode)} &middot; ${stayText}${dateStr}</div>
          <h2>${escapeHtml(city.cityName)}</h2>
          ${flagHtml}
          <p>${escapeHtml(city.seasonalNote)}</p>
          <div class="two-col">
            <div>
              <div class="label">Travel Agent Recommendation</div>
              <p>${escapeHtml(city.stayRecommendation.travelAgentView)}</p>
            </div>
            <div>
              <div class="label">Online Creators &amp; Consensus</div>
              <p>${escapeHtml(city.stayRecommendation.influencerConsensus)}</p>
            </div>
          </div>
          <p class="sub"><strong>Best areas:</strong> ${escapeHtml(city.stayRecommendation.bestNeighborhoods.join(', '))}</p>
          <p class="sub"><strong>Local Transit:</strong> ${escapeHtml(city.localTransportation.transitPassName)} (${escapeHtml(city.localTransportation.estimatedDailyTransitCost)}) &middot; Airport transfer: ${escapeHtml(city.localTransportation.airportTransfer)}</p>
          ${hotelsSection}
          <h3>Recommended Activities</h3>
          <ul>${activitiesHtml}</ul>
        </section>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(plan.tripTitle)} — Wayfarer Itinerary</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 32px 24px; background: #ffffff; line-height: 1.5; }
    .container { max-width: 820px; margin: 0 auto; }
    .toolbar { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; margin-bottom: 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; }
    .print-btn { background: #1d4ed8; color: #ffffff; border: none; border-radius: 6px; padding: 9px 16px; font-size: 14px; font-weight: 600; cursor: pointer; }
    .print-btn:hover { background: #1e40af; }
    h1 { font-size: 28px; margin: 6px 0 8px; }
    h2 { font-size: 20px; margin: 0 0 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    h3 { font-size: 14px; margin: 14px 0 6px; text-transform: uppercase; letter-spacing: 0.03em; color: #334155; }
    p { margin: 4px 0 8px; font-size: 14px; color: #334155; }
    section { margin-top: 24px; break-inside: avoid; }
    .meta { font-size: 12px; color: #64748b; margin-bottom: 4px; }
    .label { font-size: 12px; font-weight: 700; color: #0f172a; margin-bottom: 2px; }
    .sub { font-size: 13px; color: #475569; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 18px 0; padding: 14px; border: 1px solid #cbd5e1; border-radius: 8px; }
    .kpi-val { font-size: 17px; font-weight: 700; color: #0f172a; }
    .row { padding: 10px 0; border-bottom: 1px solid #e2e8f0; }
    .row:last-child { border-bottom: none; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 10px 0; }
    .city-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; margin-top: 20px; break-inside: avoid; }
    .flag-box { border: 1px solid #fde68a; background: #fffbeb; color: #78350f; border-radius: 6px; padding: 10px 12px; margin: 8px 0 10px; font-size: 13px; }
    .links { margin-top: 4px; font-size: 12px; }
    .links a { color: #1d4ed8; text-decoration: none; }
    ul { margin: 4px 0 8px; padding-left: 18px; }
    li { margin-bottom: 6px; font-size: 13.5px; }
    @media print {
      body { padding: 0; }
      .toolbar { display: none !important; }
      .city-card { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="toolbar">
      <span class="sub">Wayfarer Printable Itinerary</span>
      <button type="button" class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    </div>

    <div class="meta">${escapeHtml(plan.request.originCity)} &rarr; ${escapeHtml(plan.cities.map((c) => c.cityName).join(' → '))} &rarr; ${escapeHtml(returnDestination)} &middot; ${escapeHtml(plan.timingAssessment.userTimingLabel)}</div>
    <h1>${escapeHtml(plan.tripTitle)}</h1>
    <p>${escapeHtml(plan.overviewSummary)}</p>
    ${plan.routeOptimizationNote ? `<p><strong>Route order:</strong> ${escapeHtml(plan.routeOptimizationNote)}</p>` : ''}

    <div class="kpi-grid">
      <div><div class="meta">Total Stay</div><div class="kpi-val">${totalNights} nights</div></div>
      <div><div class="meta">Timing Verdict</div><div class="kpi-val">${escapeHtml(plan.timingAssessment.verdict)}</div></div>
      <div><div class="meta">Est. Total / Person</div><div class="kpi-val">${escapeHtml(plan.budgetEstimate.perPersonMidRangeTotal)}</div></div>
      <div><div class="meta">Hotel Sweet Spot</div><div class="kpi-val">${escapeHtml(plan.budgetEstimate.hotelsEstimatePerNight)}</div></div>
    </div>

    <section>
      <h2>When to Go</h2>
      <div class="two-col">
        <div><div class="label">Your Window (${escapeHtml(plan.timingAssessment.userTimingLabel)})</div><p>${escapeHtml(plan.timingAssessment.verdictReason)}</p></div>
        <div><div class="label">Best Overall (${escapeHtml(plan.timingAssessment.bestTimeOverall)})</div><p>${escapeHtml(plan.timingAssessment.bestTimeDetails)}</p></div>
      </div>
    </section>

    <section>
      <h2>Flights (Origin &amp; Return Included)</h2>
      ${flightRows}
    </section>

    ${transitRows}
    ${cityBlocks}
  </div>
</body>
</html>`;
}

export function downloadPrintableHtml(plan: TripPlan): string {
  const html = buildPrintableHtml(plan);
  const filename = `wayfarer-${slugifyTitle(plan.tripTitle)}.html`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
