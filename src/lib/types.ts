export type Role = "admin" | "member";
export type TripStatus = "active" | "closed";
export type TravelMode = "car" | "bus" | "train" | "flight" | "bike" | "walk";
export type ExpenseCategory =
  | "stay"
  | "food"
  | "transport"
  | "activities"
  | "shopping"
  | "other";
export type SplitType = "equal" | "exact";

export type StateTrip = {
  id: string;
  name: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  currency: string;
  joinCode: string;
  status: TripStatus;
  version: number;
  closedAt: string | null;
  adminUserId: string;
};

export type StateMember = {
  id: string;
  userId: string;
  name: string;
  email: string | null;
  role: Role;
  joinedAt: string;
  leftAt: string | null;
  removedAt: string | null;
  isActive: boolean;
  avatarColor: string;
  upiId: string | null;
};

export type StateStop = {
  id: string;
  position: number;
  name: string;
  lat: number | null;
  lng: number | null;
  arriveAt: string | null;
  departAt: string | null;
  notes: string | null;
};

export type StateLeg = {
  id: string;
  fromStopId: string;
  toStopId: string;
  mode: TravelMode;
  distanceKm: number | null;
  durationMin: number | null;
  estCostMinor: number | null;
};

export type StateShare = {
  memberId: string;
  shareMinor: number;
  isOverride: boolean;
};

export type StateExpense = {
  id: string;
  title: string;
  amountMinor: number;
  category: ExpenseCategory;
  spentAt: string;
  paidByMemberId: string;
  splitType: SplitType;
  notes: string | null;
  shares: StateShare[];
  createdByUserId: string;
  createdAt: string;
};

export type StateBalance = {
  memberId: string;
  paidMinor: number;
  consumedMinor: number;
  netMinor: number;
  settledMinor: number;
};

export type StateTransfer = {
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
};

export type StatePayment = {
  id: string;
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
  createdAt: string;
};

export type StateActivity = {
  id: string;
  actorName: string;
  type: string;
  message: string;
  createdAt: string;
};

export type TripState = {
  trip: StateTrip;
  me: {
    memberId: string;
    userId: string;
    name: string;
    role: Role;
    isActive: boolean;
    removedAt: string | null;
    upiId: string | null;
  };
  members: StateMember[];
  stops: StateStop[];
  legs: StateLeg[];
  expenses: StateExpense[];
  balances: StateBalance[];
  settlement: StateTransfer[];
  payments: StatePayment[];
  activity: StateActivity[];
  totals: {
    totalMinor: number;
    perDay: { date: string; amountMinor: number }[];
    perCategory: { category: ExpenseCategory; amountMinor: number }[];
  };
  serverTime: string;
};

export type PlaceKind = "sight" | "food" | "stay" | "activity" | "transport" | "other";

export type AssistantProposal = {
  id: string;
  name: string;
  kind: PlaceKind;
  reason: string;
  notes: string | null;
  lat: number | null;
  lng: number | null;
};

export type AssistantReply = {
  message: string;
  proposals: AssistantProposal[];
  interactionId: string | null;
};

export type TripSummary = {
  id: string;
  name: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  currency: string;
  status: TripStatus;
  role: Role;
  memberCount: number;
  totalMinor: number;
};

export const CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; color: string; emoji: string }
> = {
  stay: { label: "Stay", color: "#355CA8", emoji: "🏨" },
  food: { label: "Food", color: "#D97706", emoji: "🍛" },
  transport: { label: "Transport", color: "#00796B", emoji: "🚕" },
  activities: { label: "Activities", color: "#7E57C2", emoji: "🎟️" },
  shopping: { label: "Shopping", color: "#C2185B", emoji: "🛍️" },
  other: { label: "Other", color: "#607D8B", emoji: "🧾" },
};

export const MODE_META: Record<
  TravelMode,
  { label: string; emoji: string; avgKmph: number; costPerKm: number; color: string }
> = {
  car: { label: "Car / cab", emoji: "🚗", avgKmph: 55, costPerKm: 12, color: "#0f766e" },
  bus: { label: "Bus", emoji: "🚌", avgKmph: 40, costPerKm: 3, color: "#2563eb" },
  train: { label: "Train", emoji: "🚆", avgKmph: 70, costPerKm: 2, color: "#7c3aed" },
  flight: { label: "Flight", emoji: "✈️", avgKmph: 600, costPerKm: 6, color: "#0ea5e9" },
  bike: { label: "Bike", emoji: "🏍️", avgKmph: 35, costPerKm: 4, color: "#f97316" },
  walk: { label: "Walk", emoji: "🥾", avgKmph: 4.5, costPerKm: 0, color: "#65a30d" },
};

export const AVATAR_STYLES: Record<string, { bg: string; text: string }> = {
  teal: { bg: "bg-primary-container", text: "text-on-primary-container" },
  coral: { bg: "bg-secondary-container", text: "text-on-secondary-container" },
  amber: { bg: "bg-tertiary-container", text: "text-on-tertiary-container" },
  indigo: { bg: "bg-primary-container", text: "text-on-primary-container" },
  emerald: { bg: "bg-secondary-container", text: "text-on-secondary-container" },
  sky: { bg: "bg-tertiary-container", text: "text-on-tertiary-container" },
  rose: { bg: "bg-primary-container", text: "text-on-primary-container" },
  violet: { bg: "bg-secondary-container", text: "text-on-secondary-container" },
};
