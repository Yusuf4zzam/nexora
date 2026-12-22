import { DEMO_PASSWORD } from '@/features/auth/demo-accounts'
import type {
  ActivityEntry,
  AppNotification,
  Category,
  Customer,
  InventoryMovement,
  NotificationPrefs,
  Order,
  OrderItem,
  OrderStatus,
  OrderTimelineEntry,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductVariant,
  SalesChannel,
  StoreSettings,
  User,
} from '@/types/domain'
import { createRng, type Rng } from './prng'

const DAY = 86_400_000
const HOUR = 3_600_000

export interface SeedData {
  users: User[]
  passwords: Record<string, string>
  categories: Category[]
  products: Product[]
  customers: Customer[]
  orders: Order[]
  movements: InventoryMovement[]
  activity: ActivityEntry[]
  notifications: AppNotification[]
  notificationPrefs: Record<string, NotificationPrefs>
  settings: StoreSettings
  /** Storefront sessions per day (YYYY-MM-DD) — used for the conversion rate. */
  traffic: Record<string, number>
}


const iso = (ms: number) => new Date(ms).toISOString()
const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const round2 = (n: number) => Math.round(n * 100) / 100

// ---------- Team ----------

function buildUsers(now: number): User[] {
  const base: Omit<User, 'createdAt'>[] = [
    { id: 'usr_owner', name: 'Layla Haddad', email: 'owner@nexora.demo', role: 'owner', title: 'Founder & CEO', phone: '+971 50 123 4567', status: 'active', avatarHue: 185, lastActiveAt: iso(now - 12 * 60_000) },
    { id: 'usr_admin', name: 'Omar Farouk', email: 'admin@nexora.demo', role: 'admin', title: 'Head of Operations', phone: '+971 55 220 1188', status: 'active', avatarHue: 265, lastActiveAt: iso(now - 3 * HOUR) },
    { id: 'usr_manager', name: 'Sara Nasser', email: 'manager@nexora.demo', role: 'manager', title: 'Store Manager', phone: '+971 52 904 7733', status: 'active', avatarHue: 20, lastActiveAt: iso(now - 26 * HOUR) },
    { id: 'usr_staff', name: 'Karim Adel', email: 'staff@nexora.demo', role: 'staff', title: 'Fulfilment Associate', phone: '+971 54 661 0925', status: 'active', avatarHue: 140, lastActiveAt: iso(now - 40 * 60_000) },
    { id: 'usr_manager2', name: 'Mona Salem', email: 'mona@nexora.demo', role: 'manager', title: 'Catalog Manager', phone: '+971 50 887 2210', status: 'active', avatarHue: 330, lastActiveAt: iso(now - 2 * DAY) },
    { id: 'usr_staff2', name: 'Youssef Aziz', email: 'youssef@nexora.demo', role: 'staff', title: 'Support Agent', phone: '+971 56 312 9904', status: 'invited', avatarHue: 55, lastActiveAt: iso(now - 5 * DAY) },
  ]
  return base.map((u, i) => ({ ...u, createdAt: iso(now - (400 - i * 25) * DAY) }))
}

// ---------- Catalog ----------

const CATEGORIES: Category[] = [
  { id: 'cat_apparel', name: 'Apparel', nameAr: 'ملابس', hue: 185 },
  { id: 'cat_footwear', name: 'Footwear', nameAr: 'أحذية', hue: 275 },
  { id: 'cat_accessories', name: 'Accessories', nameAr: 'إكسسوارات', hue: 75 },
  { id: 'cat_home', name: 'Home & Living', nameAr: 'المنزل والمعيشة', hue: 10 },
  { id: 'cat_electronics', name: 'Electronics', nameAr: 'إلكترونيات', hue: 235 },
  { id: 'cat_beauty', name: 'Beauty & Care', nameAr: 'الجمال والعناية', hue: 320 },
  { id: 'cat_sports', name: 'Sports & Outdoors', nameAr: 'الرياضة والهواء الطلق', hue: 150 },
  { id: 'cat_stationery', name: 'Books & Stationery', nameAr: 'الكتب والقرطاسية', hue: 45 },
]

type OptionAxes = Record<string, readonly string[]>
interface Template {
  name: string
  cat: string
  price: number
  cost: number
  axes: OptionAxes
  glyph: string
  desc: string
}

const SIZES = ['S', 'M', 'L', 'XL'] as const
const SHOES = ['40', '42', '44'] as const
const COLORS = ['Black', 'Stone', 'Navy', 'Olive'] as const

const TEMPLATES: Template[] = [
  // Apparel
  { name: 'Heritage Oxford Shirt', cat: 'cat_apparel', price: 68, cost: 24, axes: { Size: SIZES, Color: ['White', 'Sky'] }, glyph: 'shirt', desc: 'Brushed organic cotton oxford with a relaxed collar and mother-of-pearl buttons.' },
  { name: 'Everyday Merino Crew', cat: 'cat_apparel', price: 94, cost: 36, axes: { Size: SIZES, Color: ['Charcoal', 'Oat'] }, glyph: 'shirt', desc: 'Temperature-regulating merino knit that resists odor and keeps its shape.' },
  { name: 'Atlas Utility Jacket', cat: 'cat_apparel', price: 189, cost: 71, axes: { Size: SIZES, Color: ['Olive', 'Black'] }, glyph: 'shirt', desc: 'Water-repellent shell with four bellows pockets and a packable hood.' },
  { name: 'Linen Resort Shorts', cat: 'cat_apparel', price: 54, cost: 18, axes: { Size: SIZES, Color: ['Sand'] }, glyph: 'shirt', desc: 'Lightweight European linen shorts with a drawstring waist.' },
  { name: 'Studio Fleece Hoodie', cat: 'cat_apparel', price: 82, cost: 29, axes: { Size: SIZES, Color: ['Slate', 'Rust'] }, glyph: 'shirt', desc: 'Heavyweight 480gsm loopback fleece, garment-dyed for a soft worn-in feel.' },
  { name: 'Tapered Chino Trousers', cat: 'cat_apparel', price: 79, cost: 27, axes: { Size: ['30', '32', '34'], Color: ['Khaki', 'Navy'] }, glyph: 'shirt', desc: 'Stretch-twill chinos with a modern tapered leg.' },
  { name: 'Daily Rib Tank', cat: 'cat_apparel', price: 28, cost: 8, axes: { Size: SIZES, Color: ['White', 'Black'] }, glyph: 'shirt', desc: 'Soft rib-knit tank that layers cleanly under anything.' },
  // Footwear
  { name: 'Meridian Leather Sneaker', cat: 'cat_footwear', price: 138, cost: 52, axes: { Size: SHOES, Color: ['White', 'Black'] }, glyph: 'footprints', desc: 'Italian full-grain leather court sneaker with a cushioned cork insole.' },
  { name: 'Trailhead Hiking Boot', cat: 'cat_footwear', price: 174, cost: 68, axes: { Size: SHOES, Color: ['Brown'] }, glyph: 'footprints', desc: 'Waterproof nubuck boot with a Vibram outsole built for long days.' },
  { name: 'Slate Canvas Slip-On', cat: 'cat_footwear', price: 59, cost: 19, axes: { Size: SHOES, Color: ['Slate', 'Sand'] }, glyph: 'footprints', desc: 'Easy canvas slip-on with a recycled-rubber sole.' },
  { name: 'Aero Run Trainer', cat: 'cat_footwear', price: 129, cost: 47, axes: { Size: SHOES, Color: ['Volt', 'Grey'] }, glyph: 'footprints', desc: 'Responsive foam trainer with an engineered knit upper.' },
  { name: 'Harbor Suede Loafer', cat: 'cat_footwear', price: 156, cost: 58, axes: { Size: SHOES, Color: ['Tan'] }, glyph: 'footprints', desc: 'Hand-stitched suede loafer with a flexible leather lining.' },
  { name: 'Coastal Leather Sandal', cat: 'cat_footwear', price: 72, cost: 25, axes: { Size: SHOES, Color: ['Camel', 'Black'] }, glyph: 'footprints', desc: 'Vegetable-tanned leather sandal with an adjustable strap.' },
  // Accessories
  { name: 'Voyager Leather Weekender', cat: 'cat_accessories', price: 248, cost: 92, axes: { Color: ['Cognac', 'Black'] }, glyph: 'briefcase', desc: 'Full-grain leather duffel with a padded laptop sleeve and brass hardware.' },
  { name: 'Minimal Bifold Wallet', cat: 'cat_accessories', price: 49, cost: 14, axes: { Color: ['Black', 'Tan', 'Navy'] }, glyph: 'wallet', desc: 'Slim bifold with RFID shielding that holds eight cards and cash.' },
  { name: 'Arc Polarized Sunglasses', cat: 'cat_accessories', price: 96, cost: 31, axes: { Color: ['Tortoise', 'Black'] }, glyph: 'glasses', desc: 'Acetate frames with polarized, scratch-resistant lenses.' },
  { name: 'Merino Wool Beanie', cat: 'cat_accessories', price: 34, cost: 9, axes: { Color: COLORS }, glyph: 'crown', desc: 'Double-layered merino beanie that stays warm and itch-free.' },
  { name: 'Field Canvas Backpack', cat: 'cat_accessories', price: 119, cost: 41, axes: { Color: ['Olive', 'Sand'] }, glyph: 'briefcase', desc: 'Waxed canvas 22L backpack with leather trim and a roll-top closure.' },
  { name: 'Chrono Steel Watch', cat: 'cat_accessories', price: 215, cost: 78, axes: { Color: ['Silver', 'Black'] }, glyph: 'watch', desc: 'Sapphire-crystal quartz chronograph with a 100m water rating.' },
  // Home
  { name: 'Terra Ceramic Mug Set', cat: 'cat_home', price: 42, cost: 13, axes: { Color: ['Clay', 'Ink'] }, glyph: 'coffee', desc: 'Set of four hand-glazed stoneware mugs, dishwasher safe.' },
  { name: 'Cloud Linen Duvet Cover', cat: 'cat_home', price: 148, cost: 54, axes: { Size: ['Queen', 'King'], Color: ['Flax', 'Fog'] }, glyph: 'bed', desc: 'Stonewashed European linen that softens with every wash.' },
  { name: 'Halo Table Lamp', cat: 'cat_home', price: 89, cost: 30, axes: { Color: ['Brass', 'Matte Black'] }, glyph: 'lamp', desc: 'Dimmable LED table lamp with a spun-metal shade and touch base.' },
  { name: 'Woven Storage Basket', cat: 'cat_home', price: 38, cost: 11, axes: { Size: ['Small', 'Large'] }, glyph: 'home', desc: 'Hand-woven seagrass basket with cotton handles.' },
  { name: 'Aroma Soy Candle', cat: 'cat_home', price: 26, cost: 7, axes: { Color: ['Cedar', 'Fig', 'Sea Salt'] }, glyph: 'flame', desc: '45-hour hand-poured soy candle in a reusable amber jar.' },
  { name: 'Oak Serving Board', cat: 'cat_home', price: 64, cost: 21, axes: { Size: ['Medium', 'Large'] }, glyph: 'utensils', desc: 'Solid oak board finished with food-safe mineral oil.' },
  { name: 'Slumber Cotton Throw', cat: 'cat_home', price: 78, cost: 26, axes: { Color: ['Ivory', 'Rust', 'Slate'] }, glyph: 'bed', desc: 'Waffle-weave cotton throw, generously sized for sofas and beds.' },
  // Electronics
  { name: 'Pulse Wireless Earbuds', cat: 'cat_electronics', price: 129, cost: 49, axes: { Color: ['Graphite', 'Pearl'] }, glyph: 'headphones', desc: 'Active noise cancelling earbuds with 30-hour battery life.' },
  { name: 'Orbit Smart Speaker', cat: 'cat_electronics', price: 99, cost: 38, axes: { Color: ['Black', 'White'] }, glyph: 'speaker', desc: '360° room-filling sound with voice control and multi-room sync.' },
  { name: 'Volt 65W GaN Charger', cat: 'cat_electronics', price: 45, cost: 14, axes: { Color: ['White'] }, glyph: 'zap', desc: 'Compact three-port GaN charger for laptop, phone and tablet.' },
  { name: 'Lumen Desk Monitor Light', cat: 'cat_electronics', price: 69, cost: 24, axes: { Color: ['Silver'] }, glyph: 'lamp', desc: 'Asymmetric LED bar that lights your desk without screen glare.' },
  { name: 'Nimbus Mechanical Keyboard', cat: 'cat_electronics', price: 159, cost: 62, axes: { Color: ['Graphite', 'Cream'] }, glyph: 'keyboard', desc: 'Hot-swappable 75% keyboard with gasket-mounted tactile switches.' },
  { name: 'Tempo Fitness Band', cat: 'cat_electronics', price: 79, cost: 28, axes: { Color: ['Black', 'Teal'] }, glyph: 'watch', desc: 'Heart-rate, sleep and workout tracking with a 14-day battery.' },
  { name: 'Drift Portable Projector', cat: 'cat_electronics', price: 289, cost: 120, axes: { Color: ['Grey'] }, glyph: 'cpu', desc: '1080p pocket projector with autofocus and built-in streaming.' },
  // Beauty
  { name: 'Dew Hydrating Serum', cat: 'cat_beauty', price: 38, cost: 9, axes: { Size: ['30ml', '50ml'] }, glyph: 'droplet', desc: 'Hyaluronic acid and niacinamide serum for all-day hydration.' },
  { name: 'Clay Detox Mask', cat: 'cat_beauty', price: 29, cost: 7, axes: { Size: ['75ml'] }, glyph: 'sparkles', desc: 'Kaolin and charcoal mask that clears pores without drying.' },
  { name: 'Oud & Amber Eau de Parfum', cat: 'cat_beauty', price: 112, cost: 31, axes: { Size: ['50ml', '100ml'] }, glyph: 'sparkles', desc: 'Warm oud, amber and saffron — an evening signature scent.' },
  { name: 'Botanic Body Oil', cat: 'cat_beauty', price: 34, cost: 8, axes: { Size: ['100ml'] }, glyph: 'droplet', desc: 'Cold-pressed jojoba and almond oil that absorbs quickly.' },
  { name: 'Silk Repair Shampoo', cat: 'cat_beauty', price: 24, cost: 6, axes: { Size: ['250ml', '500ml'] }, glyph: 'droplet', desc: 'Sulphate-free shampoo with keratin and argan.' },
  { name: 'Daily Mineral Sunscreen', cat: 'cat_beauty', price: 31, cost: 8, axes: { Size: ['50ml'] }, glyph: 'sun', desc: 'Lightweight SPF 50 mineral sunscreen with no white cast.' },
  // Sports
  { name: 'Grip Pro Yoga Mat', cat: 'cat_sports', price: 62, cost: 20, axes: { Color: ['Moss', 'Plum'] }, glyph: 'dumbbell', desc: '5mm natural rubber mat with a non-slip, antimicrobial surface.' },
  { name: 'Summit 32oz Insulated Bottle', cat: 'cat_sports', price: 36, cost: 10, axes: { Color: ['Black', 'Sage', 'Sky'] }, glyph: 'droplet', desc: 'Double-wall steel bottle keeps drinks cold 24h or hot 12h.' },
  { name: 'Ridge Trekking Poles', cat: 'cat_sports', price: 84, cost: 29, axes: { Color: ['Black'] }, glyph: 'mountain', desc: 'Collapsible carbon poles with cork grips, 240g per pole.' },
  { name: 'Sprint Resistance Bands', cat: 'cat_sports', price: 27, cost: 6, axes: { Size: ['Light', 'Medium', 'Heavy'] }, glyph: 'dumbbell', desc: 'Set of three latex-free bands with a carry pouch.' },
  { name: 'Alpine 40L Dry Bag', cat: 'cat_sports', price: 58, cost: 17, axes: { Color: ['Orange', 'Blue'] }, glyph: 'mountain', desc: 'Welded-seam roll-top dry bag rated to IPX6.' },
  { name: 'Cadence Cycling Gloves', cat: 'cat_sports', price: 33, cost: 10, axes: { Size: ['S', 'M', 'L'] }, glyph: 'dumbbell', desc: 'Gel-padded palm gloves with breathable mesh backs.' },
  // Stationery
  { name: 'Atlas Dot-Grid Notebook', cat: 'cat_stationery', price: 18, cost: 4, axes: { Color: ['Black', 'Forest', 'Rust'] }, glyph: 'book', desc: 'A5 hardcover with 120gsm fountain-pen friendly paper.' },
  { name: 'Brass Fountain Pen', cat: 'cat_stationery', price: 74, cost: 22, axes: { Color: ['Brass', 'Graphite'] }, glyph: 'pen', desc: 'Machined brass pen with a smooth steel nib and screw cap.' },
  { name: 'Desk Planner 2027', cat: 'cat_stationery', price: 24, cost: 6, axes: { Color: ['Sand'] }, glyph: 'book', desc: 'Weekly planner with monthly overviews and habit trackers.' },
  { name: 'Linen Bound Sketchbook', cat: 'cat_stationery', price: 22, cost: 5, axes: { Size: ['A5', 'A4'] }, glyph: 'book', desc: 'Thread-sewn sketchbook that opens flat, 160gsm cartridge paper.' },
  { name: 'Marker Set — 24 Colors', cat: 'cat_stationery', price: 39, cost: 11, axes: { Size: ['24 pcs'] }, glyph: 'pen', desc: 'Dual-tip alcohol markers with a professional blendable finish.' },
]

function cartesian(axes: OptionAxes): Record<string, string>[] {
  const entries = Object.entries(axes)
  return entries.reduce<Record<string, string>[]>(
    (acc, [axis, values]) => acc.flatMap((combo) => values.map((v) => ({ ...combo, [axis]: v }))),
    [{}],
  )
}

function skuPart(s: string) {
  return s.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase()
}

function buildProducts(rng: Rng, now: number): Product[] {
  return TEMPLATES.map((t, i) => {
    const catHue = CATEGORIES.find((c) => c.id === t.cat)?.hue ?? 185
    const baseSku = `NX-${skuPart(t.cat.replace('cat_', ''))}-${String(i + 101)}`
    const combos = cartesian(t.axes).slice(0, 8)
    const reorderPoint = rng.pick([5, 8, 10, 12, 15])
    const variants: ProductVariant[] = combos.map((options, vi) => {
      const label = Object.values(options).join(' / ') || 'Default'
      // Larger sizes cost a touch more for a few categories to keep price management interesting.
      const premium = options.Size === 'XL' || options.Size === 'King' || options.Size === '100ml' || options.Size === 'A4' ? 1.06 : 1
      return {
        id: `var_${i + 1}_${vi + 1}`,
        sku: `${baseSku}-${Object.values(options).map(skuPart).join('')}`,
        name: label,
        options,
        price: round2(t.price * premium),
        stock: 0, // assigned together with the movement history
      }
    })
    const created = now - rng.int(30, 380) * DAY
    return {
      id: `prd_${i + 1}`,
      name: t.name,
      sku: baseSku,
      description: t.desc,
      categoryId: t.cat,
      status: rng.weighted<Product['status']>([['active', 90], ['draft', 6], ['archived', 4]]),
      price: t.price,
      compareAtPrice: rng.chance(0.2) ? Math.round(t.price * 1.25) : null,
      cost: t.cost,
      images: [`gen:${catHue}:${t.glyph}`, `gen:${(catHue + 28) % 360}:${t.glyph}`],
      tags: [],
      variants,
      reorderPoint,
      createdAt: iso(created),
      updatedAt: iso(created + rng.int(1, 20) * DAY),
    }
  })
}

// ---------- Customers ----------

const FIRST = ['Amira', 'Hassan', 'Noor', 'Tariq', 'Rania', 'Zaid', 'Hana', 'Faisal', 'Dina', 'Khalid', 'Salma', 'Yara', 'Adam', 'Emma', 'Liam', 'Olivia', 'Noah', 'Sofia', 'Lucas', 'Mia', 'Ethan', 'Chloe', 'Daniel', 'Isabella', 'Marco', 'Elena', 'Ahmed', 'Mariam', 'Ibrahim', 'Lina', 'Jonas', 'Anika', 'Ravi', 'Priya', 'Kenji', 'Yuki', 'Carlos', 'Lucia', 'Omar', 'Fatima'] as const
const LAST = ['Al-Sayed', 'Mansour', 'Khalil', 'Haddad', 'Nasser', 'Rahman', 'Bashir', 'Saleh', 'Youssef', 'Darwish', 'Smith', 'Johnson', 'Walker', 'Meyer', 'Rossi', 'Dubois', 'Garcia', 'Silva', 'Novak', 'Larsen', 'Patel', 'Sharma', 'Tanaka', 'Kim', 'Okafor', 'Haddadin', 'Awad', 'Karam'] as const
const LOCATIONS: readonly { city: string; country: string; w: number }[] = [
  { city: 'Dubai', country: 'UAE', w: 14 }, { city: 'Abu Dhabi', country: 'UAE', w: 6 },
  { city: 'Riyadh', country: 'Saudi Arabia', w: 10 }, { city: 'Jeddah', country: 'Saudi Arabia', w: 5 },
  { city: 'Cairo', country: 'Egypt', w: 9 }, { city: 'Alexandria', country: 'Egypt', w: 3 },
  { city: 'Doha', country: 'Qatar', w: 4 }, { city: 'Kuwait City', country: 'Kuwait', w: 3 },
  { city: 'Amman', country: 'Jordan', w: 3 }, { city: 'London', country: 'United Kingdom', w: 6 },
  { city: 'Berlin', country: 'Germany', w: 4 }, { city: 'Paris', country: 'France', w: 3 },
  { city: 'New York', country: 'United States', w: 6 }, { city: 'Toronto', country: 'Canada', w: 3 },
  { city: 'Singapore', country: 'Singapore', w: 2 },
]

function buildCustomers(rng: Rng, now: number): Customer[] {
  const seen = new Set<string>()
  const list: Customer[] = []
  let i = 0
  while (list.length < 150) {
    i++
    const first = rng.pick(FIRST)
    const last = rng.pick(LAST)
    const name = `${first} ${last}`
    const email = `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, '') + (seen.has(name) ? list.length : '') + '@' + rng.pick(['gmail.com', 'outlook.com', 'icloud.com', 'proton.me', 'mail.com'])
    if (seen.has(email)) continue
    seen.add(name)
    seen.add(email)
    const loc = rng.weighted(LOCATIONS.map((l) => [l, l.w] as const))
    // More recent signups are more likely (growing business).
    const age = Math.floor(Math.pow(rng.next(), 1.6) * 420) + 2
    list.push({
      id: `cus_${list.length + 1}`,
      name,
      email,
      phone: `+${rng.pick([971, 966, 20, 974, 44, 49, 1])} ${rng.int(50, 59)} ${rng.int(100, 999)} ${rng.int(1000, 9999)}`,
      country: loc.country,
      city: loc.city,
      marketingOptIn: rng.chance(0.62),
      notes: rng.chance(0.08) ? 'Prefers evening delivery windows.' : '',
      createdAt: iso(now - age * DAY - rng.int(0, 23) * HOUR),
    })
    if (i > 2000) break
  }
  return list.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((c, idx) => ({ ...c, id: `cus_${idx + 1}` }))
}

// ---------- Orders ----------

const SETTINGS: StoreSettings = {
  storeName: 'Nexora Supply Co.',
  supportEmail: 'support@nexora.demo',
  currency: 'USD',
  timezone: 'Asia/Dubai',
  lowStockThreshold: 10,
  taxRate: 5,
}

function statusPath(final: OrderStatus): OrderStatus[] {
  switch (final) {
    case 'pending': return ['pending']
    case 'processing': return ['pending', 'processing']
    case 'shipped': return ['pending', 'processing', 'shipped']
    case 'delivered': return ['pending', 'processing', 'shipped', 'delivered']
    case 'cancelled': return ['pending', 'cancelled']
    case 'refunded': return ['pending', 'processing', 'shipped', 'delivered', 'refunded']
  }
}

function buildOrders(rng: Rng, now: number, products: Product[], customers: Customer[], users: User[]) {
  const activeProducts = products.filter((p) => p.status === 'active')
  // Popularity: a few hero products sell much more, giving realistic "top sellers".
  const popularity = new Map(activeProducts.map((p) => [p.id, Math.pow(rng.next(), 2.2) * 10 + 0.4]))
  const staff = users.filter((u) => u.status === 'active')
  const start = now - 365 * DAY
  const TOTAL = 560

  // Customer propensity to order (a few heavy buyers).
  const propensity = new Map(customers.map((c) => [c.id, Math.pow(rng.next(), 2.4) * 8 + 0.3]))

  // Order timestamps: growth trend + weekly rhythm + a Nov/Dec bump.
  const stamps: number[] = []
  while (stamps.length < TOTAL) {
    const t = start + rng.next() * (now - start - 20 * 60_000)
    const progress = (t - start) / (now - start)
    const month = new Date(t).getUTCMonth()
    const dow = new Date(t).getUTCDay()
    let weight = 0.45 + 0.9 * progress
    if (month === 10 || month === 11) weight *= 1.45
    if (dow === 5 || dow === 6) weight *= 0.8
    if (rng.next() < weight / 1.9) stamps.push(t)
  }
  stamps.sort((a, b) => a - b)

  const orders: Order[] = []
  stamps.forEach((createdMs, index) => {
    const eligible = customers.filter((c) => new Date(c.createdAt).getTime() <= createdMs)
    const customer = rng.weighted(eligible.map((c) => [c, propensity.get(c.id) ?? 1] as const))
    const lineCount = rng.weighted<number>([[1, 52], [2, 30], [3, 13], [4, 5]])
    const chosen = new Set<string>()
    const items: OrderItem[] = []
    for (let l = 0; l < lineCount; l++) {
      const product = rng.weighted(activeProducts.map((p) => [p, popularity.get(p.id) ?? 1] as const))
      if (chosen.has(product.id)) continue
      chosen.add(product.id)
      const variant = rng.pick(product.variants)
      items.push({
        productId: product.id,
        variantId: variant.id,
        name: product.name,
        variantName: variant.name,
        sku: variant.sku,
        quantity: rng.weighted<number>([[1, 74], [2, 20], [3, 6]]),
        unitPrice: variant.price,
      })
    }
    const subtotal = round2(items.reduce((s, it) => s + it.unitPrice * it.quantity, 0))
    const discount = rng.chance(0.16) ? round2(subtotal * rng.pick([0.05, 0.1, 0.15, 0.2])) : 0
    const shipping = subtotal - discount >= 100 ? 0 : rng.pick([6, 8, 9.5])
    const tax = round2((subtotal - discount) * (SETTINGS.taxRate / 100))
    const total = round2(subtotal - discount + shipping + tax)

    const ageDays = (now - createdMs) / DAY
    let final: OrderStatus
    if (ageDays < 1.5) final = rng.weighted<OrderStatus>([['pending', 60], ['processing', 35], ['cancelled', 5]])
    else if (ageDays < 5) final = rng.weighted<OrderStatus>([['processing', 35], ['shipped', 50], ['pending', 8], ['cancelled', 7]])
    else if (ageDays < 12) final = rng.weighted<OrderStatus>([['shipped', 30], ['delivered', 58], ['cancelled', 8], ['refunded', 4]])
    else final = rng.weighted<OrderStatus>([['delivered', 87], ['cancelled', 6], ['refunded', 7]])

    const path = statusPath(final)
    const timeline: OrderTimelineEntry[] = []
    let cursor = createdMs
    path.forEach((status, idx) => {
      if (idx > 0) cursor += rng.int(3, 36) * HOUR
      cursor = Math.min(cursor, now - 60_000)
      timeline.push({ status, at: iso(cursor), by: idx === 0 ? null : rng.pick(staff).id })
    })

    const method = rng.weighted<PaymentMethod>([['card', 62], ['paypal', 12], ['bank_transfer', 8], ['cash_on_delivery', 18]])
    let paymentStatus: PaymentStatus
    if (final === 'refunded' || (final === 'cancelled' && method !== 'cash_on_delivery' && rng.chance(0.8))) paymentStatus = 'refunded'
    else if (final === 'cancelled') paymentStatus = 'pending'
    else if (final === 'delivered') paymentStatus = 'paid'
    else if (method === 'cash_on_delivery') paymentStatus = 'pending'
    else paymentStatus = rng.chance(0.05) ? 'failed' : 'paid'

    orders.push({
      id: `ord_${index + 1}`,
      number: `NX-${10000 + index + 1}`,
      customerId: customer.id,
      status: final,
      paymentStatus,
      paymentMethod: method,
      channel: rng.weighted<SalesChannel>([['web', 48], ['mobile', 27], ['marketplace', 15], ['pos', 10]]),
      items,
      subtotal,
      shipping,
      tax,
      discount,
      total,
      shippingAddress: { line1: `${rng.int(1, 240)} ${rng.pick(['Palm', 'Olive', 'Harbor', 'Garden', 'Maple', 'Sunset', 'Cedar'])} ${rng.pick(['Street', 'Avenue', 'Road', 'Lane'])}`, city: customer.city, country: customer.country },
      note: rng.chance(0.07) ? rng.pick(['Please leave with the concierge.', 'Gift wrap, no invoice in the box.', 'Call before delivery.']) : '',
      timeline,
      createdAt: iso(createdMs),
      updatedAt: timeline[timeline.length - 1]!.at,
    })
  })
  return orders
}

// ---------- Inventory ----------

interface RawEvent {
  at: number
  type: InventoryMovement['type']
  delta: number
  reason: string
  orderId: string | null
  userId: string | null
}

function buildInventory(rng: Rng, now: number, products: Product[], orders: Order[], users: User[]) {
  const movements: InventoryMovement[] = []
  const staff = users.filter((u) => u.status === 'active')
  const byVariant = new Map<string, RawEvent[]>()
  const push = (variantId: string, e: RawEvent) => {
    const list = byVariant.get(variantId) ?? []
    list.push(e)
    byVariant.set(variantId, list)
  }

  for (const o of orders) {
    for (const it of o.items) {
      push(it.variantId, { at: new Date(o.createdAt).getTime(), type: 'sale', delta: -it.quantity, reason: `Order ${o.number}`, orderId: o.id, userId: null })
      if (o.status === 'cancelled') {
        const cancelledAt = o.timeline.find((t) => t.status === 'cancelled')
        push(it.variantId, { at: new Date(cancelledAt?.at ?? o.updatedAt).getTime(), type: 'return', delta: it.quantity, reason: `Cancelled ${o.number}`, orderId: o.id, userId: cancelledAt?.by ?? null })
      }
    }
  }

  const openingAt = now - 395 * DAY
  let n = 0
  for (const product of products) {
    for (const variant of product.variants) {
      // Target stock now: some out, some low, most healthy.
      const roll = rng.next()
      const target = roll < 0.07 ? 0 : roll < 0.2 ? rng.int(1, product.reorderPoint) : product.reorderPoint + rng.int(4, 90)
      variant.stock = target

      const events = byVariant.get(variant.id) ?? []
      for (let d = 0; d < rng.int(0, 2); d++) {
        events.push({ at: now - rng.int(10, 300) * DAY, type: 'damage', delta: -rng.int(1, 3), reason: rng.pick(['Damaged in warehouse', 'Quality check failed', 'Customer return — unsellable']), orderId: null, userId: rng.pick(staff).id })
      }
      if (rng.chance(0.25)) {
        events.push({ at: now - rng.int(5, 200) * DAY, type: 'adjustment', delta: rng.pick([-2, -1, 1, 2, 3]), reason: 'Cycle count correction', orderId: null, userId: rng.pick(staff).id })
      }
      // Restock slots every ~100-130 days, walking backward from now.
      const slots: number[] = []
      for (let t = now - rng.int(8, 60) * DAY; t > openingAt + 20 * DAY; t -= rng.int(95, 130) * DAY) slots.push(t)

      const timeline = [
        ...events.map((e) => ({ kind: 'event' as const, at: e.at, event: e })),
        ...slots.map((at) => ({ kind: 'slot' as const, at })),
      ].sort((a, b) => b.at - a.at)

      // need[i]: minimum balance required when we arrive at timeline[i] (walking back in time)
      // so that every earlier event can still be applied without going negative.
      const need = new Array<number>(timeline.length + 1).fill(0)
      for (let i = timeline.length - 1; i >= 0; i--) {
        const entry = timeline[i]!
        need[i] = entry.kind === 'event' ? Math.max(0, (need[i + 1] as number) + entry.event.delta) : (need[i + 1] as number)
      }
      let balance = Math.max(target, need[0] as number)
      variant.stock = balance
      const out: InventoryMovement[] = []
      timeline.forEach((entry, i) => {
        if (entry.kind === 'event') {
          const e = entry.event
          out.push({ id: '', productId: product.id, variantId: variant.id, type: e.type, quantity: e.delta, balanceAfter: balance, reason: e.reason, orderId: e.orderId, userId: e.userId, createdAt: iso(e.at) })
          balance -= e.delta
        } else {
          const leave = Math.max(rng.int(2, 18), need[i + 1] as number)
          const qty = balance - leave
          if (qty >= 12) {
            out.push({ id: '', productId: product.id, variantId: variant.id, type: 'restock', quantity: qty, balanceAfter: balance, reason: `Supplier shipment PO-${rng.int(2100, 2999)}`, orderId: null, userId: rng.pick(staff).id, createdAt: iso(entry.at) })
            balance = leave
          }
        }
      })
      if (balance > 0) {
        out.push({ id: '', productId: product.id, variantId: variant.id, type: 'initial', quantity: balance, balanceAfter: balance, reason: 'Opening stock', orderId: null, userId: null, createdAt: iso(openingAt) })
      }
      for (const m of out) movements.push(m)
      n++
    }
  }
  void n
  movements.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  movements.forEach((m, i) => { m.id = `mov_${i + 1}` })
  return movements
}

// ---------- Activity / notifications ----------

function buildActivity(orders: Order[], users: User[], products: Product[]): ActivityEntry[] {
  const events: ActivityEntry[] = []
  for (const o of orders.slice(-60)) {
    for (const t of o.timeline) {
      if (t.status === 'pending') continue
      events.push({ id: '', type: 'order_status', actorId: t.by, subject: o.number, detail: t.status, createdAt: t.at })
    }
  }
  const last = events.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 18)
  const manager = users.find((u) => u.role === 'manager')
  const nowMs = Date.now()
  const extra: ActivityEntry[] = [
    { id: '', type: 'product_created', actorId: manager?.id ?? null, subject: products[products.length - 1]!.name, detail: '', createdAt: iso(nowMs - 2 * DAY - 3 * HOUR) },
    { id: '', type: 'team_invited', actorId: 'usr_admin', subject: 'Youssef Aziz', detail: 'staff', createdAt: iso(nowMs - 5 * DAY) },
    { id: '', type: 'stock_adjusted', actorId: 'usr_manager2', subject: products[3]!.name, detail: '+24', createdAt: iso(nowMs - 3 * DAY - 2 * HOUR) },
  ]
  return [...last, ...extra]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((a, i) => ({ ...a, id: `act_${i + 1}` }))
}

function buildNotifications(now: number, products: Product[], orders: Order[]): AppNotification[] {
  const list: AppNotification[] = []
  const lowVariants = products
    .flatMap((p) => p.variants.map((v) => ({ p, v })))
    .filter(({ p, v }) => p.status === 'active' && v.stock <= p.reorderPoint)
    .sort((a, b) => a.v.stock - b.v.stock)
    .slice(0, 4)
  lowVariants.forEach(({ p, v }, i) => {
    const out = v.stock === 0
    list.push({
      id: '',
      kind: out ? 'out_of_stock' : 'low_stock',
      title: out ? `${p.name} is out of stock` : `Low stock: ${p.name}`,
      body: out ? `Variant ${v.name} (${v.sku}) has no units left.` : `Variant ${v.name} has only ${v.stock} left (reorder point ${p.reorderPoint}).`,
      href: '/inventory',
      read: i > 1,
      createdAt: iso(now - (i + 1) * 5 * HOUR),
    })
  })
  orders.filter((o) => o.status === 'pending').slice(-2).forEach((o, i) => {
    list.push({ id: '', kind: 'order', title: `New order ${o.number}`, body: `A new order of $${o.total.toFixed(2)} is waiting to be processed.`, href: `/orders/${o.id}`, read: i === 0, createdAt: o.createdAt })
  })
  list.push({ id: '', kind: 'team', title: 'Youssef Aziz was invited', body: 'The invitation to join as Staff is pending acceptance.', href: '/team', read: true, createdAt: iso(now - 5 * DAY) })
  list.push({ id: '', kind: 'system', title: 'Welcome to Nexora', body: 'This workspace runs on demo data stored in your browser.', href: '/settings', read: true, createdAt: iso(now - 30 * DAY) })
  return list
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((n, i) => ({ ...n, id: `ntf_${i + 1}` }))
}

function buildTraffic(rng: Rng, now: number, orders: Order[]): Record<string, number> {
  const perDay = new Map<string, number>()
  for (const o of orders) perDay.set(o.createdAt.slice(0, 10), (perDay.get(o.createdAt.slice(0, 10)) ?? 0) + 1)
  const traffic: Record<string, number> = {}
  for (let d = 0; d <= 366; d++) {
    const key = dayKey(now - d * DAY)
    const orderCount = perDay.get(key) ?? 0
    // ~2.2–3.4% conversion → sessions follow orders with noise, plus baseline browsing.
    const conversion = 0.022 + rng.next() * 0.012
    traffic[key] = Math.round((orderCount / conversion) * (0.85 + rng.next() * 0.3)) + rng.int(18, 55)
  }
  return traffic
}

export function buildSeed(now: number = Date.now()): SeedData {
  const rng = createRng(20260101)
  const users = buildUsers(now)
  const products = buildProducts(rng, now)
  const customers = buildCustomers(rng, now)
  const orders = buildOrders(rng, now, products, customers, users)
  const movements = buildInventory(rng, now, products, orders, users)
  const defaultPrefs: NotificationPrefs = { orderCreated: true, orderStatus: true, lowStock: true, weeklyReport: false, productUpdates: false, channelEmail: true, channelPush: true }
  return {
    users,
    passwords: Object.fromEntries(users.map((u) => [u.id, DEMO_PASSWORD])),
    categories: CATEGORIES,
    products,
    customers,
    orders,
    movements,
    activity: buildActivity(orders, users, products),
    notifications: buildNotifications(now, products, orders),
    notificationPrefs: Object.fromEntries(users.map((u) => [u.id, { ...defaultPrefs }])),
    settings: { ...SETTINGS },
    traffic: buildTraffic(rng, now, orders),
  }
}
