export type UserRole = 'farmer' | 'retailer' | 'transporter' | 'admin';

export type AccountStatus = 'pending' | 'active' | 'suspended';

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  verified: boolean;
  avatarUrl?: string;
  notificationPreferences?: {
    orders: boolean;
    shipments: boolean;
    spoilage: boolean;
    marketOpportunities: boolean;
  };
  profile?: Record<string, any>;
  createdAt: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Product {
  _id: string;
  farmerId: {
    _id: string;
    name: string;
    phone?: string;
    email?: string;
  } | string;
  name: string;
  category: 'Vegetables' | 'Fruits' | 'Grains' | 'Dairy' | 'Pulses' | 'Herbs' | 'Other';
  description: string;
  unit: 'kg' | 'ton' | 'crate' | 'box' | 'liter';
  pricePerUnit: number;
  harvestDate: string;
  expectedExpiryDate: string;
  estimatedShelfLifeDays: number;
  farmLocation: {
    address: string;
    city: string;
    state: string;
    coordinates: Coordinates;
  };
  storageCondition: 'Ambient' | 'Cool Dry' | 'Refrigerated' | 'Cold Chain';
  images: string[];
  availabilityStatus: 'available' | 'low_stock' | 'out_of_stock' | 'expired';
  inventory?: {
    _id: string;
    quantityAvailable: number;
    quantityReserved: number;
    lowStockThreshold: number;
  };
  latestSpoilage?: SpoilagePrediction;
  createdAt: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  retailerId: any;
  farmerId: any;
  items: Array<{
    productId: any;
    productName: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    subtotal: number;
  }>;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'in_transit' | 'delivered';
  deliveryAddress: {
    address: string;
    city: string;
    state: string;
    coordinates: Coordinates;
  };
  requestedDeliveryDate: string;
  notes?: string;
  batchId?: any;
  shipmentId?: any;
  createdAt: string;
}

export type ShipmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Assigned'
  | 'Picked Up'
  | 'In Transit'
  | 'Arriving Soon'
  | 'Delivered'
  | 'Cancelled';

export interface Shipment {
  _id: string;
  trackingCode: string;
  orderId: any;
  farmerId: any;
  retailerId: any;
  transporterId?: any;
  vehicleId?: any;
  sharedLoadId?: any;
  origin: {
    address: string;
    city: string;
    coordinates: Coordinates;
  };
  destination: {
    address: string;
    city: string;
    coordinates: Coordinates;
  };
  totalWeightKg: number;
  productSummary: string;
  storageRequirement?: string;
  status: ShipmentStatus;
  priority: 'normal' | 'high' | 'urgent';
  estimatedDistanceKm: number;
  estimatedDurationMin: number;
  estimatedCost: number;
  estimatedDeliveryTime?: string;
  currentLocation?: Coordinates & { updatedAt?: string; source?: string };
  routePlanId?: any;
  createdAt: string;
}

export interface DemandForecast {
  _id?: string;
  productName: string;
  category: string;
  forecastPeriodDays: number;
  marketForecasts: Array<{
    marketName: string;
    city: string;
    predictedDemandKg: number;
    currentSupplyKg?: number;
    trend: 'rising' | 'stable' | 'declining';
    confidenceScore: number;
    estimatedPricePerKg: number;
  }>;
  topMarket: string;
  recommendation: string;
  modelVersion: string;
  isBaselineEstimate: boolean;
  importantFactors: Array<{ factor: string; impact: string }>;
  createdAt?: string;
}

export interface SpoilagePrediction {
  _id?: string;
  productId?: string;
  productName: string;
  spoilageRiskPercent: number;
  remainingShelfLifeDays: number;
  freshnessCategory: 'Fresh' | 'Moderate' | 'High Risk' | 'Critical';
  riskFactors: string[];
  recommendedAction: string;
  isEstimateOnly: boolean;
  disclaimer: string;
  modelVersion: string;
  createdAt?: string;
}

export interface SharedLoad {
  _id: string;
  loadCode: string;
  corridorName: string;
  transporterId?: any;
  vehicleId?: any;
  maxCapacityKg: number;
  currentLoadKg: number;
  status: 'open' | 'matched' | 'assigned' | 'in_transit' | 'completed' | 'cancelled';
  departureWindowStart: string;
  departureWindowEnd: string;
  compatibilityCategory: string;
  totalEstimatedCost: number;
  estimatedSoloCostSum: number;
  estimatedSavingsPercent: number;
  participants: Array<{
    farmerId: any;
    shipmentId: any;
    productName: string;
    quantityKg: number;
    pickupCity: string;
    destinationCity: string;
    allocatedCost: number;
    soloEstimatedCost: number;
    savingsAmount: number;
  }>;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  read: boolean;
  link?: string;
  createdAt: string;
}
