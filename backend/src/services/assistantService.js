import axios from 'axios';
import { env } from '../config/env.js';
import { AIInteraction } from '../models/GovernanceModels.js';
import { Product, Inventory } from '../models/ProductInventory.js';
import { Order } from '../models/Order.js';
import { Shipment } from '../models/Shipment.js';
import { DemandForecast, SpoilagePrediction, MarketDemand } from '../models/AIModels.js';
import { SharedLoad } from '../models/LogisticsModels.js';

async function buildUserOperationalContext(user) {
  const ctx = { role: user.role, name: user.name };

  if (user.role === 'farmer') {
    const [products, inventories, orders, shipments, forecasts, spoilages, openLoads] = await Promise.all([
      Product.find({ farmerId: user._id }).lean(),
      Inventory.find({ farmerId: user._id }).lean(),
      Order.find({ farmerId: user._id }).sort({ createdAt: -1 }).limit(10).lean(),
      Shipment.find({ farmerId: user._id }).sort({ createdAt: -1 }).limit(10).lean(),
      DemandForecast.find({ requestedBy: user._id }).sort({ createdAt: -1 }).limit(5).lean(),
      SpoilagePrediction.find({ requestedBy: user._id }).sort({ createdAt: -1 }).limit(10).lean(),
      SharedLoad.find({ status: { $in: ['open', 'matched'] } }).limit(5).lean(),
    ]);
    const invMap = new Map(inventories.map((i) => [i.productId.toString(), i.quantityAvailable]));
    ctx.products = products.map((p) => ({
      name: p.name,
      category: p.category,
      qtyAvailable: invMap.get(p._id.toString()) ?? 0,
      unit: p.unit,
      pricePerUnit: p.pricePerUnit,
      expectedExpiryDate: p.expectedExpiryDate,
      city: p.farmLocation.city,
    }));
    ctx.ordersCount = orders.length;
    ctx.confirmedRevenue = orders
      .filter((o) => ['confirmed', 'in_transit', 'delivered'].includes(o.status))
      .reduce((s, o) => s + o.totalAmount, 0);
    ctx.shipments = shipments.map((s) => ({
      trackingCode: s.trackingCode,
      status: s.status,
      priority: s.priority,
      destination: s.destination.city,
    }));
    ctx.latestForecasts = forecasts;
    ctx.spoilageRisks = spoilages;
    ctx.openSharedLoads = openLoads.map((l) => ({
      loadCode: l.loadCode,
      corridor: l.corridorName,
      remainingCapacityKg: l.maxCapacityKg - l.currentLoadKg,
      savingsPercent: l.estimatedSavingsPercent,
    }));
  } else if (user.role === 'retailer') {
    const [orders, shipments, availableProducts] = await Promise.all([
      Order.find({ retailerId: user._id }).sort({ createdAt: -1 }).limit(10).lean(),
      Shipment.find({ retailerId: user._id }).sort({ createdAt: -1 }).limit(10).lean(),
      Product.find({ availabilityStatus: 'available' }).limit(8).lean(),
    ]);
    ctx.orders = orders.map((o) => ({
      orderNumber: o.orderNumber,
      status: o.status,
      totalAmount: o.totalAmount,
    }));
    ctx.shipments = shipments.map((s) => ({
      trackingCode: s.trackingCode,
      status: s.status,
      eta: s.estimatedDeliveryTime,
    }));
    ctx.availableProduceCount = availableProducts.length;
  } else if (user.role === 'transporter') {
    const [assigned, available, openLoads] = await Promise.all([
      Shipment.find({ transporterId: user._id }).sort({ createdAt: -1 }).limit(10).lean(),
      Shipment.find({ transporterId: { $exists: false }, status: { $in: ['Pending', 'Confirmed'] } }).limit(8).lean(),
      SharedLoad.find({ status: { $in: ['open', 'matched'] } }).limit(5).lean(),
    ]);
    ctx.assignedShipments = assigned.map((s) => ({
      trackingCode: s.trackingCode,
      status: s.status,
      priority: s.priority,
      weightKg: s.totalWeightKg,
      route: `${s.origin.city} -> ${s.destination.city}`,
    }));
    ctx.availableShipmentsCount = available.length;
    ctx.openSharedLoads = openLoads.map((l) => ({
      loadCode: l.loadCode,
      corridor: l.corridorName,
      currentLoadKg: l.currentLoadKg,
      maxCapacityKg: l.maxCapacityKg,
    }));
  } else if (user.role === 'admin') {
    const [ordersCount, shipmentsCount, highRisk] = await Promise.all([
      Order.countDocuments(),
      Shipment.countDocuments(),
      SpoilagePrediction.find({ freshnessCategory: { $in: ['High Risk', 'Critical'] } }).limit(5).lean(),
    ]);
    ctx.ordersCount = ordersCount;
    ctx.shipmentsCount = shipmentsCount;
    ctx.highRiskSpoilages = highRisk.map((h) => ({
      productName: h.productName,
      risk: h.spoilageRiskPercent,
      category: h.freshnessCategory,
    }));
  }

  ctx.marketReferences = await MarketDemand.find().limit(10).lean();
  return ctx;
}

function generateDeterministicResponse(prompt, ctx) {
  const q = prompt.toLowerCase();

  if (q.includes('demand') || q.includes('market') || q.includes('tomato')) {
    const forecast = ctx.latestForecasts?.[0];
    if (forecast) {
      const top = forecast.marketForecasts?.[0];
      return {
        response: `Based on your stored demand forecast for ${forecast.productName} (${forecast.modelVersion}): ${forecast.recommendation} Top predicted market is ${forecast.topMarket}${top ? ` with ${top.predictedDemandKg} kg estimated demand at ~${top.estimatedPricePerKg}/kg` : ''}.`,
        dataSourceNote: 'Stored DemandForecast records in MongoDB',
      };
    }
    const matchingMarkets = (ctx.marketReferences || []).filter((m) =>
      q.includes(m.productName.toLowerCase())
    );
    const list = matchingMarkets.length ? matchingMarkets : ctx.marketReferences || [];
    if (list.length) {
      const best = [...list].sort((a, b) => b.historicalVolumeKg - a.historicalVolumeKg)[0];
      return {
        response: `In SmartReach MarketDemand reference records, ${best.marketName} (${best.city}) shows the highest baseline volume for ${best.productName} at ${best.historicalVolumeKg} kg (~${best.averagePricePerKg}/kg). Run a live AI Demand Forecast on the AI Forecasts tab for a horizon-specific prediction.`,
        dataSourceNote: 'MarketDemand baseline records in MongoDB',
      };
    }
  }

  if (q.includes('dispatch first') || q.includes('spoilage') || q.includes('risk') || q.includes('fresh')) {
    if (ctx.spoilageRisks?.length) {
      const sorted = [...ctx.spoilageRisks].sort((a, b) => b.spoilageRiskPercent - a.spoilageRiskPercent);
      const top = sorted[0];
      return {
        response: `Priority dispatch recommendation: ${top.productName} is currently rated "${top.freshnessCategory}" with an estimated ${top.spoilageRiskPercent}% spoilage risk and ${top.remainingShelfLifeDays} days remaining shelf life. Recommended action: ${top.recommendedAction} (Note: software estimate from harvest and storage metadata).`,
        dataSourceNote: 'SpoilagePrediction estimates in MongoDB',
      };
    }
    if (ctx.products?.length) {
      const soonest = [...ctx.products].sort(
        (a, b) => new Date(a.expectedExpiryDate) - new Date(b.expectedExpiryDate)
      )[0];
      return {
        response: `Earliest-expiring inventory item is ${soonest.name} (${soonest.qtyAvailable} ${soonest.unit} in ${soonest.city}), expected expiry ${new Date(soonest.expectedExpiryDate).toLocaleDateString()}. Dispatch this batch first or run Spoilage Monitor for a risk breakdown.`,
        dataSourceNote: 'Product & Inventory records in MongoDB',
      };
    }
  }

  if (q.includes('shared') || q.includes('reduce') || q.includes('expense') || q.includes('cost')) {
    if (ctx.openSharedLoads?.length) {
      const load = ctx.openSharedLoads[0];
      return {
        response: `There are ${ctx.openSharedLoads.length} open shared load corridor(s). Highlight: ${load.loadCode} (${load.corridor}) currently has ${load.remainingCapacityKg ?? load.maxCapacityKg - load.currentLoadKg} kg available capacity${load.savingsPercent ? ` and ~${load.savingsPercent}% estimated freight savings` : ''}. Pooling compatible produce splits route expenses proportionally by weight.`,
        dataSourceNote: 'SharedLoad records in MongoDB',
      };
    }
    return {
      response:
        'You can reduce transportation expenses by publishing or joining a Shared Load along your delivery corridor—freight costs are allocated proportionally by cargo weight across compatible farms.',
      dataSourceNote: 'SharedLoad records in MongoDB',
    };
  }

  if (q.includes('sales') || q.includes('revenue') || q.includes('order')) {
    if (ctx.role === 'farmer') {
      return {
        response: `You currently have ${ctx.ordersCount || 0} recorded order(s) with confirmed/active sales revenue totaling ${ctx.confirmedRevenue?.toFixed(2) || '0.00'} across ${ctx.products?.length || 0} listed produce item(s).`,
        dataSourceNote: 'Order & Product records in MongoDB',
      };
    }
    if (ctx.role === 'retailer') {
      return {
        response: `You have ${ctx.orders?.length || 0} recent order(s) and ${ctx.shipments?.length || 0} tracked shipment(s). Browse Produce currently lists ${ctx.availableProduceCount || 0} available farm offerings.`,
        dataSourceNote: 'Order, Shipment & Product records in MongoDB',
      };
    }
  }

  if (q.includes('shipment') || q.includes('priority') || q.includes('delivery')) {
    const list = ctx.shipments || ctx.assignedShipments || [];
    if (list.length) {
      const active = list.filter((s) => s.status !== 'Delivered');
      return {
        response: `You have ${list.length} tracked shipment(s) (${active.length} active). Latest: ${list[0].trackingCode} is currently "${list[0].status}"${list[0].priority ? ` with ${list[0].priority} priority` : ''}.`,
        dataSourceNote: 'Shipment records in MongoDB',
      };
    }
  }

  return {
    response: `Signed in as ${ctx.name} (${ctx.role}). I can inspect your live inventory, orders, demand forecasts, spoilage estimates, and shared transport corridors. Try asking: "Which products should I dispatch first?" or "Find opportunities for shared transportation."`,
    dataSourceNote: 'Authenticated SmartReach MongoDB context',
  };
}

export async function chatWithAssistant(user, message) {
  const ctx = await buildUserOperationalContext(user);
  let reply;
  let provider = 'local-grounded';

  if (env.llmApiKey) {
    try {
      const llmRes = await axios.post(
        `${env.llmBaseUrl}/chat/completions`,
        {
          model: env.llmModel,
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content:
                'You are the SmartReach Intelligent Logistics Assistant. Answer concisely using ONLY the provided authenticated MongoDB operational context. Never invent inventory, prices, orders, or shipment statuses. Always note when spoilage or demand figures are model estimates.',
            },
            {
              role: 'user',
              content: `Operational Context JSON:\n${JSON.stringify(ctx)}\n\nUser Question: ${message}`,
            },
          ],
        },
        {
          headers: { Authorization: `Bearer ${env.llmApiKey}` },
          timeout: 10000,
        }
      );
      const content = llmRes.data?.choices?.[0]?.message?.content;
      if (content) {
        reply = {
          response: content,
          dataSourceNote: 'LLM grounded in live SmartReach MongoDB records',
        };
        provider = env.llmModel;
      }
    } catch {
      // Fallback cleanly to deterministic database-grounded engine
    }
  }

  if (!reply) {
    reply = generateDeterministicResponse(message, ctx);
  }

  const saved = await AIInteraction.create({
    userId: user._id,
    role: user.role,
    prompt: message,
    response: reply.response,
    dataSourceNote: reply.dataSourceNote,
    provider,
  });

  return saved;
}

export async function getAssistantHistory(userId) {
  return AIInteraction.find({ userId }).sort({ createdAt: -1 }).limit(20).lean();
}
