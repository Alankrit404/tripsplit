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
  isActive: boolean;
  avatarColor: string;
  isDemo: boolean;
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
  stay: { label: "Stay", color: "#0f766e", emoji: "🏨" },
  food: { label: "Food", color: "#f97316", emoji: "🍛" },
  transport: { label: "Transport", color: "#2563eb", emoji: "🚕" },
  activities: { label: "Activities", color: "#8b5cf6", emoji: "🎟️" },
  shopping: { label: "Shopping", color: "#ec4899", emoji: "🛍️" },
  other: { label: "Other", color: "#64748b", emoji: "🧾" },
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
  teal: { bg: "bg-teal-100", text: "text-teal-800" },
  coral: { bg: "bg-rose-100", text: "text-rose-700" },
  amber: { bg: "bg-amber-100", text: "text-amber-800" },
  indigo: { bg: "bg-indigo-100", text: "text-indigo-700" },
  emerald: { bg: "bg-emerald-100", text: "text-emerald-700" },
  sky: { bg: "bg-sky-100", text: "text-sky-700" },
  rose: { bg: "bg-pink-100", text: "text-pink-700" },
  violet: { bg: "bg-violet-100", text: "text-violet-700" },
};
