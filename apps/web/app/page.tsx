import { TodayDashboard } from '../components/dashboard/today-dashboard';
import { farmLocalYesterdayIso } from '../lib/dashboard-model';

export const dynamic = 'force-dynamic';

export default function TodayPage() {
  return <TodayDashboard initialFarmDate={farmLocalYesterdayIso()} />;
}
