import { Notification, AuditLog } from '../models/GovernanceModels.js';
import { User } from '../models/User.js';
import { emitToUser } from '../sockets/socketManager.js';

export async function createNotification({ userId, type, title, message, severity = 'info', link = '' }) {
  if (!userId) return null;
  const user = await User.findById(userId).select('notificationPreferences');
  const prefs = user?.notificationPreferences;

  if (prefs) {
    if ((type === 'order_received' || type === 'order_accepted') && prefs.orders === false) return null;
    if (
      ['shipment_assigned', 'shipment_picked_up', 'delivery_completed', 'route_updated'].includes(type) &&
      prefs.shipments === false
    )
      return null;
    if (['low_stock', 'expiry_warning', 'high_spoilage_risk'].includes(type) && prefs.spoilage === false)
      return null;
    if (['market_opportunity', 'shared_transport'].includes(type) && prefs.marketOpportunities === false)
      return null;
  }

  const notif = await Notification.create({
    userId,
    type,
    title,
    message,
    severity,
    link,
  });

  emitToUser(userId, 'notification:new', notif);
  return notif;
}

export async function recordAudit({ actorId, actorRole, action, resourceType, resourceId, metadata, ipAddress }) {
  try {
    await AuditLog.create({
      actorId,
      actorRole,
      action,
      resourceType,
      resourceId: resourceId?.toString(),
      metadata,
      ipAddress,
    });
  } catch {
    // Non-blocking audit logging
  }
}
