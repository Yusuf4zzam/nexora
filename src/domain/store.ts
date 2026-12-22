export const CURRENCIES = ['USD', 'EUR', 'GBP', 'AED', 'SAR', 'EGP'] as const
export const TIMEZONES = ['Asia/Dubai', 'Asia/Riyadh', 'Africa/Cairo', 'Europe/London', 'America/New_York', 'UTC'] as const
export type Currency = (typeof CURRENCIES)[number]
export type Timezone = (typeof TIMEZONES)[number]
