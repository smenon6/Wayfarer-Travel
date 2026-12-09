export interface AirportOption {
  code: string;
  name: string;
  city: string;
  country: string;
  keywords?: string;
}

export const AIRPORTS: AirportOption[] = [
  // United States - Major Hubs & Popular Regional
  { code: 'JFK', name: 'John F. Kennedy International', city: 'New York, NY', country: 'United States', keywords: 'NYC Manhattan Queens' },
  { code: 'EWR', name: 'Newark Liberty International', city: 'Newark / New York, NJ', country: 'United States', keywords: 'NYC New York New Jersey' },
  { code: 'LGA', name: 'LaGuardia Airport', city: 'New York, NY', country: 'United States', keywords: 'NYC Manhattan Queens' },
  { code: 'LAX', name: 'Los Angeles International', city: 'Los Angeles, CA', country: 'United States', keywords: 'SoCal Hollywood' },
  { code: 'BUR', name: 'Hollywood Burbank Airport', city: 'Burbank / Los Angeles, CA', country: 'United States', keywords: 'LA SoCal' },
  { code: 'SNA', name: 'John Wayne Airport', city: 'Santa Ana / Orange County, CA', country: 'United States', keywords: 'OC Anaheim' },
  { code: 'SFO', name: 'San Francisco International', city: 'San Francisco, CA', country: 'United States', keywords: 'Bay Area NorCal' },
  { code: 'SJC', name: 'San Jose Mineta International', city: 'San Jose, CA', country: 'United States', keywords: 'Bay Area Silicon Valley' },
  { code: 'OAK', name: 'Oakland International', city: 'Oakland, CA', country: 'United States', keywords: 'Bay Area East Bay' },
  { code: 'ORD', name: "O'Hare International", city: 'Chicago, IL', country: 'United States', keywords: 'Illinois Midwest' },
  { code: 'MDW', name: 'Midway International', city: 'Chicago, IL', country: 'United States', keywords: 'Illinois' },
  { code: 'ATL', name: 'Hartsfield-Jackson International', city: 'Atlanta, GA', country: 'United States', keywords: 'Georgia' },
  { code: 'DFW', name: 'Dallas/Fort Worth International', city: 'Dallas, TX', country: 'United States', keywords: 'Texas' },
  { code: 'DAL', name: 'Dallas Love Field', city: 'Dallas, TX', country: 'United States', keywords: 'Texas' },
  { code: 'IAH', name: 'George Bush Intercontinental', city: 'Houston, TX', country: 'United States', keywords: 'Texas' },
  { code: 'HOU', name: 'William P. Hobby Airport', city: 'Houston, TX', country: 'United States', keywords: 'Texas' },
  { code: 'AUS', name: 'Austin-Bergstrom International', city: 'Austin, TX', country: 'United States', keywords: 'Texas' },
  { code: 'SAT', name: 'San Antonio International', city: 'San Antonio, TX', country: 'United States', keywords: 'Texas' },
  { code: 'MIA', name: 'Miami International', city: 'Miami, FL', country: 'United States', keywords: 'Florida South Beach' },
  { code: 'FLL', name: 'Fort Lauderdale-Hollywood International', city: 'Fort Lauderdale, FL', country: 'United States', keywords: 'Florida Miami' },
  { code: 'MCO', name: 'Orlando International', city: 'Orlando, FL', country: 'United States', keywords: 'Florida' },
  { code: 'TPA', name: 'Tampa International', city: 'Tampa, FL', country: 'United States', keywords: 'Florida' },
  { code: 'BOS', name: 'Boston Logan International', city: 'Boston, MA', country: 'United States', keywords: 'Massachusetts New England' },
  { code: 'IAD', name: 'Washington Dulles International', city: 'Washington, DC', country: 'United States', keywords: 'Virginia Northern Virginia DMV' },
  { code: 'DCA', name: 'Ronald Reagan Washington National', city: 'Washington, DC', country: 'United States', keywords: 'Virginia Arlington DMV' },
  { code: 'BWI', name: 'Baltimore/Washington International', city: 'Baltimore, MD', country: 'United States', keywords: 'Maryland DC DMV' },
  { code: 'SEA', name: 'Seattle-Tacoma International', city: 'Seattle, WA', country: 'United States', keywords: 'Washington SeaTac' },
  { code: 'PDX', name: 'Portland International', city: 'Portland, OR', country: 'United States', keywords: 'Oregon' },
  { code: 'DEN', name: 'Denver International', city: 'Denver, CO', country: 'United States', keywords: 'Colorado' },
  { code: 'PHX', name: 'Phoenix Sky Harbor International', city: 'Phoenix, AZ', country: 'United States', keywords: 'Arizona Scottsdale' },
  { code: 'LAS', name: 'Harry Reid International', city: 'Las Vegas, NV', country: 'United States', keywords: 'Nevada' },
  { code: 'SAN', name: 'San Diego International', city: 'San Diego, CA', country: 'United States', keywords: 'California' },
  { code: 'MSP', name: 'Minneapolis-Saint Paul International', city: 'Minneapolis, MN', country: 'United States', keywords: 'Minnesota Twin Cities' },
  { code: 'DTW', name: 'Detroit Metropolitan Wayne County', city: 'Detroit, MI', country: 'United States', keywords: 'Michigan' },
  { code: 'PHL', name: 'Philadelphia International', city: 'Philadelphia, PA', country: 'United States', keywords: 'Pennsylvania Philly' },
  { code: 'CLT', name: 'Charlotte Douglas International', city: 'Charlotte, NC', country: 'United States', keywords: 'North Carolina' },
  { code: 'RDU', name: 'Raleigh-Durham International', city: 'Raleigh, NC', country: 'United States', keywords: 'North Carolina' },
  { code: 'BNA', name: 'Nashville International', city: 'Nashville, TN', country: 'United States', keywords: 'Tennessee' },
  { code: 'SLC', name: 'Salt Lake City International', city: 'Salt Lake City, UT', country: 'United States', keywords: 'Utah' },
  { code: 'MSY', name: 'Louis Armstrong New Orleans International', city: 'New Orleans, LA', country: 'United States', keywords: 'Louisiana' },
  { code: 'STL', name: 'St. Louis Lambert International', city: 'St. Louis, MO', country: 'United States', keywords: 'Missouri' },
  { code: 'MCI', name: 'Kansas City International', city: 'Kansas City, MO', country: 'United States', keywords: 'Missouri' },
  { code: 'IND', name: 'Indianapolis International', city: 'Indianapolis, IN', country: 'United States', keywords: 'Indiana' },
  { code: 'CMH', name: 'John Glenn Columbus International', city: 'Columbus, OH', country: 'United States', keywords: 'Ohio' },
  { code: 'CLE', name: 'Cleveland Hopkins International', city: 'Cleveland, OH', country: 'United States', keywords: 'Ohio' },
  { code: 'CVG', name: 'Cincinnati/Northern Kentucky International', city: 'Cincinnati, OH', country: 'United States', keywords: 'Ohio Kentucky' },
  { code: 'PIT', name: 'Pittsburgh International', city: 'Pittsburgh, PA', country: 'United States', keywords: 'Pennsylvania' },
  { code: 'HNL', name: 'Daniel K. Inouye International', city: 'Honolulu, HI', country: 'United States', keywords: 'Hawaii Oahu' },
  { code: 'ANC', name: 'Ted Stevens Anchorage International', city: 'Anchorage, AK', country: 'United States', keywords: 'Alaska' },

  // Canada & Mexico
  { code: 'YYZ', name: 'Toronto Pearson International', city: 'Toronto, ON', country: 'Canada', keywords: 'Ontario' },
  { code: 'YTZ', name: 'Billy Bishop Toronto City Airport', city: 'Toronto, ON', country: 'Canada', keywords: 'Ontario' },
  { code: 'YVR', name: 'Vancouver International', city: 'Vancouver, BC', country: 'Canada', keywords: 'British Columbia' },
  { code: 'YUL', name: 'Montréal-Trudeau International', city: 'Montreal, QC', country: 'Canada', keywords: 'Quebec' },
  { code: 'YYC', name: 'Calgary International', city: 'Calgary, AB', country: 'Canada', keywords: 'Alberta Banff' },
  { code: 'YOW', name: 'Ottawa Macdonald-Cartier International', city: 'Ottawa, ON', country: 'Canada', keywords: 'Ontario' },
  { code: 'MEX', name: 'Benito Juárez International', city: 'Mexico City', country: 'Mexico', keywords: 'CDMX' },
  { code: 'CUN', name: 'Cancún International', city: 'Cancún', country: 'Mexico', keywords: 'Riviera Maya' },
  { code: 'GDL', name: 'Guadalajara International', city: 'Guadalajara', country: 'Mexico', keywords: 'Jalisco' },
  { code: 'MTY', name: 'Monterrey International', city: 'Monterrey', country: 'Mexico', keywords: 'Nuevo Leon' },

  // Europe
  { code: 'LHR', name: 'London Heathrow Airport', city: 'London', country: 'United Kingdom', keywords: 'UK England' },
  { code: 'LGW', name: 'London Gatwick Airport', city: 'London', country: 'United Kingdom', keywords: 'UK England' },
  { code: 'STN', name: 'London Stansted Airport', city: 'London', country: 'United Kingdom', keywords: 'UK England' },
  { code: 'LCY', name: 'London City Airport', city: 'London', country: 'United Kingdom', keywords: 'UK England' },
  { code: 'MAN', name: 'Manchester Airport', city: 'Manchester', country: 'United Kingdom', keywords: 'UK England' },
  { code: 'EDI', name: 'Edinburgh Airport', city: 'Edinburgh', country: 'United Kingdom', keywords: 'Scotland UK' },
  { code: 'DUB', name: 'Dublin Airport', city: 'Dublin', country: 'Ireland', keywords: 'Eire' },
  { code: 'CDG', name: 'Paris Charles de Gaulle', city: 'Paris', country: 'France', keywords: 'Roissy' },
  { code: 'ORY', name: 'Paris Orly Airport', city: 'Paris', country: 'France' },
  { code: 'NCE', name: "Nice Côte d'Azur Airport", city: 'Nice', country: 'France', keywords: 'French Riviera' },
  { code: 'LYS', name: 'Lyon-Saint Exupéry Airport', city: 'Lyon', country: 'France' },
  { code: 'AMS', name: 'Amsterdam Airport Schiphol', city: 'Amsterdam', country: 'Netherlands', keywords: 'Holland' },
  { code: 'BRU', name: 'Brussels Airport', city: 'Brussels', country: 'Belgium' },
  { code: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany' },
  { code: 'MUC', name: 'Munich Airport', city: 'Munich', country: 'Germany', keywords: 'Bavaria' },
  { code: 'BER', name: 'Berlin Brandenburg Airport', city: 'Berlin', country: 'Germany' },
  { code: 'HAM', name: 'Hamburg Airport', city: 'Hamburg', country: 'Germany' },
  { code: 'ZRH', name: 'Zurich Airport', city: 'Zurich', country: 'Switzerland', keywords: 'Swiss Alps' },
  { code: 'GVA', name: 'Geneva Airport', city: 'Geneva', country: 'Switzerland' },
  { code: 'VIE', name: 'Vienna International Airport', city: 'Vienna', country: 'Austria', keywords: 'Wien' },
  { code: 'FCO', name: 'Leonardo da Vinci–Fiumicino', city: 'Rome', country: 'Italy', keywords: 'Roma' },
  { code: 'MXP', name: 'Milan Malpensa Airport', city: 'Milan', country: 'Italy', keywords: 'Milano' },
  { code: 'LIN', name: 'Milan Linate Airport', city: 'Milan', country: 'Italy', keywords: 'Milano' },
  { code: 'VCE', name: 'Venice Marco Polo Airport', city: 'Venice', country: 'Italy', keywords: 'Venezia' },
  { code: 'FLR', name: 'Florence Peretola Airport', city: 'Florence', country: 'Italy', keywords: 'Firenze Tuscany' },
  { code: 'NAP', name: 'Naples International Airport', city: 'Naples', country: 'Italy', keywords: 'Amalfi Coast' },
  { code: 'MAD', name: 'Adolfo Suárez Madrid–Barajas', city: 'Madrid', country: 'Spain' },
  { code: 'BCN', name: 'Barcelona–El Prat Airport', city: 'Barcelona', country: 'Spain', keywords: 'Catalonia' },
  { code: 'AGP', name: 'Málaga-Costa del Sol Airport', city: 'Málaga', country: 'Spain', keywords: 'Andalusia' },
  { code: 'LIS', name: 'Humberto Delgado Airport', city: 'Lisbon', country: 'Portugal', keywords: 'Lisboa' },
  { code: 'OPO', name: 'Francisco Sá Carneiro Airport', city: 'Porto', country: 'Portugal' },
  { code: 'ATH', name: 'Athens International Airport', city: 'Athens', country: 'Greece' },
  { code: 'IST', name: 'Istanbul Airport', city: 'Istanbul', country: 'Turkey', keywords: 'Turkiye' },
  { code: 'CPH', name: 'Copenhagen Airport', city: 'Copenhagen', country: 'Denmark' },
  { code: 'OSL', name: 'Oslo Gardermoen Airport', city: 'Oslo', country: 'Norway' },
  { code: 'ARN', name: 'Stockholm Arlanda Airport', city: 'Stockholm', country: 'Sweden' },
  { code: 'HEL', name: 'Helsinki-Vantaa Airport', city: 'Helsinki', country: 'Finland' },
  { code: 'KEF', name: 'Keflavík International Airport', city: 'Reykjavik', country: 'Iceland' },
  { code: 'PRG', name: 'Václav Havel Airport Prague', city: 'Prague', country: 'Czechia', keywords: 'Czech Republic' },
  { code: 'BUD', name: 'Budapest Ferenc Liszt International', city: 'Budapest', country: 'Hungary' },
  { code: 'WAW', name: 'Warsaw Chopin Airport', city: 'Warsaw', country: 'Poland' },

  // Asia-Pacific & Middle East
  { code: 'HND', name: 'Tokyo Haneda Airport', city: 'Tokyo', country: 'Japan' },
  { code: 'NRT', name: 'Narita International Airport', city: 'Tokyo', country: 'Japan' },
  { code: 'KIX', name: 'Kansai International Airport', city: 'Osaka / Kyoto', country: 'Japan' },
  { code: 'ICN', name: 'Incheon International Airport', city: 'Seoul', country: 'South Korea' },
  { code: 'GMP', name: 'Gimpo International Airport', city: 'Seoul', country: 'South Korea' },
  { code: 'TPE', name: 'Taiwan Taoyuan International', city: 'Taipei', country: 'Taiwan' },
  { code: 'HKG', name: 'Hong Kong International Airport', city: 'Hong Kong', country: 'Hong Kong' },
  { code: 'PVG', name: 'Shanghai Pudong International', city: 'Shanghai', country: 'China' },
  { code: 'PEK', name: 'Beijing Capital International', city: 'Beijing', country: 'China' },
  { code: 'SIN', name: 'Singapore Changi Airport', city: 'Singapore', country: 'Singapore' },
  { code: 'BKK', name: 'Suvarnabhumi Airport', city: 'Bangkok', country: 'Thailand' },
  { code: 'CNX', name: 'Chiang Mai International', city: 'Chiang Mai', country: 'Thailand' },
  { code: 'KUL', name: 'Kuala Lumpur International', city: 'Kuala Lumpur', country: 'Malaysia' },
  { code: 'SGN', name: 'Tan Son Nhat International', city: 'Ho Chi Minh City', country: 'Vietnam', keywords: 'Saigon' },
  { code: 'HAN', name: 'Noi Bai International', city: 'Hanoi', country: 'Vietnam' },
  { code: 'DPS', name: 'Ngurah Rai International', city: 'Bali / Denpasar', country: 'Indonesia' },
  { code: 'MNL', name: 'Ninoy Aquino International', city: 'Manila', country: 'Philippines' },
  { code: 'DEL', name: 'Indira Gandhi International', city: 'New Delhi', country: 'India', keywords: 'Delhi' },
  { code: 'BOM', name: 'Chhatrapati Shivaji Maharaj', city: 'Mumbai', country: 'India', keywords: 'Bombay' },
  { code: 'BLR', name: 'Kempegowda International', city: 'Bengaluru', country: 'India', keywords: 'Bangalore' },
  { code: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'UAE' },
  { code: 'AUH', name: 'Zayed International Airport', city: 'Abu Dhabi', country: 'UAE' },
  { code: 'DOH', name: 'Hamad International Airport', city: 'Doha', country: 'Qatar' },
  { code: 'SYD', name: 'Sydney Kingsford Smith', city: 'Sydney', country: 'Australia' },
  { code: 'MEL', name: 'Melbourne Airport', city: 'Melbourne', country: 'Australia' },
  { code: 'BNE', name: 'Brisbane Airport', city: 'Brisbane', country: 'Australia' },
  { code: 'AKL', name: 'Auckland Airport', city: 'Auckland', country: 'New Zealand' },

  // Latin America, Caribbean & Africa
  { code: 'GRU', name: 'São Paulo/Guarulhos International', city: 'São Paulo', country: 'Brazil' },
  { code: 'GIG', name: 'Rio de Janeiro/Galeão International', city: 'Rio de Janeiro', country: 'Brazil' },
  { code: 'EZE', name: 'Ministro Pistarini International', city: 'Buenos Aires', country: 'Argentina' },
  { code: 'SCL', name: 'Arturo Merino Benítez International', city: 'Santiago', country: 'Chile' },
  { code: 'LIM', name: 'Jorge Chávez International', city: 'Lima', country: 'Peru' },
  { code: 'BOG', name: 'El Dorado International', city: 'Bogotá', country: 'Colombia' },
  { code: 'SJO', name: 'Juan Santamaría International', city: 'San José', country: 'Costa Rica' },
  { code: 'PTY', name: 'Tocumen International', city: 'Panama City', country: 'Panama' },
  { code: 'SJU', name: 'Luis Muñoz Marín International', city: 'San Juan', country: 'Puerto Rico' },
  { code: 'CAI', name: 'Cairo International Airport', city: 'Cairo', country: 'Egypt' },
  { code: 'CMN', name: 'Mohammed V International', city: 'Casablanca', country: 'Morocco' },
  { code: 'RAK', name: 'Marrakesh Menara Airport', city: 'Marrakech', country: 'Morocco' },
  { code: 'JNB', name: 'O. R. Tambo International', city: 'Johannesburg', country: 'South Africa' },
  { code: 'CPT', name: 'Cape Town International', city: 'Cape Town', country: 'South Africa' },
  { code: 'NBO', name: 'Jomo Kenyatta International', city: 'Nairobi', country: 'Kenya' },
];

export function searchAirports(query: string, limit = 8): AirportOption[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    // Show top major hubs when focused with empty input
    return AIRPORTS.slice(0, limit);
  }

  const scored: { airport: AirportOption; score: number }[] = [];

  for (const airport of AIRPORTS) {
    const code = airport.code.toLowerCase();
    const city = airport.city.toLowerCase();
    const name = airport.name.toLowerCase();
    const country = airport.country.toLowerCase();
    const keywords = (airport.keywords || '').toLowerCase();

    let score = 0;
    if (code === q) score = 100;
    else if (code.startsWith(q)) score = 90;
    else if (city.startsWith(q)) score = 80;
    else if (city.split(/[\s,/]+/).some((w) => w.startsWith(q))) score = 70;
    else if (keywords.split(/[\s,/]+/).some((w) => w.startsWith(q))) score = 60;
    else if (name.split(/[\s,/]+/).some((w) => w.startsWith(q))) score = 50;
    else if (
      city.includes(q) ||
      name.includes(q) ||
      keywords.includes(q) ||
      country.startsWith(q)
    ) {
      score = 35;
    } else if (country.includes(q)) {
      score = 20;
    }

    if (score > 0) {
      scored.push({ airport, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.airport.city.localeCompare(b.airport.city));
  return scored.slice(0, limit).map((s) => s.airport);
}
