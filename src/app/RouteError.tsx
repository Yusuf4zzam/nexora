import { ErrorState } from '@/components/shared/ErrorState'

export function RouteError() {
  return <div className="grid min-h-[50vh] place-items-center"><ErrorState /></div>
}
