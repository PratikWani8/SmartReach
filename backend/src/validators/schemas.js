import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  password: z.string().min(8),
  role: z.enum(['farmer', 'retailer', 'transporter']),
  profile: z.record(z.any()).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const productSchema = z.object({
  name: z.string().min(2),
  category: z.enum(['Vegetables', 'Fruits', 'Grains', 'Dairy', 'Pulses', 'Herbs', 'Other']),
  description: z.string().optional(),
  unit: z.enum(['kg', 'ton', 'crate', 'box', 'liter']).default('kg'),
  pricePerUnit: z.coerce.number().positive(),
  quantityAvailable: z.coerce.number().nonnegative(),
  lowStockThreshold: z.coerce.number().nonnegative().optional(),
  harvestDate: z.string(),
  expectedExpiryDate: z.string().optional(),
  estimatedShelfLifeDays: z.coerce.number().positive(),
  storageCondition: z.enum(['Ambient', 'Cool Dry', 'Refrigerated', 'Cold Chain']).default('Cool Dry'),
  farmLocation: z
    .object({
      address: z.string().optional(),
      city: z.string(),
      state: z.string().optional(),
      coordinates: z
        .object({
          lat: z.number(),
          lng: z.number(),
        })
        .optional(),
    })
    .optional(),
  images: z.array(z.string()).optional(),
});

export const orderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().positive(),
      })
    )
    .min(1),
  deliveryAddress: z
    .object({
      address: z.string().optional(),
      city: z.string(),
      state: z.string().optional(),
      coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
    })
    .optional(),
  requestedDeliveryDate: z.string().optional(),
  notes: z.string().optional(),
});

export const orderStatusSchema = z.object({
  status: z.enum(['confirmed', 'rejected', 'cancelled', 'in_transit', 'delivered']),
});

export const demandForecastSchema = z.object({
  productName: z.string().min(2),
  category: z.string().optional(),
  forecastPeriodDays: z.coerce.number().min(1).max(90).optional(),
  markets: z.array(z.string()).optional(),
  month: z.coerce.number().min(1).max(12).optional(),
  season: z.string().optional(),
});

export const spoilagePredictionSchema = z.object({
  productId: z.string().optional(),
  productName: z.string().optional(),
  category: z.string().optional(),
  harvestDate: z.string().optional(),
  estimatedShelfLifeDays: z.coerce.number().positive().optional(),
  storageCondition: z.enum(['Ambient', 'Cool Dry', 'Refrigerated', 'Cold Chain']).optional(),
  transitDurationHours: z.coerce.number().nonnegative().optional(),
  ambientTempC: z.coerce.number().optional(),
  humidityPercent: z.coerce.number().optional(),
});

export const shipmentCreateSchema = z.object({
  orderId: z.string().optional(),
  farmerId: z.string().optional(),
  retailerId: z.string().optional(),
  origin: z.object({
    address: z.string(),
    city: z.string(),
    coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
  }),
  destination: z.object({
    address: z.string(),
    city: z.string(),
    coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
  }),
  totalWeightKg: z.coerce.number().positive(),
  productSummary: z.string().min(2),
  storageRequirement: z.enum(['Ambient', 'Cool Dry', 'Refrigerated', 'Cold Chain']).optional(),
  priority: z.enum(['normal', 'high', 'urgent']).optional(),
  freshnessDeadline: z.string().optional(),
});

export const shipmentStatusSchema = z.object({
  status: z.enum([
    'Pending',
    'Confirmed',
    'Assigned',
    'Picked Up',
    'In Transit',
    'Arriving Soon',
    'Delivered',
    'Cancelled',
  ]),
  vehicleId: z.string().optional(),
  note: z.string().optional(),
  locationName: z.string().optional(),
  coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
  locationSource: z.enum(['driver_update', 'browser_gps', 'hub_checkin']).optional(),
});
