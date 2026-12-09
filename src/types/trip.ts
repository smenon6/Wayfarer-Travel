export interface BookingLink {
  label: string;
  url: string;
  provider?: string;
}

export interface TripRequest {
  originCity: string;
  returnCity?: string;
  destinations: string[];
  cityOrderMode?: 'cheapest' | 'preferred';
  dateMode: 'exact' | 'flexible';
  startDate?: string;
  endDate?: string;
  flexibleMonth?: string;
  flexibleTotalDays?: number;
  interests?: string;
}

export interface TimingAssessment {
  userTimingLabel: string;
  verdict: 'Ideal Time' | 'Good Shoulder Season' | 'Mixed Conditions' | 'Off-Peak / Challenging';
  verdictReason: string;
  bestTimeOverall: string;
  bestTimeDetails: string;
}

export interface BudgetEstimate {
  currency: string;
  perPersonMidRangeTotal: string;
  flightsEstimate: string;
  hotelsEstimatePerNight: string;
  transitEstimate: string;
  activitiesAndFoodEstimate: string;
  budgetNote: string;
}

export interface FlightLeg {
  legLabel: string;
  fromCity: string;
  fromAirportCode: string;
  toCity: string;
  toAirportCode: string;
  suggestedDate: string;
  typicalAirlines: string[];
  typicalPriceRange: string;
  bookingTip: string;
  directLinks: BookingLink[];
}

export interface HotelPick {
  name: string;
  neighborhood: string;
  pricePerNight: string;
  tierLabel: string;
  socialBuzzSource?: string;
  whyPopular: string;
  officialOrReferenceUrl?: string;
  bookingLinks: BookingLink[];
}

export interface LocalTransportation {
  summary: string;
  airportTransfer: string;
  transitPassName: string;
  estimatedDailyTransitCost: string;
  ticketNeeded: boolean;
  ticketAdvice: string;
  officialTransitUrl?: string;
  transitLinks: BookingLink[];
}

export interface ActivityPick {
  title: string;
  category: string;
  duration: string;
  estimatedCost: string;
  whyRecommended: string;
  bookingAdvice: string;
  officialTicketUrl?: string;
  bookingLinks: BookingLink[];
}

export interface StayRecommendation {
  recommendedDays: number;
  recommendedRange: string;
  isDayTrip?: boolean;
  dayTripFromCity?: string;
  checkInDate?: string;
  checkOutDate?: string;
  travelAgentView: string;
  influencerConsensus: string;
  bestNeighborhoods: string[];
}

export interface CityPracticalityFlag {
  flagged: boolean;
  reason: string;
  suggestion: string;
}

export interface CityPlan {
  cityName: string;
  country: string;
  airportCode: string;
  stayRecommendation: StayRecommendation;
  practicalityFlag?: CityPracticalityFlag;
  seasonalNote: string;
  hotels: HotelPick[];
  localTransportation: LocalTransportation;
  activities: ActivityPick[];
}

export interface IntercityTransitLeg {
  fromCity: string;
  toCity: string;
  recommendedMode: string;
  operator: string;
  duration: string;
  estimatedCost: string;
  ticketRequiredInAdvance: boolean;
  bookingTip: string;
  officialTicketUrl?: string;
  ticketPurchaseLinks: BookingLink[];
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface TripPlan {
  id: string;
  createdAt: string;
  request: TripRequest;
  tripTitle: string;
  overviewSummary: string;
  routeOptimizationNote?: string;
  maxTotalNights?: number;
  idealRecommendedTotalDays?: string;
  idealTripLengthNote?: string;
  timingAssessment: TimingAssessment;
  budgetEstimate: BudgetEstimate;
  flights: FlightLeg[];
  cities: CityPlan[];
  intercityTransit: IntercityTransitLeg[];
  groundingSources: GroundingSource[];
}
