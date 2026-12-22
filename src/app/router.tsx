import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { NotFoundPage } from './NotFoundPage'
import { RouteError } from './RouteError'
import { PublicOnly, RequireAuth, RequirePermission, Splash } from './guards'

/** Lazy route helper: each page ships in its own chunk. */
const page = <T extends Record<string, React.ComponentType>>(loader: () => Promise<T>, name: keyof T) => ({
  lazy: async () => ({ Component: (await loader())[name] }),
})

export const routes: RouteObject[] = [
  {
    element: <PublicOnly />,
    HydrateFallback: Splash,
    children: [
      { path: '/login', ...page(() => import('@/features/auth/pages/LoginPage'), 'LoginPage') },
      { path: '/forgot-password', ...page(() => import('@/features/auth/pages/ForgotPasswordPage'), 'ForgotPasswordPage') },
    ],
  },
  {
    element: <RequireAuth />,
    HydrateFallback: Splash,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppShell />,
        children: [
          {
            element: <RequirePermission permission="dashboard.view" />,
            children: [{ index: true, ...page(() => import('@/features/dashboard/pages/DashboardPage'), 'DashboardPage') }],
          },
          {
            path: 'orders',
            element: <RequirePermission permission="orders.view" />,
            children: [
              { index: true, ...page(() => import('@/features/orders/pages/OrdersPage'), 'OrdersPage') },
              { path: ':orderId', ...page(() => import('@/features/orders/pages/OrderDetailPage'), 'OrderDetailPage') },
            ],
          },
          {
            path: 'products',
            element: <RequirePermission permission="products.view" />,
            children: [
              { index: true, ...page(() => import('@/features/products/pages/ProductsPage'), 'ProductsPage') },
              {
                path: 'new',
                element: <RequirePermission permission="products.create" />,
                children: [{ index: true, ...page(() => import('@/features/products/pages/ProductCreatePage'), 'ProductCreatePage') }],
              },
              { path: ':productId', ...page(() => import('@/features/products/pages/ProductDetailPage'), 'ProductDetailPage') },
              {
                path: ':productId/edit',
                element: <RequirePermission permission="products.edit" />,
                children: [{ index: true, ...page(() => import('@/features/products/pages/ProductEditPage'), 'ProductEditPage') }],
              },
            ],
          },
          {
            path: 'inventory',
            element: <RequirePermission permission="inventory.view" />,
            children: [{ index: true, ...page(() => import('@/features/inventory/pages/InventoryPage'), 'InventoryPage') }],
          },
          {
            path: 'customers',
            element: <RequirePermission permission="customers.view" />,
            children: [
              { index: true, ...page(() => import('@/features/customers/pages/CustomersPage'), 'CustomersPage') },
              { path: ':customerId', ...page(() => import('@/features/customers/pages/CustomerDetailPage'), 'CustomerDetailPage') },
            ],
          },
          {
            path: 'analytics',
            element: <RequirePermission permission="analytics.view" />,
            children: [{ index: true, ...page(() => import('@/features/analytics/pages/AnalyticsPage'), 'AnalyticsPage') }],
          },
          {
            path: 'team',
            element: <RequirePermission permission="team.view" />,
            children: [{ index: true, ...page(() => import('@/features/team/pages/TeamPage'), 'TeamPage') }],
          },
          { path: 'notifications', ...page(() => import('@/features/notifications/pages/NotificationsPage'), 'NotificationsPage') },
          {
            path: 'settings',
            ...page(() => import('@/features/settings/pages/SettingsLayout'), 'SettingsLayout'),
            children: [
              { index: true, ...page(() => import('@/features/settings/pages/SettingsIndex'), 'SettingsIndex') },
              {
                path: 'general',
                element: <RequirePermission permission="settings.general" />,
                children: [{ index: true, ...page(() => import('@/features/settings/pages/GeneralSettings'), 'GeneralSettings') }],
              },
              { path: 'profile', ...page(() => import('@/features/settings/pages/ProfileSettings'), 'ProfileSettings') },
              { path: 'appearance', ...page(() => import('@/features/settings/pages/AppearanceSettings'), 'AppearanceSettings') },
              { path: 'language', ...page(() => import('@/features/settings/pages/LanguageSettings'), 'LanguageSettings') },
              { path: 'notifications', ...page(() => import('@/features/settings/pages/NotificationSettings'), 'NotificationSettings') },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]

export const createAppRouter = () => createBrowserRouter(routes)
export const createTestRouter = (initialEntries: string[]) => createMemoryRouter(routes, { initialEntries })
