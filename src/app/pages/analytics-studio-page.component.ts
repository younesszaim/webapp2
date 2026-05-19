import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

import { AgStudio } from 'ag-studio-angular';
import { Avatar } from 'primeng/avatar';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { Chip } from 'primeng/chip';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { Tag } from 'primeng/tag';
import type {
  AgDataSourcesDefinition,
  AgReportState,
  AgStudioApi,
  AgStudioMode,
  AgStudioReadyEvent,
  AgStudioStateUpdatedEvent,
} from 'ag-studio';

interface CustomerRow {
  customerId: string;
  customerName: string;
  region: string;
  country: string;
  segment: string;
}

interface ProductRow {
  productId: string;
  productName: string;
  productFamily: string;
  productLine: string;
}

interface OrderRow {
  orderId: string;
  customerId: string;
  productId: string;
  month: string;
  channel: string;
  units: number;
  revenue: number;
  cost: number;
  discount: number;
}

const REPORT_STORAGE_KEY = 'northstar-ag-studio-report';

@Component({
  selector: 'app-analytics-studio-page',
  standalone: true,
  imports: [CommonModule, AgStudio, Avatar, Button, Card, Chip, Tabs, TabList, Tab, TabPanels, TabPanel, Tag],
  template: `
    <section class="studio-page">
      <div class="studio-hero-grid">
        <div class="studio-hero-copy">
          <div class="hero-badge-row">
            <p-chip label="AG Studio Canvas"></p-chip>
            <p-tag value="PrimeNG Shell" severity="contrast"></p-tag>
          </div>

          <h1>Shadcn-inspired analytics workspace, now powered by AG Studio</h1>
          <p class="studio-hero-text">
            Give business users a calm, high-signal dashboard builder with drag-and-drop widgets, joined data
            sources, calculated fields, and exportable report state without sending them to another product.
          </p>

          <div class="studio-hero-actions">
            <p-button label="Open Builder" icon="pi pi-arrow-up-right" (onClick)="setMode('edit')"></p-button>
            <p-button
              label="Preview Viewer Mode"
              icon="pi pi-eye"
              severity="secondary"
              [outlined]="true"
              (onClick)="setMode('view')"
            ></p-button>
          </div>
        </div>

        <p-card styleClass="hero-summary-card">
          <ng-template pTemplate="header">
            <div class="hero-summary-head">
              <div>
                <p class="mini-eyebrow">Workspace Status</p>
                <h3>Ready for analysts</h3>
              </div>
              <p-avatar label="BI" shape="circle"></p-avatar>
            </div>
          </ng-template>

          <div class="hero-summary-metrics">
            <div>
              <span>Sources</span>
              <strong>3 live demo tables</strong>
            </div>
            <div>
              <span>Relationships</span>
              <strong>Orders joined to products and customers</strong>
            </div>
            <div>
              <span>Autosave</span>
              <strong>{{ saveStatus }}</strong>
            </div>
          </div>
        </p-card>
      </div>

      <section class="kpi-overview-grid">
        <p-card styleClass="kpi-card">
          <div class="kpi-card-value">12</div>
          <div class="kpi-card-label">Seeded orders</div>
          <div class="kpi-card-subtle">Instant demo data for the builder</div>
        </p-card>

        <p-card styleClass="kpi-card">
          <div class="kpi-card-value">3</div>
          <div class="kpi-card-label">Calculated fields</div>
          <div class="kpi-card-subtle">Margin, margin total, and discount rate</div>
        </p-card>

        <p-card styleClass="kpi-card">
          <div class="kpi-card-value">{{ studioMode === 'edit' ? 'Edit' : 'View' }}</div>
          <div class="kpi-card-label">Current mode</div>
          <div class="kpi-card-subtle">Switch between authoring and consumer experience</div>
        </p-card>

        <p-card styleClass="kpi-card">
          <div class="kpi-card-value">{{ studioReadyAt || 'Pending' }}</div>
          <div class="kpi-card-label">Studio status</div>
          <div class="kpi-card-subtle">Ready time shown after canvas initialization</div>
        </p-card>
      </section>

      <section class="dashboard-panel">
        <div class="dashboard-panel-head">
          <div>
            <p class="mini-eyebrow">Workspace Controls</p>
            <h3>Report builder shell</h3>
          </div>

          <div class="dashboard-panel-actions">
            <p-button
              label="Export JSON"
              icon="pi pi-download"
              severity="secondary"
              [outlined]="true"
              [disabled]="!studioApi"
              (onClick)="downloadState()"
            ></p-button>
            <p-button
              label="Reset Report"
              icon="pi pi-refresh"
              severity="secondary"
              [outlined]="true"
              (onClick)="clearSavedReport()"
            ></p-button>
          </div>
        </div>

        <p-tabs value="overview" class="northstar-tabs">
          <p-tablist>
            <p-tab value="overview">Overview</p-tab>
            <p-tab value="model">Data Model</p-tab>
            <p-tab value="publish">Publish Flow</p-tab>
          </p-tablist>

          <p-tabpanels>
            <p-tabpanel value="overview">
              <div class="tab-card-grid">
                <p-card styleClass="info-card">
                  <h4>Drag-and-drop dashboards</h4>
                  <p>Users can lay out KPI tiles, charts, and data grids inside the AG Studio canvas.</p>
                </p-card>
                <p-card styleClass="info-card">
                  <h4>Cross-filtering by design</h4>
                  <p>Widgets interact through shared dimensions and built-in page-level filtering.</p>
                </p-card>
                <p-card styleClass="info-card">
                  <h4>Report state persistence</h4>
                  <p>The current report JSON autosaves in browser storage and can be exported anytime.</p>
                </p-card>
              </div>
            </p-tabpanel>

            <p-tabpanel value="model">
              <div class="tab-card-grid">
                <p-card styleClass="info-card">
                  <h4>Customers</h4>
                  <p>Regional and segment attributes provide drill-down and cross-filter dimensions.</p>
                </p-card>
                <p-card styleClass="info-card">
                  <h4>Products</h4>
                  <p>Product family and line add business structure on top of transactional orders.</p>
                </p-card>
                <p-card styleClass="info-card">
                  <h4>Orders</h4>
                  <p>Revenue, cost, units, and discount drive the main measures and calculated fields.</p>
                </p-card>
              </div>
            </p-tabpanel>

            <p-tabpanel value="publish">
              <div class="tab-card-grid">
                <p-card styleClass="info-card">
                  <h4>Author in edit mode</h4>
                  <p>Create a baseline dashboard experience for business teams, then lock the layout.</p>
                </p-card>
                <p-card styleClass="info-card">
                  <h4>Switch to viewer mode</h4>
                  <p>Keep interaction and filtering while preventing accidental layout changes.</p>
                </p-card>
                <p-card styleClass="info-card">
                  <h4>Persist or export state</h4>
                  <p>Store reports in your backend later using the same JSON state we expose here.</p>
                </p-card>
              </div>
            </p-tabpanel>
          </p-tabpanels>
        </p-tabs>
      </section>

      <section class="dashboard-panel studio-stage-panel">
        <div class="dashboard-panel-head">
          <div>
            <p class="mini-eyebrow">Interactive Canvas</p>
            <h3>AG Studio workspace</h3>
          </div>

          <div class="studio-stage-badges">
            <p-tag [value]="studioMode === 'edit' ? 'Editor unlocked' : 'Viewer mode'" severity="secondary"></p-tag>
            <p-chip label="3 sources"></p-chip>
            <p-chip label="2 joins"></p-chip>
            <p-chip label="3 expressions"></p-chip>
          </div>
        </div>

        <div class="studio-host">
          <ag-studio
            [data]="studioData"
            [initialState]="initialState"
            [mode]="studioMode"
            studioId="northstar-analytics-studio"
            (apiReady)="onApiReady($event.api)"
            (studioReady)="onStudioReady($event)"
            (stateUpdated)="onStateUpdated($event)"
          />
        </div>
      </section>
    </section>
  `,
})
export class AnalyticsStudioPageComponent {
  studioApi?: AgStudioApi;
  studioMode: AgStudioMode = 'edit';
  initialState = this.loadInitialState();
  saveStatus = this.initialState ? 'loaded from browser storage' : 'ready to autosave';
  studioReadyAt = '';

  readonly customers: CustomerRow[] = [
    { customerId: 'C001', customerName: 'Atlas Manufacturing', region: 'EMEA', country: 'France', segment: 'Enterprise' },
    { customerId: 'C002', customerName: 'Bluewave Foods', region: 'EMEA', country: 'Germany', segment: 'SME' },
    { customerId: 'C003', customerName: 'Crest Retail Group', region: 'Americas', country: 'USA', segment: 'Mid Market' },
    { customerId: 'C004', customerName: 'Dune Logistics', region: 'EMEA', country: 'UK', segment: 'Enterprise' },
    { customerId: 'C005', customerName: 'Evergreen Payments', region: 'APAC', country: 'Singapore', segment: 'SME' },
    { customerId: 'C006', customerName: 'Falcon Telecom', region: 'EMEA', country: 'Morocco', segment: 'Mid Market' },
  ];

  readonly products: ProductRow[] = [
    { productId: 'P001', productName: 'Treasury Suite', productFamily: 'Liquidity', productLine: 'Core' },
    { productId: 'P002', productName: 'Cash Forecast', productFamily: 'Forecasting', productLine: 'Planner' },
    { productId: 'P003', productName: 'Payments Hub', productFamily: 'Payments', productLine: 'Operations' },
    { productId: 'P004', productName: 'Risk Monitor', productFamily: 'Risk', productLine: 'Insights' },
  ];

  readonly orders: OrderRow[] = [
    { orderId: 'O1001', customerId: 'C001', productId: 'P001', month: '2026-01', channel: 'Direct', units: 42, revenue: 210000, cost: 131000, discount: 6000 },
    { orderId: 'O1002', customerId: 'C002', productId: 'P002', month: '2026-01', channel: 'Partner', units: 35, revenue: 98000, cost: 61000, discount: 4000 },
    { orderId: 'O1003', customerId: 'C003', productId: 'P002', month: '2026-02', channel: 'Digital', units: 51, revenue: 144000, cost: 85000, discount: 6500 },
    { orderId: 'O1004', customerId: 'C004', productId: 'P004', month: '2026-02', channel: 'Direct', units: 27, revenue: 162000, cost: 94000, discount: 3000 },
    { orderId: 'O1005', customerId: 'C001', productId: 'P003', month: '2026-03', channel: 'Digital', units: 65, revenue: 188000, cost: 109000, discount: 5000 },
    { orderId: 'O1006', customerId: 'C005', productId: 'P003', month: '2026-03', channel: 'Direct', units: 72, revenue: 205000, cost: 118000, discount: 7200 },
    { orderId: 'O1007', customerId: 'C006', productId: 'P004', month: '2026-04', channel: 'Partner', units: 31, revenue: 119000, cost: 72000, discount: 2800 },
    { orderId: 'O1008', customerId: 'C003', productId: 'P001', month: '2026-04', channel: 'Direct', units: 39, revenue: 236000, cost: 141000, discount: 5100 },
    { orderId: 'O1009', customerId: 'C004', productId: 'P001', month: '2026-05', channel: 'Partner', units: 44, revenue: 249000, cost: 154000, discount: 7600 },
    { orderId: 'O1010', customerId: 'C005', productId: 'P002', month: '2026-05', channel: 'Digital', units: 57, revenue: 161000, cost: 94000, discount: 5300 },
    { orderId: 'O1011', customerId: 'C006', productId: 'P003', month: '2026-05', channel: 'Direct', units: 63, revenue: 173000, cost: 102000, discount: 4800 },
    { orderId: 'O1012', customerId: 'C002', productId: 'P004', month: '2026-06', channel: 'Partner', units: 29, revenue: 126000, cost: 76000, discount: 3500 },
  ];

  readonly studioData: AgDataSourcesDefinition = {
    sources: [
      {
        id: 'customers',
        name: 'Customers',
        data: this.customers,
      },
      {
        id: 'products',
        name: 'Products',
        data: this.products,
      },
      {
        id: 'orders',
        name: 'Orders',
        data: this.orders,
      },
    ],
    relationships: [
      {
        id: 'orders-to-customers',
        source: { tableId: 'orders', fieldId: 'customerId' },
        target: { tableId: 'customers', fieldId: 'customerId' },
        type: 'many-to-one',
      },
      {
        id: 'orders-to-products',
        source: { tableId: 'orders', fieldId: 'productId' },
        target: { tableId: 'products', fieldId: 'productId' },
        type: 'many-to-one',
      },
    ],
    expressions: [
      {
        id: 'grossMargin',
        name: 'Gross Margin',
        format: 'currency',
        isMeasure: false,
        expression: {
          operator: 'subtract',
          inputs: [{ id: 'orders.revenue' }, { id: 'orders.cost' }],
        },
      },
      {
        id: 'discountRate',
        name: 'Discount Rate',
        format: 'percent',
        isMeasure: false,
        expression: {
          operator: 'divide',
          inputs: [{ id: 'orders.discount' }, { id: 'orders.revenue' }],
        },
      },
      {
        id: 'grossMarginTotal',
        name: 'Gross Margin Total',
        format: 'currency',
        isMeasure: true,
        expression: {
          operator: 'subtract',
          inputs: [
            { id: 'orders.revenue', aggregation: 'sum' },
            { id: 'orders.cost', aggregation: 'sum' },
          ],
        },
      },
    ],
  };

  setMode(mode: AgStudioMode): void {
    this.studioMode = mode;
  }

  onApiReady(api: AgStudioApi): void {
    this.studioApi = api;
  }

  onStudioReady(_event: AgStudioReadyEvent): void {
    this.studioReadyAt = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  onStateUpdated(event: AgStudioStateUpdatedEvent): void {
    localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(event.state));
    this.saveStatus = 'saved automatically in browser storage';
  }

  downloadState(): void {
    if (!this.studioApi) {
      return;
    }

    const state = this.studioApi.getState();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'northstar-ag-studio-report.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  clearSavedReport(): void {
    localStorage.removeItem(REPORT_STORAGE_KEY);
    window.location.reload();
  }

  private loadInitialState(): AgReportState | undefined {
    try {
      const saved = localStorage.getItem(REPORT_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as AgReportState) : undefined;
    } catch {
      return undefined;
    }
  }
}
