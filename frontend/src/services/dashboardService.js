import { USE_MOCK, apiRequest } from './api';
import { MOCK_DASHBOARD_SUMMARY } from './mockData';

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getDashboardSummary() {
  if (USE_MOCK) {
    await delay(220);
    return {
      ...MOCK_DASHBOARD_SUMMARY,
      is_mock: true,
    };
  }

  return apiRequest('/dashboard');
}
