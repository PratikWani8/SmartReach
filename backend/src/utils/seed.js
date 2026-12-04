import { fileURLToPath } from 'url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { FarmerProfile, RetailerProfile, TransporterProfile } from '../models/Profiles.js';
import { Vehicle } from '../models/Vehicle.js';
import { Product, Inventory } from '../models/ProductInventory.js';
import { Order } from '../models/Order.js';
import { Shipment, ShipmentEvent } from '../models/Shipment.js';
import { MarketDemand, DemandForecast, SpoilagePrediction } from '../models/AIModels.js';
import { SharedLoad } from '../models/LogisticsModels.js';
import { Notification } from '../models/GovernanceModels.js';
import { createBatchRecord } from '../services/traceabilityService.js';

export async function seedDatabaseIfEmpty() {
  const existingCount = await User.countDocuments();
  if (existingCount > 0) {
    return false;
  }

  console.log('[Seed] Populating SmartReach demonstration dataset...');
  const passwordHash = await User.hashPassword('SmartReach@2026');

  const [farmer1, farmer2, retailer, transporter, admin] = await User.create([
    {
      name: 'Aarav Deshmukh',
      email: 'farmer@smartreach.org',
      phone: '+91 98220 11223',
      passwordHash,
      role: 'farmer',
      status: 'active',
      verified: true,
    },
    {
      name: 'Meera Kulkarni',
      email: 'meera.farm@smartreach.org',
      phone: '+91 98220 44556',
      passwordHash,
      role: 'farmer',
      status: 'active',
      verified: true,
    },
    {
      name: 'FreshBasket Retail Hub',
      email: 'retailer@smartreach.org',
      phone: '+91 98190 77889',
      passwordHash,
      role: 'retailer',
      status: 'active',
      verified: true,
    },
    {
      name: 'Sahyadri Cold Freight',
      email: 'transporter@smartreach.org',
      phone: '+91 97650 33445',
      passwordHash,
      role: 'transporter',
      status: 'active',
      verified: true,
    },
    {
      name: 'SmartReach Operations Admin',
      email: 'admin@smartreach.org',
      phone: '+91 98000 00001',
      passwordHash,
      role: 'admin',
      status: 'active',
      verified: true,
    },
  ]);

  await FarmerProfile.create([
    {
      userId: farmer1._id,
      farmName: 'Godavari Valley Produce',
      farmLocation: 'Nashik, Maharashtra',
      farmSizeAcres: 18,
      address: 'Plot 14, Pimpalgaon Agri Cluster, Nashik',
      coordinates: { lat: 19.9975, lng: 73.7898 },
      primaryCrops: ['Tomatoes', 'Onions', 'Spinach'],
    },
    {
      userId: farmer2._id,
      farmName: 'Deccan Harvest Co-op',
      farmLocation: 'Nashik, Maharashtra',
      farmSizeAcres: 12,
      address: 'Sector 4, Sinnar Road, Nashik',
      coordinates: { lat: 19.845, lng: 73.998 },
      primaryCrops: ['Grapes', 'Capsicum'],
    },
  ]);

  await RetailerProfile.create({
    userId: retailer._id,
    businessName: 'FreshBasket Metro Market',
    businessLocation: 'Mumbai, Maharashtra',
    businessType: 'Supermarket',
    address: 'Vashi APMC Sector 19, Navi Mumbai',
    coordinates: { lat: 19.076, lng: 72.8777 },
  });

  await TransporterProfile.create({
    userId: transporter._id,
    companyName: 'Sahyadri Cold Freight',
    operatingLocations: ['Nashik', 'Pune', 'Mumbai', 'Nagpur'],
    licenseNumber: 'MH-15-TR-4482',
    baseCoordinates: { lat: 19.5, lng: 73.5 },
    completedDeliveries: 14,
    totalDistanceKm: 2380,
  });

  const [vehicle1, vehicle2] = await Vehicle.create([
    {
      transporterId: transporter._id,
      registrationNumber: 'MH-15-SR-2041',
      vehicleType: 'Refrigerated Van',
      capacityKg: 3500,
      refrigerated: true,
      costPerKm: 1.5,
      fuelEfficiencyKmPerL: 8.2,
      availabilityStatus: 'available',
      currentCity: 'Nashik',
      currentCoordinates: { lat: 19.9975, lng: 73.7898 },
    },
    {
      transporterId: transporter._id,
      registrationNumber: 'MH-12-SR-8810',
      vehicleType: 'Medium Truck',
      capacityKg: 5000,
      refrigerated: false,
      costPerKm: 1.35,
      fuelEfficiencyKmPerL: 7.4,
      availabilityStatus: 'available',
      currentCity: 'Pune',
      currentCoordinates: { lat: 18.5204, lng: 73.8567 },
    },
  ]);

  const now = Date.now();
  const [p1, p2, p3, p4] = await Product.create([
    {
      farmerId: farmer1._id,
      name: 'Roma Tomatoes',
      category: 'Vegetables',
      description: 'Vine-ripened Grade-A tomatoes packed in ventilated 25kg crates.',
      unit: 'kg',
      pricePerUnit: 28,
      harvestDate: new Date(now - 2 * 86400000),
      expectedExpiryDate: new Date(now + 5 * 86400000),
      estimatedShelfLifeDays: 7,
      farmLocation: {
        address: 'Plot 14, Pimpalgaon Agri Cluster',
        city: 'Nashik',
        state: 'Maharashtra',
        coordinates: { lat: 19.9975, lng: 73.7898 },
      },
      storageCondition: 'Cool Dry',
      availabilityStatus: 'available',
    },
    {
      farmerId: farmer1._id,
      name: 'Baby Spinach',
      category: 'Herbs',
      description: 'Pre-cooled leafy spinach harvested early morning.',
      unit: 'kg',
      pricePerUnit: 42,
      harvestDate: new Date(now - 2.5 * 86400000),
      expectedExpiryDate: new Date(now + 1.5 * 86400000),
      estimatedShelfLifeDays: 4,
      farmLocation: {
        address: 'Plot 14, Pimpalgaon Agri Cluster',
        city: 'Nashik',
        state: 'Maharashtra',
        coordinates: { lat: 19.9975, lng: 73.7898 },
      },
      storageCondition: 'Refrigerated',
      availabilityStatus: 'low_stock',
    },
    {
      farmerId: farmer1._id,
      name: 'Red Onions',
      category: 'Vegetables',
      description: 'Cured Nashik red onions sorted for wholesale dispatch.',
      unit: 'kg',
      pricePerUnit: 22,
      harvestDate: new Date(now - 4 * 86400000),
      expectedExpiryDate: new Date(now + 26 * 86400000),
      estimatedShelfLifeDays: 30,
      farmLocation: {
        address: 'Plot 14, Pimpalgaon Agri Cluster',
        city: 'Nashik',
        state: 'Maharashtra',
        coordinates: { lat: 19.9975, lng: 73.7898 },
      },
      storageCondition: 'Ambient',
      availabilityStatus: 'available',
    },
    {
      farmerId: farmer2._id,
      name: 'Thompson Seedless Grapes',
      category: 'Fruits',
      description: 'Export-grade table grapes pre-chilled for cold transit.',
      unit: 'kg',
      pricePerUnit: 68,
      harvestDate: new Date(now - 1 * 86400000),
      expectedExpiryDate: new Date(now + 9 * 86400000),
      estimatedShelfLifeDays: 10,
      farmLocation: {
        address: 'Sector 4, Sinnar Road',
        city: 'Nashik',
        state: 'Maharashtra',
        coordinates: { lat: 19.845, lng: 73.998 },
      },
      storageCondition: 'Refrigerated',
      availabilityStatus: 'available',
    },
  ]);

  await Inventory.create([
    {
      productId: p1._id,
      farmerId: farmer1._id,
      quantityAvailable: 950,
      quantityReserved: 300,
      lowStockThreshold: 100,
      history: [{ action: 'initial', delta: 1250, quantityAfter: 1250, note: 'Harvest batch logged', actorId: farmer1._id }],
    },
    {
      productId: p2._id,
      farmerId: farmer1._id,
      quantityAvailable: 45,
      quantityReserved: 0,
      lowStockThreshold: 60,
      history: [{ action: 'initial', delta: 45, quantityAfter: 45, note: 'Morning cut logged', actorId: farmer1._id }],
    },
    {
      productId: p3._id,
      farmerId: farmer1._id,
      quantityAvailable: 2400,
      quantityReserved: 0,
      lowStockThreshold: 300,
      history: [{ action: 'initial', delta: 2400, quantityAfter: 2400, note: 'Cured stock logged', actorId: farmer1._id }],
    },
    {
      productId: p4._id,
      farmerId: farmer2._id,
      quantityAvailable: 700,
      quantityReserved: 200,
      lowStockThreshold: 100,
      history: [{ action: 'initial', delta: 900, quantityAfter: 900, note: 'Cold room stock', actorId: farmer2._id }],
    },
  ]);

  await MarketDemand.create([
    {
      marketName: 'Mumbai Vashi APMC',
      city: 'Mumbai',
      coordinates: { lat: 19.076, lng: 72.8777 },
      productName: 'Tomatoes',
      category: 'Vegetables',
      historicalVolumeKg: 1450,
      averagePricePerKg: 35,
      season: 'Winter',
    },
    {
      marketName: 'Pune Market Yard',
      city: 'Pune',
      coordinates: { lat: 18.5204, lng: 73.8567 },
      productName: 'Tomatoes',
      category: 'Vegetables',
      historicalVolumeKg: 980,
      averagePricePerKg: 31,
      season: 'Winter',
    },
    {
      marketName: 'Nagpur Kalamna Hub',
      city: 'Nagpur',
      coordinates: { lat: 21.1458, lng: 79.0882 },
      productName: 'Tomatoes',
      category: 'Vegetables',
      historicalVolumeKg: 820,
      averagePricePerKg: 29,
      season: 'Winter',
    },
    {
      marketName: 'Nashik Regional Mandi',
      city: 'Nashik',
      coordinates: { lat: 19.9975, lng: 73.7898 },
      productName: 'Tomatoes',
      category: 'Vegetables',
      historicalVolumeKg: 540,
      averagePricePerKg: 24,
      season: 'Winter',
    },
    {
      marketName: 'Mumbai Vashi APMC',
      city: 'Mumbai',
      coordinates: { lat: 19.076, lng: 72.8777 },
      productName: 'Spinach',
      category: 'Herbs',
      historicalVolumeKg: 620,
      averagePricePerKg: 48,
      season: 'Winter',
    },
    {
      marketName: 'Pune Market Yard',
      city: 'Pune',
      coordinates: { lat: 18.5204, lng: 73.8567 },
      productName: 'Grapes',
      category: 'Fruits',
      historicalVolumeKg: 1120,
      averagePricePerKg: 76,
      season: 'Winter',
    },
  ]);

  const order1 = await Order.create({
    orderNumber: 'ORD-SR-1001',
    retailerId: retailer._id,
    farmerId: farmer1._id,
    items: [
      {
        productId: p1._id,
        productName: p1.name,
        quantity: 300,
        unit: 'kg',
        unitPrice: 28,
        subtotal: 8400,
      },
    ],
    totalAmount: 8400,
    status: 'confirmed',
    deliveryAddress: {
      address: 'Vashi APMC Sector 19, Navi Mumbai',
      city: 'Mumbai',
      state: 'Maharashtra',
      coordinates: { lat: 19.076, lng: 72.8777 },
    },
    requestedDeliveryDate: new Date(now + 2 * 86400000),
    notes: 'Prefer morning dock delivery before 9 AM.',
  });

  const [shipment1, shipment2] = await Shipment.create([
    {
      trackingCode: 'SHP-SR-9001',
      orderId: order1._id,
      farmerId: farmer1._id,
      retailerId: retailer._id,
      transporterId: transporter._id,
      vehicleId: vehicle1._id,
      origin: p1.farmLocation,
      destination: {
        address: 'Vashi APMC Sector 19, Navi Mumbai',
        city: 'Mumbai',
        coordinates: { lat: 19.076, lng: 72.8777 },
      },
      totalWeightKg: 300,
      productSummary: '300 kg Roma Tomatoes',
      storageRequirement: 'Cool Dry',
      status: 'In Transit',
      priority: 'high',
      freshnessDeadline: p1.expectedExpiryDate,
      estimatedDistanceKm: 168,
      estimatedDurationMin: 215,
      estimatedCost: 268.6,
      estimatedDeliveryTime: new Date(now + 3 * 3600000),
      currentLocation: { lat: 19.52, lng: 73.32, updatedAt: new Date(), source: 'driver_update' },
    },
    {
      trackingCode: 'SHP-SR-9002',
      farmerId: farmer2._id,
      retailerId: retailer._id,
      origin: p4.farmLocation,
      destination: {
        address: 'Vashi APMC Sector 19, Navi Mumbai',
        city: 'Mumbai',
        coordinates: { lat: 19.076, lng: 72.8777 },
      },
      totalWeightKg: 200,
      productSummary: '200 kg Thompson Seedless Grapes',
      storageRequirement: 'Refrigerated',
      status: 'Confirmed',
      priority: 'normal',
      freshnessDeadline: p4.expectedExpiryDate,
      estimatedDistanceKm: 175,
      estimatedDurationMin: 225,
      estimatedCost: 278.75,
      estimatedDeliveryTime: new Date(now + 18 * 3600000),
    },
  ]);

  order1.shipmentId = shipment1._id;
  const batch1 = await createBatchRecord({
    productId: p1._id,
    orderId: order1._id,
    shipmentId: shipment1._id,
    farmerId: farmer1._id,
    retailerId: retailer._id,
    quantity: 300,
    storageNotes: 'Cool dry crates maintained at Nashik packing shed',
  });
  order1.batchId = batch1._id;
  await order1.save();

  await ShipmentEvent.create([
    {
      shipmentId: shipment1._id,
      status: 'Confirmed',
      locationName: 'Nashik',
      coordinates: { lat: 19.9975, lng: 73.7898 },
      note: 'Order confirmed and queued for dispatch.',
      updatedBy: farmer1._id,
      timestamp: new Date(now - 5 * 3600000),
    },
    {
      shipmentId: shipment1._id,
      status: 'Picked Up',
      locationName: 'Pimpalgaon Cluster',
      coordinates: { lat: 19.9975, lng: 73.7898 },
      note: 'Loaded onto MH-15-SR-2041.',
      updatedBy: transporter._id,
      timestamp: new Date(now - 3 * 3600000),
    },
    {
      shipmentId: shipment1._id,
      status: 'In Transit',
      locationName: 'Igatpuri Highway',
      coordinates: { lat: 19.52, lng: 73.32 },
      note: 'En route to Mumbai Vashi APMC.',
      updatedBy: transporter._id,
      timestamp: new Date(now - 1 * 3600000),
    },
  ]);

  await SharedLoad.create({
    loadCode: 'SHL-NSK-MUM-01',
    corridorName: 'Nashik → Mumbai Corridor',
    transporterId: transporter._id,
    vehicleId: vehicle1._id,
    maxCapacityKg: 3500,
    currentLoadKg: 500,
    compatibilityCategory: 'Cool Dry',
    departureWindowStart: new Date(now + 4 * 3600000),
    departureWindowEnd: new Date(now + 14 * 3600000),
    freshnessCutoff: new Date(now + 4 * 86400000),
    originCenter: { city: 'Nashik', lat: 19.9975, lng: 73.7898 },
    destinationCenter: { city: 'Mumbai', lat: 19.076, lng: 72.8777 },
    status: 'matched',
    totalEstimatedCost: 286.6,
    estimatedSoloCostSum: 547.35,
    estimatedSavingsPercent: 48,
    participants: [
      {
        farmerId: farmer1._id,
        shipmentId: shipment1._id,
        productName: '300 kg Roma Tomatoes',
        quantityKg: 300,
        pickupCity: 'Nashik',
        destinationCity: 'Mumbai',
        allocatedCost: 171.96,
        soloEstimatedCost: 268.6,
        savingsAmount: 96.64,
      },
      {
        farmerId: farmer2._id,
        shipmentId: shipment2._id,
        productName: '200 kg Grapes',
        quantityKg: 200,
        pickupCity: 'Nashik',
        destinationCity: 'Mumbai',
        allocatedCost: 114.64,
        soloEstimatedCost: 278.75,
        savingsAmount: 164.11,
      },
    ],
  });

  await DemandForecast.create({
    requestedBy: farmer1._id,
    productName: 'Tomatoes',
    category: 'Vegetables',
    forecastPeriodDays: 7,
    marketForecasts: [
      { marketName: 'Mumbai Vashi APMC', city: 'Mumbai', predictedDemandKg: 1480, currentSupplyKg: 950, trend: 'rising', confidenceScore: 0.87, estimatedPricePerKg: 35 },
      { marketName: 'Pune Market Yard', city: 'Pune', predictedDemandKg: 990, currentSupplyKg: 760, trend: 'stable', confidenceScore: 0.84, estimatedPricePerKg: 31 },
      { marketName: 'Nagpur Kalamna Hub', city: 'Nagpur', predictedDemandKg: 790, currentSupplyKg: 620, trend: 'stable', confidenceScore: 0.81, estimatedPricePerKg: 29 },
    ],
    topMarket: 'Mumbai',
    recommendation: 'Mumbai Vashi APMC shows the highest predicted 7-day demand (1,480 kg) with rising price momentum.',
    importantFactors: [
      { factor: 'Seasonal Demand Index', impact: 'High positive' },
      { factor: 'Historical Hub Velocity', impact: 'Primary driver' },
    ],
    modelVersion: 'smartreach-demand-xgb-v1.0',
    isBaselineEstimate: false,
  });

  await SpoilagePrediction.create([
    {
      requestedBy: farmer1._id,
      productId: p2._id,
      productName: 'Baby Spinach',
      spoilageRiskPercent: 72.4,
      remainingShelfLifeDays: 1.5,
      freshnessCategory: 'High Risk',
      riskFactors: ['Short crop baseline shelf life (4 days)', '2.5 days elapsed since harvest'],
      recommendedAction: 'Prioritize immediate dispatch and maintain refrigerated transit.',
      isEstimateOnly: true,
      modelVersion: 'smartreach-spoilage-gb-v1.0',
    },
    {
      requestedBy: farmer1._id,
      productId: p1._id,
      productName: 'Roma Tomatoes',
      spoilageRiskPercent: 34.2,
      remainingShelfLifeDays: 5.0,
      freshnessCategory: 'Moderate',
      riskFactors: ['Cool Dry storage extends stability', '2 days elapsed since harvest'],
      recommendedAction: 'Schedule dispatch within 48 hours and avoid ambient delays.',
      isEstimateOnly: true,
      modelVersion: 'smartreach-spoilage-gb-v1.0',
    },
  ]);

  await Notification.create([
    {
      userId: farmer1._id,
      type: 'high_spoilage_risk',
      title: 'High Risk spoilage alert: Baby Spinach',
      message: 'Estimated remaining shelf life is 1.5 days. Prioritize dispatch.',
      severity: 'warning',
      link: '/dashboard/farmer/spoilage',
    },
    {
      userId: farmer1._id,
      type: 'shared_transport',
      title: 'Shared Load SHL-NSK-MUM-01 active',
      message: 'Combined Nashik → Mumbai corridor shows 48% estimated transport savings.',
      severity: 'success',
      link: '/dashboard/farmer/shared-logistics',
    },
    {
      userId: retailer._id,
      type: 'shipment_picked_up',
      title: 'Shipment SHP-SR-9001 In Transit',
      message: '300 kg Roma Tomatoes en route from Nashik to Mumbai.',
      severity: 'info',
      link: '/dashboard/retailer/shipments',
    },
  ]);

  console.log('[Seed] Demonstration dataset created.');
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  connectDatabase()
    .then(() => seedDatabaseIfEmpty())
    .then(() => disconnectDatabase())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
