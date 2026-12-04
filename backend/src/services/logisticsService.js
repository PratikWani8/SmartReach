import crypto from 'crypto';
import axios from 'axios';
import { Shipment, ShipmentEvent } from '../models/Shipment.js';
import { Vehicle } from '../models/Vehicle.js';
import { RoutePlan, SharedLoad } from '../models/LogisticsModels.js';
import { Order } from '../models/Order.js';
import { TransporterProfile } from '../models/Profiles.js';
import { AppError } from '../utils/apiResponse.js';
import { CITY_COORDINATES, estimateRoadDistanceKm } from '../utils/geo.js';
import { env } from '../config/env.js';
import { createNotification } from './notificationService.js';
import { emitShipmentUpdate, emitToRole } from '../sockets/socketManager.js';
import { callRouteOptimization } from './aiGatewayService.js';

export async function createVehicle(transporterId, data) {
  return Vehicle.create({
    transporterId,
    registrationNumber: data.registrationNumber.toUpperCase(),
    vehicleType: data.vehicleType,
    capacityKg: Number(data.capacityKg),
    refrigerated: Boolean(data.refrigerated),
    costPerKm: Number(data.costPerKm || 1.45),
    fuelEfficiencyKmPerL: Number(data.fuelEfficiencyKmPerL || 8.5),
    currentCity: data.currentCity || 'Pune',
    currentCoordinates: CITY_COORDINATES[data.currentCity] || { lat: 18.5204, lng: 73.8567 },
  });
}

export async function listVehicles(user) {
  const filter = user.role === 'admin' ? {} : { transporterId: user._id };
  return Vehicle.find(filter).sort({ createdAt: -1 }).lean();
}

export async function createShipment(user, data) {
  const trackingCode = `SHP-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  const originCoords =
    data.origin?.coordinates || CITY_COORDINATES[data.origin?.city] || { lat: 19.9975, lng: 73.7898 };
  const destCoords =
    data.destination?.coordinates || CITY_COORDINATES[data.destination?.city] || { lat: 19.076, lng: 72.8777 };

  const distKm = estimateRoadDistanceKm(originCoords.lat, originCoords.lng, destCoords.lat, destCoords.lng);

  const shipment = await Shipment.create({
    trackingCode,
    orderId: data.orderId,
    farmerId: user.role === 'farmer' ? user._id : data.farmerId,
    retailerId: data.retailerId,
    origin: {
      address: data.origin.address,
      city: data.origin.city,
      coordinates: originCoords,
    },
    destination: {
      address: data.destination.address,
      city: data.destination.city,
      coordinates: destCoords,
    },
    totalWeightKg: Number(data.totalWeightKg),
    productSummary: data.productSummary,
    storageRequirement: data.storageRequirement || 'Cool Dry',
    status: 'Pending',
    priority: data.priority || 'normal',
    freshnessDeadline: data.freshnessDeadline ? new Date(data.freshnessDeadline) : new Date(Date.now() + 3 * 86400000),
    estimatedDistanceKm: distKm,
    estimatedDurationMin: Math.max(30, Math.round((distKm / 46) * 60)),
    estimatedCost: Math.round((25 + distKm * 1.45) * 100) / 100,
    estimatedDeliveryTime: new Date(Date.now() + Math.max(120, (distKm / 44) * 60) * 60000),
  });

  await ShipmentEvent.create({
    shipmentId: shipment._id,
    status: 'Pending',
    locationName: shipment.origin.city,
    coordinates: originCoords,
    note: 'Transportation request created.',
    updatedBy: user._id,
  });

  emitToRole('transporter', 'shipment:updated', shipment);
  return shipment;
}

export async function listShipments(user, query = {}) {
  const filter = {};
  if (user.role === 'farmer') filter.farmerId = user._id;
  else if (user.role === 'retailer') filter.retailerId = user._id;
  else if (user.role === 'transporter') {
    if (query.available === 'true') {
      filter.transporterId = { $exists: false };
      filter.status = { $in: ['Pending', 'Confirmed'] };
    } else {
      filter.transporterId = user._id;
    }
  }
  if (query.status) filter.status = query.status;

  return Shipment.find(filter)
    .populate('farmerId', 'name phone')
    .populate('retailerId', 'name phone')
    .populate('transporterId', 'name phone')
    .populate('vehicleId', 'registrationNumber vehicleType capacityKg')
    .populate('routePlanId')
    .sort({ createdAt: -1 })
    .lean();
}

export async function getShipmentDetails(shipmentId) {
  const shipment = await Shipment.findById(shipmentId)
    .populate('farmerId', 'name phone')
    .populate('retailerId', 'name phone')
    .populate('transporterId', 'name phone')
    .populate('vehicleId')
    .populate('routePlanId')
    .lean();
  if (!shipment) throw new AppError('Shipment not found.', 404);

  const events = await ShipmentEvent.find({ shipmentId }).sort({ timestamp: 1 }).lean();
  return { ...shipment, events };
}

export async function updateShipmentStatus(shipmentId, user, { status, vehicleId, note, locationName, coordinates, locationSource }) {
  const shipment = await Shipment.findById(shipmentId);
  if (!shipment) throw new AppError('Shipment not found.', 404);

  if (status === 'Assigned' && user.role === 'transporter') {
    if (shipment.transporterId && shipment.transporterId.toString() !== user._id.toString()) {
      throw new AppError('Shipment already assigned to another transporter.', 409);
    }
    shipment.transporterId = user._id;
    if (vehicleId) {
      shipment.vehicleId = vehicleId;
    } else {
      const defaultVehicle = await Vehicle.findOne({ transporterId: user._id });
      if (defaultVehicle) shipment.vehicleId = defaultVehicle._id;
    }
  } else if (
    user.role !== 'admin' &&
    shipment.transporterId?.toString() !== user._id.toString() &&
    shipment.farmerId?.toString() !== user._id.toString() &&
    shipment.retailerId?.toString() !== user._id.toString()
  ) {
    throw new AppError('Not authorized to update this shipment.', 403);
  }

  shipment.status = status;
  if (coordinates?.lat && coordinates?.lng) {
    shipment.currentLocation = {
      lat: coordinates.lat,
      lng: coordinates.lng,
      updatedAt: new Date(),
      source: locationSource || 'driver_update',
    };
  }
  await shipment.save();

  const event = await ShipmentEvent.create({
    shipmentId: shipment._id,
    status,
    locationName: locationName || shipment.origin.city,
    coordinates,
    note: note || `Status updated to ${status}`,
    updatedBy: user._id,
  });

  if (status === 'In Transit' && shipment.orderId) {
    await Order.findByIdAndUpdate(shipment.orderId, { status: 'in_transit' });
  }
  if (status === 'Delivered') {
    if (shipment.orderId) {
      await Order.findByIdAndUpdate(shipment.orderId, { status: 'delivered' });
    }
    if (shipment.transporterId) {
      await TransporterProfile.findOneAndUpdate(
        { userId: shipment.transporterId },
        { $inc: { completedDeliveries: 1, totalDistanceKm: shipment.estimatedDistanceKm } }
      );
    }
  }

  const notifMap = {
    Assigned: { type: 'shipment_assigned', title: `Transporter assigned (${shipment.trackingCode})` },
    'Picked Up': { type: 'shipment_picked_up', title: `Shipment picked up (${shipment.trackingCode})` },
    Delivered: { type: 'delivery_completed', title: `Shipment delivered (${shipment.trackingCode})` },
  };
  const notifMeta = notifMap[status];
  if (notifMeta) {
    await Promise.all([
      createNotification({
        userId: shipment.farmerId,
        type: notifMeta.type,
        title: notifMeta.title,
        message: note || `Shipment status is now ${status}.`,
        severity: status === 'Delivered' ? 'success' : 'info',
        link: '/dashboard/farmer/shipments',
      }),
      shipment.retailerId
        ? createNotification({
            userId: shipment.retailerId,
            type: notifMeta.type,
            title: notifMeta.title,
            message: note || `Shipment status is now ${status}.`,
            severity: status === 'Delivered' ? 'success' : 'info',
            link: '/dashboard/retailer/shipments',
          })
        : Promise.resolve(),
    ]);
  }

  emitShipmentUpdate(shipment, { shipment, latestEvent: event });
  return getShipmentDetails(shipment._id);
}

async function fetchOsrmTripSummary(stops) {
  try {
    if (stops.length < 2) return null;
    const coordStr = stops.map((s) => `${s.lng},${s.lat}`).join(';');
    const res = await axios.get(`${env.osrmBaseUrl}/route/v1/driving/${coordStr}`, {
      params: { overview: 'false' },
      timeout: 3500,
    });
    const route = res.data?.routes?.[0];
    if (!route) return null;
    return {
      distanceKm: Math.round((route.distance / 1000) * 10) / 10,
      durationMin: Math.round(route.duration / 60),
      source: 'OSRM Public Routing',
    };
  } catch {
    return null;
  }
}

export async function optimizeShipmentsRoute(user, { shipmentIds, vehicleId }) {
  const shipments = await Shipment.find({ _id: { $in: shipmentIds } }).lean();
  if (!shipments.length) throw new AppError('Select at least one shipment to optimize.', 400);

  const vehicle = vehicleId
    ? await Vehicle.findById(vehicleId).lean()
    : await Vehicle.findOne({ transporterId: user._id }).lean();

  const capacityKg = vehicle?.capacityKg || 3000;
  const depot = vehicle?.currentCoordinates || shipments[0].origin.coordinates;

  const stopsPayload = [];
  for (const s of shipments) {
    stopsPayload.push({
      id: `${s._id}:pickup`,
      label: `Pickup: ${s.origin.city} (${s.productSummary})`,
      stop_type: 'pickup',
      lat: s.origin.coordinates.lat,
      lng: s.origin.coordinates.lng,
      demand_kg: s.totalWeightKg,
      priority: s.priority || 'normal',
      max_time_min: s.freshnessDeadline
        ? Math.max(120, Math.round((new Date(s.freshnessDeadline).getTime() - Date.now()) / 60000))
        : 1440,
    });
    stopsPayload.push({
      id: `${s._id}:delivery`,
      label: `Dropoff: ${s.destination.city}`,
      stop_type: 'delivery',
      lat: s.destination.coordinates.lat,
      lng: s.destination.coordinates.lng,
      demand_kg: 0,
      priority: s.priority || 'normal',
      max_time_min: s.freshnessDeadline
        ? Math.max(180, Math.round((new Date(s.freshnessDeadline).getTime() - Date.now()) / 60000))
        : 1440,
    });
  }

  const aiPlan = await callRouteOptimization({
    depot: { lat: depot.lat, lng: depot.lng, label: vehicle?.currentCity || 'Carrier Depot' },
    vehicle_capacity_kg: capacityKg,
    cost_per_km: vehicle?.costPerKm || 1.45,
    stops: stopsPayload,
  });

  const osrmSummary = await fetchOsrmTripSummary(aiPlan.ordered_stops);

  const routePlan = await RoutePlan.create({
    createdBy: user._id,
    vehicleId: vehicle?._id,
    shipmentIds: shipments.map((s) => s._id),
    stops: aiPlan.ordered_stops.map((st, idx) => ({
      stopOrder: idx,
      label: st.label,
      stopType: st.stop_type,
      city: st.label,
      lat: st.lat,
      lng: st.lng,
      demandKg: st.demand_kg,
      priority: st.priority,
      estimatedArrivalMin: st.estimated_arrival_min,
    })),
    totalDistanceKm: osrmSummary?.distanceKm || aiPlan.total_distance_km,
    estimatedDurationMin: osrmSummary?.durationMin || aiPlan.estimated_duration_min,
    capacityUtilizationPercent: aiPlan.capacity_utilization_percent,
    estimatedCost: aiPlan.estimated_cost,
    distanceSource: osrmSummary?.source || aiPlan.distance_source,
    solverVersion: aiPlan.solver_version,
  });

  await Shipment.updateMany(
    { _id: { $in: shipmentIds } },
    { routePlanId: routePlan._id }
  );

  return routePlan;
}

export async function createSharedLoad(user, data) {
  const shipment = await Shipment.findById(data.shipmentId);
  if (!shipment) throw new AppError('Shipment not found.', 404);
  if (user.role !== 'admin' && shipment.farmerId.toString() !== user._id.toString()) {
    throw new AppError('Only the owning farmer can publish a shipment to shared transport.', 403);
  }

  const maxCapacityKg = Number(data.maxCapacityKg || 3000);
  if (shipment.totalWeightKg > maxCapacityKg) {
    throw new AppError('Shipment weight exceeds shared vehicle capacity.', 400);
  }

  const soloCost = shipment.estimatedCost || Math.round((25 + shipment.estimatedDistanceKm * 1.45) * 100) / 100;
  const loadCode = `SHL-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  const sharedLoad = await SharedLoad.create({
    loadCode,
    corridorName: `${shipment.origin.city} → ${shipment.destination.city} Corridor`,
    maxCapacityKg,
    currentLoadKg: shipment.totalWeightKg,
    compatibilityCategory: shipment.storageRequirement,
    departureWindowStart: new Date(data.departureWindowStart || Date.now()),
    departureWindowEnd: new Date(data.departureWindowEnd || Date.now() + 2 * 86400000),
    freshnessCutoff: shipment.freshnessDeadline || new Date(Date.now() + 3 * 86400000),
    originCenter: {
      city: shipment.origin.city,
      lat: shipment.origin.coordinates.lat,
      lng: shipment.origin.coordinates.lng,
    },
    destinationCenter: {
      city: shipment.destination.city,
      lat: shipment.destination.coordinates.lat,
      lng: shipment.destination.coordinates.lng,
    },
    status: 'open',
    totalEstimatedCost: soloCost,
    estimatedSoloCostSum: soloCost,
    estimatedSavingsPercent: 0,
    participants: [
      {
        farmerId: shipment.farmerId,
        shipmentId: shipment._id,
        productName: shipment.productSummary,
        quantityKg: shipment.totalWeightKg,
        pickupCity: shipment.origin.city,
        destinationCity: shipment.destination.city,
        allocatedCost: soloCost,
        soloEstimatedCost: soloCost,
        savingsAmount: 0,
      },
    ],
  });

  shipment.sharedLoadId = sharedLoad._id;
  await shipment.save();

  emitToRole('farmer', 'sharedload:updated', sharedLoad);
  emitToRole('transporter', 'sharedload:updated', sharedLoad);
  return sharedLoad;
}

export async function listSharedLoads() {
  return SharedLoad.find()
    .populate('transporterId', 'name phone')
    .populate('participants.farmerId', 'name')
    .sort({ createdAt: -1 })
    .lean();
}

export async function joinSharedLoad(loadId, user, { shipmentId }) {
  const [sharedLoad, shipment] = await Promise.all([
    SharedLoad.findById(loadId),
    Shipment.findById(shipmentId),
  ]);

  if (!sharedLoad) throw new AppError('Shared load not found.', 404);
  if (!shipment) throw new AppError('Shipment not found.', 404);
  if (user.role !== 'admin' && shipment.farmerId.toString() !== user._id.toString()) {
    throw new AppError('You can only add your own shipment.', 403);
  }
  if (!['open', 'matched'].includes(sharedLoad.status)) {
    throw new AppError('This shared load is no longer accepting participants.', 400);
  }
  if (sharedLoad.participants.some((p) => p.shipmentId.toString() === shipment._id.toString())) {
    throw new AppError('Shipment is already part of this shared load.', 409);
  }

  // Compatibility checks (Rules: capacity, storage compatibility, pickup/destination proximity, deadlines)
  if (sharedLoad.currentLoadKg + shipment.totalWeightKg > sharedLoad.maxCapacityKg) {
    throw new AppError('Adding this shipment exceeds the shared vehicle capacity.', 400);
  }
  if (shipment.storageRequirement !== sharedLoad.compatibilityCategory) {
    throw new AppError(
      `Incompatible storage requirement: shipment needs ${shipment.storageRequirement}, shared load is ${sharedLoad.compatibilityCategory}.`,
      400
    );
  }
  const pickupDist = estimateRoadDistanceKm(
    sharedLoad.originCenter.lat,
    sharedLoad.originCenter.lng,
    shipment.origin.coordinates.lat,
    shipment.origin.coordinates.lng
  );
  if (pickupDist > 120) {
    throw new AppError(`Pickup origin is too far (${pickupDist} km) from corridor origin.`, 400);
  }
  if (
    shipment.freshnessDeadline &&
    new Date(shipment.freshnessDeadline) < new Date(sharedLoad.departureWindowStart)
  ) {
    throw new AppError('Shipment freshness deadline expires before the shared departure window.', 400);
  }

  const soloCost = shipment.estimatedCost || Math.round((25 + shipment.estimatedDistanceKm * 1.45) * 100) / 100;
  sharedLoad.participants.push({
    farmerId: shipment.farmerId,
    shipmentId: shipment._id,
    productName: shipment.productSummary,
    quantityKg: shipment.totalWeightKg,
    pickupCity: shipment.origin.city,
    destinationCity: shipment.destination.city,
    allocatedCost: 0,
    soloEstimatedCost: soloCost,
    savingsAmount: 0,
  });

  sharedLoad.currentLoadKg += shipment.totalWeightKg;
  sharedLoad.estimatedSoloCostSum =
    Math.round(sharedLoad.participants.reduce((s, p) => s + p.soloEstimatedCost, 0) * 100) / 100;

  // Consolidated trip cost: base route + 15% multi-stop detour allowance (instead of N separate base trips)
  const maxSolo = Math.max(...sharedLoad.participants.map((p) => p.soloEstimatedCost));
  sharedLoad.totalEstimatedCost =
    Math.round((maxSolo + (sharedLoad.participants.length - 1) * 18) * 100) / 100;

  // Transparent proportional cost allocation by weight share
  for (const p of sharedLoad.participants) {
    const share = p.quantityKg / sharedLoad.currentLoadKg;
    p.allocatedCost = Math.round(sharedLoad.totalEstimatedCost * share * 100) / 100;
    p.savingsAmount = Math.max(0, Math.round((p.soloEstimatedCost - p.allocatedCost) * 100) / 100);
  }

  sharedLoad.estimatedSavingsPercent = Math.max(
    0,
    Math.round(
      ((sharedLoad.estimatedSoloCostSum - sharedLoad.totalEstimatedCost) /
        sharedLoad.estimatedSoloCostSum) *
        100
    )
  );
  sharedLoad.status = 'matched';
  await sharedLoad.save();

  shipment.sharedLoadId = sharedLoad._id;
  await shipment.save();

  for (const p of sharedLoad.participants) {
    await createNotification({
      userId: p.farmerId,
      type: 'shared_transport',
      title: `Shared Load ${sharedLoad.loadCode} updated`,
      message: `Combined load at ${sharedLoad.currentLoadKg}/${sharedLoad.maxCapacityKg} kg. Estimated freight savings: ${sharedLoad.estimatedSavingsPercent}%.`,
      severity: 'success',
      link: '/dashboard/farmer/shared-logistics',
    });
  }

  return sharedLoad;
}

export async function updateSharedLoadStatus(loadId, user, { status, vehicleId }) {
  const sharedLoad = await SharedLoad.findById(loadId);
  if (!sharedLoad) throw new AppError('Shared load not found.', 404);

  if (status === 'assigned' && user.role === 'transporter') {
    sharedLoad.transporterId = user._id;
    if (vehicleId) sharedLoad.vehicleId = vehicleId;
  } else if (
    user.role !== 'admin' &&
    sharedLoad.transporterId?.toString() !== user._id.toString()
  ) {
    throw new AppError('Not authorized to update shared load status.', 403);
  }

  sharedLoad.status = status;
  await sharedLoad.save();

  const shipmentStatusMap = {
    assigned: 'Assigned',
    in_transit: 'In Transit',
    completed: 'Delivered',
  };
  const mappedStatus = shipmentStatusMap[status];
  if (mappedStatus) {
    const sIds = sharedLoad.participants.map((p) => p.shipmentId);
    await Shipment.updateMany(
      { _id: { $in: sIds } },
      {
        status: mappedStatus,
        ...(sharedLoad.transporterId ? { transporterId: sharedLoad.transporterId } : {}),
        ...(sharedLoad.vehicleId ? { vehicleId: sharedLoad.vehicleId } : {}),
      }
    );
  }

  return sharedLoad;
}
