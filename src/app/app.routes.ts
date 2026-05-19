import { Routes } from '@angular/router';

import { AnalyticsStudioPageComponent } from './pages/analytics-studio-page.component';
import { DashboardPageComponent } from './pages/dashboard-page.component';
import { DealExtractorPageComponent } from './pages/deal-extractor-page.component';
import { InputsPageComponent } from './pages/inputs-page.component';
import { StatusPageComponent } from './pages/status-page.component';

export const appRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'studio' },
  { path: 'studio', component: AnalyticsStudioPageComponent },
  { path: 'adjustments', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'status', component: StatusPageComponent },
  { path: 'inputs', component: InputsPageComponent },
  { path: 'dashboard', component: DashboardPageComponent },
  { path: 'deal-extractor', component: DealExtractorPageComponent },
];
