import mongoose from 'mongoose';
import { Product, Inventory } from '../models/ProductInventory.js';
import { FarmerProfile } from '../models/Profiles.js';
import { SpoilagePrediction } from '../models/AIModels.js';
import { AppError } from '../utils/apiResponse.js';
import { CITY_COORDINATES } from '../utils/geo.js';
import { createNotification } from './notificationService.js';

function resolveFarmLocation(inputLoc = {}, farmerProfile) {
  const city = inputLoc.city || farmerProfile?.farmLocation?.split(',')[0]?.trim() || 'Nashik';
  const coords =
    inputLoc.coordinates?.lat && inputLoc.coordinates?.lng
      ? inputLoc.coordinates
      : CITY_COORDINATES[city] || farmerProfile?.coordinates || { lat: 19.9975, lng: 73.7898 };

  return {
    address: inputLoc.address || farmerProfile?.address || `${city} Farm Cluster`,
    city,
    state: inputLoc.state || 'Maharashtra',
    coordinates: coords,
  };
}

function computeAvailabilityStatus(qtyAvailable, expiryDate, lowStockThreshold = 50) {
  if (expiryDate && new Date(expiryDate) < new Date()) return 'expired';
  if (qtyAvailable <= 0) return 'out_of_stock';
  if (qtyAvailable <= lowStockThreshold) return 'low_stock';
  return 'available';
}

export async function createProductWithInventory(farmerId, data) {
  const session = await mongoose.startSession();
  let createdProduct;
  let createdInventory;

  try {
    await session.withTransaction(async () => {
      const farmerProfile = await FarmerProfile.findOne({ userId: farmerId }).session(session);
      const harvestDate = new Date(data.harvestDate);
      const shelfDays = Number(data.estimatedShelfLifeDays || 7);
      const expectedExpiryDate = data.expectedExpiryDate
        ? new Date(data.expectedExpiryDate)
        : new Date(harvestDate.getTime() + shelfDays * 86400000);

      const qty = Number(data.quantityAvailable);
      const threshold = Number(data.lowStockThreshold || 50);

      const [product] = await Product.create(
        [
          {
            farmerId,
            name: data.name,
            category: data.category,
            description: data.description || '',
            unit: data.unit || 'kg',
            pricePerUnit: Number(data.pricePerUnit),
            harvestDate,
            expectedExpiryDate,
            estimatedShelfLifeDays: shelfDays,
            farmLocation: resolveFarmLocation(data.farmLocation, farmerProfile),
            storageCondition: data.storageCondition || 'Cool Dry',
            images: data.images || [],
            availabilityStatus: computeAvailabilityStatus(qty, expectedExpiryDate, threshold),
          },
        ],
        { session }
      );

      const [inventory] = await Inventory.create(
        [
          {
            productId: product._id,
            farmerId,
            quantityAvailable: qty,
            quantityReserved: 0,
            lowStockThreshold: threshold,
            history: [
              {
                action: 'initial',
                delta: qty,
                quantityAfter: qty,
                note: 'Initial produce listing',
                actorId: farmerId,
              },
            ],
          },
        ],
        { session }
      );

      createdProduct = product;
      createdInventory = inventory;
    });
  } finally {
    await session.endSession();
  }

  return { ...createdProduct.toObject(), inventory: createdInventory.toObject() };
}

export async function listProducts(query = {}) {
  const {
    search,
    category,
    city,
    farmerId,
    minPrice,
    maxPrice,
    minQty,
    status,
    page = 1,
    limit = 20,
  } = query;

  const filter = {};
  if (category) filter.category = category;
  if (city) filter['farmLocation.city'] = new RegExp(city, 'i');
  if (farmerId) filter.farmerId = farmerId;
  if (status) filter.availabilityStatus = status;
  if (minPrice || maxPrice) {
    filter.pricePerUnit = {};
    if (minPrice) filter.pricePerUnit.$gte = Number(minPrice);
    if (maxPrice) filter.pricePerUnit.$lte = Number(maxPrice);
  }
  if (search) {
    filter.$or = [
      { name: new RegExp(search, 'i') },
      { description: new RegExp(search, 'i') },
      { 'farmLocation.city': new RegExp(search, 'i') },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('farmerId', 'name phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Product.countDocuments(filter),
  ]);

  const productIds = products.map((p) => p._id);
  const [inventories, spoilages] = await Promise.all([
    Inventory.find({ productId: { $in: productIds } }).lean(),
    SpoilagePrediction.find({ productId: { $in: productIds } }).sort({ createdAt: -1 }).lean(),
  ]);

  const invMap = new Map(inventories.map((i) => [i.productId.toString(), i]));
  const spoilMap = new Map();
  for (const s of spoilages) {
    const pid = s.productId?.toString();
    if (pid && !spoilMap.has(pid)) spoilMap.set(pid, s);
  }

  let items = products.map((p) => ({
    ...p,
    inventory: invMap.get(p._id.toString()) || null,
    latestSpoilage: spoilMap.get(p._id.toString()) || null,
  }));

  if (minQty) {
    items = items.filter((p) => (p.inventory?.quantityAvailable || 0) >= Number(minQty));
  }

  return {
    items,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  };
}

export async function getProductById(productId) {
  const product = await Product.findById(productId).populate('farmerId', 'name phone').lean();
  if (!product) throw new AppError('Product not found.', 404);
  const [inventory, latestSpoilage] = await Promise.all([
    Inventory.findOne({ productId }).lean(),
    SpoilagePrediction.findOne({ productId }).sort({ createdAt: -1 }).lean(),
  ]);
  return { ...product, inventory, latestSpoilage };
}

export async function updateProduct(productId, user, updates) {
  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found.', 404);
  if (user.role !== 'admin' && product.farmerId.toString() !== user._id.toString()) {
    throw new AppError('Not authorized to modify this product.', 403);
  }

  const allowed = [
    'name',
    'category',
    'description',
    'unit',
    'pricePerUnit',
    'harvestDate',
    'expectedExpiryDate',
    'estimatedShelfLifeDays',
    'storageCondition',
    'farmLocation',
    'images',
  ];
  for (const field of allowed) {
    if (updates[field] !== undefined) product[field] = updates[field];
  }

  const inventory = await Inventory.findOne({ productId });
  if (updates.quantityAvailable !== undefined && inventory) {
    const nextQty = Number(updates.quantityAvailable);
    const delta = nextQty - inventory.quantityAvailable;
    inventory.quantityAvailable = nextQty;
    inventory.history.push({
      action: delta >= 0 ? 'restock' : 'adjustment',
      delta,
      quantityAfter: nextQty,
      note: 'Updated via product form',
      actorId: user._id,
    });
    await inventory.save();
  }

  if (inventory) {
    product.availabilityStatus = computeAvailabilityStatus(
      inventory.quantityAvailable,
      product.expectedExpiryDate,
      inventory.lowStockThreshold
    );
  }
  await product.save();

  return getProductById(productId);
}

export async function deleteProduct(productId, user) {
  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found.', 404);
  if (user.role !== 'admin' && product.farmerId.toString() !== user._id.toString()) {
    throw new AppError('Not authorized to delete this product.', 403);
  }
  await Inventory.deleteOne({ productId });
  await Product.deleteOne({ _id: productId });
  return { deleted: true };
}

export async function adjustInventory(inventoryId, user, { quantityAvailable, lowStockThreshold, note }) {
  const inventory = await Inventory.findById(inventoryId);
  if (!inventory) throw new AppError('Inventory record not found.', 404);
  if (user.role !== 'admin' && inventory.farmerId.toString() !== user._id.toString()) {
    throw new AppError('Not authorized to modify this inventory.', 403);
  }

  const product = await Product.findById(inventory.productId);
  if (quantityAvailable !== undefined) {
    const nextQty = Number(quantityAvailable);
    if (nextQty < 0) throw new AppError('Quantity cannot be negative.', 400);
    const delta = nextQty - inventory.quantityAvailable;
    inventory.quantityAvailable = nextQty;
    inventory.history.push({
      action: delta >= 0 ? 'restock' : 'adjustment',
      delta,
      quantityAfter: nextQty,
      note: note || 'Manual inventory update',
      actorId: user._id,
    });
  }
  if (lowStockThreshold !== undefined) {
    inventory.lowStockThreshold = Number(lowStockThreshold);
  }
  await inventory.save();

  if (product) {
    product.availabilityStatus = computeAvailabilityStatus(
      inventory.quantityAvailable,
      product.expectedExpiryDate,
      inventory.lowStockThreshold
    );
    await product.save();

    if (inventory.quantityAvailable <= inventory.lowStockThreshold) {
      await createNotification({
        userId: inventory.farmerId,
        type: 'low_stock',
        title: `Low stock alert: ${product.name}`,
        message: `Available quantity is ${inventory.quantityAvailable} ${product.unit} (threshold ${inventory.lowStockThreshold}).`,
        severity: 'warning',
        link: '/dashboard/farmer/inventory',
      });
    }
  }

  return inventory;
}

export async function getInventoryAlerts(user) {
  const filter = user.role === 'admin' ? {} : { farmerId: user._id };
  const inventories = await Inventory.find(filter).populate('productId').lean();

  const now = Date.now();
  const lowStock = [];
  const expiringSoon = [];

  for (const inv of inventories) {
    const p = inv.productId;
    if (!p) continue;
    if (inv.quantityAvailable <= inv.lowStockThreshold) {
      lowStock.push({
        productId: p._id,
        productName: p.name,
        quantityAvailable: inv.quantityAvailable,
        lowStockThreshold: inv.lowStockThreshold,
        unit: p.unit,
      });
    }
    const daysLeft = (new Date(p.expectedExpiryDate).getTime() - now) / 86400000;
    if (daysLeft <= 3) {
      expiringSoon.push({
        productId: p._id,
        productName: p.name,
        daysRemaining: Math.max(0, Math.round(daysLeft * 10) / 10),
        expectedExpiryDate: p.expectedExpiryDate,
      });
    }
  }

  return { lowStock, expiringSoon };
}
