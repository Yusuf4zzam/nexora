import { analyticsHandlers } from './analytics'
import { authHandlers } from './auth'
import { customerHandlers } from './customers'
import { dashboardHandlers } from './dashboard'
import { inventoryHandlers } from './inventory'
import { notificationHandlers } from './notifications'
import { orderHandlers } from './orders'
import { productHandlers } from './products'
import { settingsHandlers } from './settings'
import { teamHandlers } from './team'

export const handlers = [
  ...authHandlers,
  ...dashboardHandlers,
  ...orderHandlers,
  ...productHandlers,
  ...inventoryHandlers,
  ...customerHandlers,
  ...analyticsHandlers,
  ...teamHandlers,
  ...settingsHandlers,
  ...notificationHandlers,
]
