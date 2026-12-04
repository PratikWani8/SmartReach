import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import axios from 'axios';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { aiClient } from '../src/services/aiGatewayService.js';

let replSet;
let app;

// Stub outbound HTTP calls on aiClient so integration tests run deterministically
// while exercising the full Express + Mongoose + MongoDB transaction pipeline
vi.spyOn(aiClient, 'post').mockImplementation(async (url, payload) => {
    if (url.includes('/api/demand/forecast')) {
      return {
        data: {
          product_name: payload.product_name,
          category: payload.category,
          forecast_period_days: payload.forecast_period_days,
          market_forecasts: [
            {
              market_name: 'Mumbai Vashi APMC',
              city: 'Mumbai',
              predicted_demand_kg: 1420,
              current_supply_kg: 900,
              trend: 'rising',
              confidence_score: 0.88,
              estimated_price_per_kg: 35,
            },
          ],
          top_market: 'Mumbai',
          recommendation: 'Mumbai Vashi APMC has highest predicted demand.',
          important_factors: [{ factor: 'Historical Hub Volume', impact: 'Primary driver' }],
          model_version: 'smartreach-demand-xgb-v1.0',
          is_baseline_estimate: false,
        },
      };
    }
    if (url.includes('/api/spoilage/predict')) {
      return {
        data: {
          product_name: payload.product_name,
          spoilage_risk_percent: 38.5,
          remaining_shelf_life_days: 4.5,
          freshness_category: 'Moderate',
          risk_factors: ['2 days elapsed since harvest'],
          recommended_action: 'Prioritize dispatch within 48 hours.',
          is_estimate_only: true,
          disclaimer: 'Software-based estimate.',
          model_version: 'smartreach-spoilage-gb-v1.0',
        },
      };
    }
    if (url.includes('/api/market/recommend')) {
      return {
        data: {
          product_name: payload.product_name,
          best_market: 'Mumbai Vashi APMC',
          recommendations: [
            {
              market_name: 'Mumbai Vashi APMC',
              city: 'Mumbai',
              estimated_net_revenue: 17200,
              delivery_feasible: true,
            },
          ],
          note: 'Optimized net revenue and freshness.',
        },
      };
    }
    if (url.includes('/api/optimization/route')) {
      return {
        data: {
          ordered_stops: [
            { label: 'Depot', stop_type: 'depot', lat: 19.99, lng: 73.78, demand_kg: 0, priority: 'normal', estimated_arrival_min: 0 },
            ...payload.stops.map((s, idx) => ({
              label: s.label,
              stop_type: s.stop_type,
              lat: s.lat,
              lng: s.lng,
              demand_kg: s.demand_kg,
              priority: s.priority,
              estimated_arrival_min: (idx + 1) * 90,
            })),
          ],
          total_distance_km: 168.4,
          estimated_duration_min: 210,
          capacity_utilization_percent: 45.0,
          estimated_cost: 277.6,
          distance_source: 'Haversine Road-Factor Estimate (1.25x)',
          solver_version: 'ortools-cvrptw-v1.0',
        },
      };
    }
    return { data: {} };
});

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  await mongoose.connect(replSet.getUri());
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
});

describe('SmartReach End-to-End Supply Chain & Authorization Suite', () => {
  let farmerToken;
  let farmer2Token;
  let retailerToken;
  let transporterToken;
  let adminToken;
  let productId;
  let orderId;
  let shipmentId;
  let shipment2Id;
  let batchPublicId;
  let sharedLoadId;

  it('registers farmer, retailer, transporter and enforces RBAC', async () => {
    const fRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Farmer',
      email: 'f1@test.com',
      phone: '9990001111',
      password: 'Password@123',
      role: 'farmer',
      profile: { farmName: 'Olive Acres', farmLocation: 'Nashik' },
    });
    expect(fRes.status).toBe(201);
    farmerToken = fRes.body.data.accessToken;

    const f2Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Second Farmer',
      email: 'f2@test.com',
      phone: '9990001112',
      password: 'Password@123',
      role: 'farmer',
      profile: { farmName: 'Sage Valley', farmLocation: 'Nashik' },
    });
    expect(f2Res.status).toBe(201);
    farmer2Token = f2Res.body.data.accessToken;

    const rRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Retailer',
      email: 'r1@test.com',
      phone: '9990002222',
      password: 'Password@123',
      role: 'retailer',
      profile: { businessName: 'Cream Market', businessLocation: 'Mumbai', businessType: 'Supermarket' },
    });
    expect(rRes.status).toBe(201);
    retailerToken = rRes.body.data.accessToken;

    const tRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Carrier',
      email: 't1@test.com',
      phone: '9990003333',
      password: 'Password@123',
      role: 'transporter',
      profile: { companyName: 'Forest Freight', vehicleType: 'Refrigerated Van', vehicleCapacityKg: 3000 },
    });
    expect(tRes.status).toBe(201);
    transporterToken = tRes.body.data.accessToken;

    // Create admin directly & login
    const hash = await User.hashPassword('Admin@1234');
    await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      phone: '9990004444',
      passwordHash: hash,
      role: 'admin',
      status: 'active',
    });
    const aLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@test.com',
      password: 'Admin@1234',
    });
    expect(aLogin.status).toBe(200);
    adminToken = aLogin.body.data.accessToken;

    // Retailer cannot list farm produce
    const forbidden = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${retailerToken}`)
      .send({ name: 'Unauthorized' });
    expect(forbidden.status).toBe(403);
  });

  it('farmer lists produce, retailer places order, prevents overselling, and updates inventory atomically', async () => {
    const pRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        name: 'Roma Tomatoes',
        category: 'Vegetables',
        unit: 'kg',
        pricePerUnit: 30,
        quantityAvailable: 500,
        harvestDate: new Date().toISOString(),
        estimatedShelfLifeDays: 7,
        storageCondition: 'Cool Dry',
        farmLocation: { city: 'Nashik', address: 'Plot 1' },
      });
    expect(pRes.status).toBe(201);
    productId = pRes.body.data._id;

    // Attempt oversell
    const oversell = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${retailerToken}`)
      .send({
        items: [{ productId, quantity: 900 }],
        deliveryAddress: { city: 'Mumbai', address: 'Vashi' },
      });
    expect(oversell.status).toBe(409);

    // Valid order
    const oRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${retailerToken}`)
      .send({
        items: [{ productId, quantity: 200 }],
        deliveryAddress: { city: 'Mumbai', address: 'Vashi' },
      });
    expect(oRes.status).toBe(201);
    orderId = oRes.body.data._id;
    batchPublicId = oRes.body.data.batchId.publicId;

    // Verify available stock dropped from 500 -> 300 and reserved -> 200
    const checkProd = await request(app)
      .get(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${farmerToken}`);
    expect(checkProd.body.data.inventory.quantityAvailable).toBe(300);
    expect(checkProd.body.data.inventory.quantityReserved).toBe(200);
  });

  it('farmer confirms order, runs AI demand/spoilage/market-match, and creates shipment', async () => {
    const confirm = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'confirmed' });
    expect(confirm.status).toBe(200);
    shipmentId = confirm.body.data.shipmentId._id;

    const forecast = await request(app)
      .post('/api/v1/ai/demand-forecast')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ productName: 'Tomatoes', category: 'Vegetables', forecastPeriodDays: 7 });
    expect(forecast.status).toBe(201);
    expect(forecast.body.data.topMarket).toBe('Mumbai');

    const spoilage = await request(app)
      .post('/api/v1/ai/spoilage-prediction')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ productId, transitDurationHours: 6 });
    expect(spoilage.status).toBe(201);
    expect(spoilage.body.data.freshnessCategory).toBe('Moderate');

    const recs = await request(app)
      .get('/api/v1/ai/market-recommendations')
      .set('Authorization', `Bearer ${farmerToken}`)
      .query({ productId, quantityKg: 300 });
    expect(recs.status).toBe(200);
    expect(recs.body.data.best_market).toBe('Mumbai Vashi APMC');
  });

  it('supports collaborative shared transportation and route optimization', async () => {
    // Farmer 2 creates a compatible shipment
    const s2Res = await request(app)
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${farmer2Token}`)
      .send({
        origin: { city: 'Nashik', address: 'Cluster 2' },
        destination: { city: 'Mumbai', address: 'Vashi' },
        totalWeightKg: 300,
        productSummary: '300 kg Onions',
        storageRequirement: 'Cool Dry',
      });
    expect(s2Res.status).toBe(201);
    shipment2Id = s2Res.body.data._id;

    // Farmer 1 opens shared load
    const slRes = await request(app)
      .post('/api/v1/logistics/shared-loads')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ shipmentId, maxCapacityKg: 3000 });
    expect(slRes.status).toBe(201);
    sharedLoadId = slRes.body.data._id;

    // Farmer 2 joins shared load
    const joinRes = await request(app)
      .post(`/api/v1/logistics/shared-loads/${sharedLoadId}/join`)
      .set('Authorization', `Bearer ${farmer2Token}`)
      .send({ shipmentId: shipment2Id });
    expect(joinRes.status).toBe(200);
    expect(joinRes.body.data.participants.length).toBe(2);
    expect(joinRes.body.data.currentLoadKg).toBe(500);

    // Transporter optimizes route
    const optRes = await request(app)
      .post('/api/v1/logistics/optimize-route')
      .set('Authorization', `Bearer ${transporterToken}`)
      .send({ shipmentIds: [shipmentId, shipment2Id] });
    expect(optRes.status).toBe(201);
    expect(optRes.body.data.totalDistanceKm).toBeGreaterThan(0);
  });

  it('transporter delivers shipment, retailer confirms, QR traceability & analytics & assistant reflect data', async () => {
    await request(app)
      .patch(`/api/v1/shipments/${shipmentId}/status`)
      .set('Authorization', `Bearer ${transporterToken}`)
      .send({ status: 'Assigned' });
    await request(app)
      .patch(`/api/v1/shipments/${shipmentId}/status`)
      .set('Authorization', `Bearer ${transporterToken}`)
      .send({ status: 'In Transit' });

    const deliverOrder = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${retailerToken}`)
      .send({ status: 'delivered' });
    expect(deliverOrder.status).toBe(200);

    // Public QR traceability endpoint works without auth and omits sensitive email/phone
    const trace = await request(app).get(`/api/v1/batches/${batchPublicId}/traceability`);
    expect(trace.status).toBe(200);
    expect(trace.body.data.buyerConfirmed).toBe(true);
    expect(trace.body.data.email).toBeUndefined();

    // Analytics reflect real completed transaction
    const fAnalytics = await request(app)
      .get('/api/v1/analytics/farmer')
      .set('Authorization', `Bearer ${farmerToken}`);
    expect(fAnalytics.status).toBe(200);
    expect(fAnalytics.body.data.summary.completedSales).toBe(1);
    expect(fAnalytics.body.data.summary.revenue).toBe(6000);

    const aAnalytics = await request(app)
      .get('/api/v1/analytics/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(aAnalytics.status).toBe(200);
    expect(aAnalytics.body.data.summary.totalOrders).toBe(1);

    // AI assistant responds grounded in user's data
    const chat = await request(app)
      .post('/api/v1/assistant/chat')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ message: 'Summarize my sales performance' });
    expect(chat.status).toBe(200);
    expect(chat.body.data.response).toContain('6000');
  });
});
