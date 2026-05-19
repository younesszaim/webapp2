import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import {
  AllCommunityModule,
  CellClickedEvent,
  ColDef,
  GridApi,
  GridReadyEvent,
  ValueFormatterParams,
} from 'ag-grid-community';

import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { InputText } from 'primeng/inputtext';
import { Tag } from 'primeng/tag';

import {
  AdjustmentContextResponse,
  AdjustmentEntry,
  AdjustmentSimulationResponse,
  AdjustmentTradeCandidate,
  LiquidityDashboardRow,
  VersionStatus,
} from '../models/limon.models';
import { LimonApiService } from '../services/limon-api.service';

const ADJUSTMENT_FALLBACKS: Record<string, AdjustmentContextResponse> = {
  '2026-05-11|REGULATORY|Equity': {
    request: { as_of_date: '2026-05-11', version_name: 'REGULATORY', business_line: 'Equity' },
    available_books: ['Trading Assets', 'Prime Brokerage', 'Treasury Buffer', 'Client Funding'],
    draft_adjustments: [
      {
        adjustment_id: 'adj_eq_001',
        adjustment_type: 'update_amount',
        trade_id: 'EQ-TRD-008421',
        book: 'Trading Assets',
        instrument_type: 'Equities',
        side: 'Actif',
        amount_delta: -2450000,
        lcr_override: null,
        hqla_level: 'Level 1 HQLA',
        comment: 'Correct overstated trade amount received from front office feed.',
        status: 'draft',
      },
      {
        adjustment_id: 'adj_eq_002',
        adjustment_type: 'fictional_trade',
        trade_id: 'MANUAL-EQ-001',
        book: 'Client Funding',
        instrument_type: 'Broker Deposits',
        side: 'Passif',
        amount_delta: -5600000,
        lcr_override: 104.2,
        hqla_level: 'Operational',
        comment: 'Manual placeholder until front-desk booking is completed.',
        status: 'draft',
      },
    ],
    base_balance_sheet: [
      { row_id: 'eq-a-1', hierarchy: ['Actif', 'Trading Assets', 'Equities', 'Level 1 HQLA'], side: 'Actif', level_1: 'Trading Assets', level_2: 'Equities', level_3: 'Level 1 HQLA', depth: 3, balance_0d: 82000000, assets: 82000000, inflows: 12000000, outflows: 0, hqla: 54000000, lcr: 132.4 },
      { row_id: 'eq-a-2', hierarchy: ['Actif', 'Prime Brokerage', 'Margin Receivables', 'Non-HQLA'], side: 'Actif', level_1: 'Prime Brokerage', level_2: 'Margin Receivables', level_3: 'Non-HQLA', depth: 3, balance_0d: 31500000, assets: 31500000, inflows: 8400000, outflows: 0, hqla: 0, lcr: 0 },
      { row_id: 'eq-a-3', hierarchy: ['Actif', 'Treasury Buffer', 'Cash at Central Bank', 'Level 1 HQLA'], side: 'Actif', level_1: 'Treasury Buffer', level_2: 'Cash at Central Bank', level_3: 'Level 1 HQLA', depth: 3, balance_0d: 46200000, assets: 46200000, inflows: 3800000, outflows: 0, hqla: 46200000, lcr: 156.2 },
      { row_id: 'eq-p-1', hierarchy: ['Passif', 'Secured Funding', 'Equity Finance Repo', '0-30D'], side: 'Passif', level_1: 'Secured Funding', level_2: 'Equity Finance Repo', level_3: '0-30D', depth: 3, balance_0d: -58400000, assets: 0, inflows: 0, outflows: 21400000, hqla: 0, lcr: 0 },
      { row_id: 'eq-p-2', hierarchy: ['Passif', 'Client Funding', 'Broker Deposits', 'Operational'], side: 'Passif', level_1: 'Client Funding', level_2: 'Broker Deposits', level_3: 'Operational', depth: 3, balance_0d: -26100000, assets: 0, inflows: 0, outflows: 7500000, hqla: 0, lcr: 0 },
    ],
  },
  '2026-05-11|REGULATORY|Fixed Income': {
    request: { as_of_date: '2026-05-11', version_name: 'REGULATORY', business_line: 'Fixed Income' },
    available_books: ['Bond Inventory', 'Loans and Receivables', 'Wholesale Funding', 'Secured Funding'],
    draft_adjustments: [
      {
        adjustment_id: 'adj_fi_001',
        adjustment_type: 'override_lcr',
        trade_id: 'FI-TRD-109221',
        book: 'Bond Inventory',
        instrument_type: 'Covered Bonds',
        side: 'Actif',
        amount_delta: 0,
        lcr_override: 116.8,
        hqla_level: 'Level 2A HQLA',
        comment: 'Apply corrected LCR weighting after treasury validation.',
        status: 'draft',
      },
      {
        adjustment_id: 'adj_fi_002',
        adjustment_type: 'fictional_trade',
        trade_id: 'MANUAL-FI-003',
        book: 'Secured Funding',
        instrument_type: 'Repo Funding',
        side: 'Passif',
        amount_delta: -8250000,
        lcr_override: null,
        hqla_level: '0-30D',
        comment: 'Bridge trade before official booking reaches Vertica.',
        status: 'draft',
      },
    ],
    base_balance_sheet: [
      { row_id: 'fi-a-1', hierarchy: ['Actif', 'Bond Inventory', 'Sovereigns', 'Level 1 HQLA'], side: 'Actif', level_1: 'Bond Inventory', level_2: 'Sovereigns', level_3: 'Level 1 HQLA', depth: 3, balance_0d: 124800000, assets: 124800000, inflows: 18500000, outflows: 0, hqla: 118000000, lcr: 148.1 },
      { row_id: 'fi-a-2', hierarchy: ['Actif', 'Bond Inventory', 'Covered Bonds', 'Level 2A HQLA'], side: 'Actif', level_1: 'Bond Inventory', level_2: 'Covered Bonds', level_3: 'Level 2A HQLA', depth: 3, balance_0d: 54600000, assets: 54600000, inflows: 7400000, outflows: 0, hqla: 41800000, lcr: 121.7 },
      { row_id: 'fi-a-3', hierarchy: ['Actif', 'Loans and Receivables', 'Reverse Repo', 'Non-HQLA'], side: 'Actif', level_1: 'Loans and Receivables', level_2: 'Reverse Repo', level_3: 'Non-HQLA', depth: 3, balance_0d: 38900000, assets: 38900000, inflows: 11200000, outflows: 0, hqla: 0, lcr: 0 },
      { row_id: 'fi-p-1', hierarchy: ['Passif', 'Wholesale Funding', 'Senior Unsecured', '0-30D'], side: 'Passif', level_1: 'Wholesale Funding', level_2: 'Senior Unsecured', level_3: '0-30D', depth: 3, balance_0d: -86300000, assets: 0, inflows: 0, outflows: 29600000, hqla: 0, lcr: 0 },
      { row_id: 'fi-p-2', hierarchy: ['Passif', 'Secured Funding', 'Repo Funding', '0-30D'], side: 'Passif', level_1: 'Secured Funding', level_2: 'Repo Funding', level_3: '0-30D', depth: 3, balance_0d: -44700000, assets: 0, inflows: 0, outflows: 14900000, hqla: 0, lcr: 0 },
    ],
  },
};

@Component({
  selector: 'app-adjustments-page',
  standalone: true,
  imports: [CommonModule, FormsModule, AgGridAngular, Button, DatePicker, InputText, Tag],
  template: `
    <section class="run-page">
      <section class="run-header">
        <div>
          <p>Adjustments</p>
          <h2>Manual trade corrections</h2>
          <span class="run-header-subtitle">Correct bad trade amounts, override LCR values, or add fictional trades, then simulate the balance-sheet impact before submission.</span>
        </div>

        <div class="run-header-meta">
          <span class="badge">{{ selectedDate || 'No date selected' }}</span>
          <p-tag [value]="selectedBusinessLineLabel" severity="secondary"></p-tag>
          @if (submissionMessage) {
            <p-tag [value]="submissionMessage" severity="success"></p-tag>
          }
        </div>
      </section>

      <section class="dashboard-panel run-toolbar-panel">
        <div class="run-toolbar">
          <div class="run-toolbar-group">
            <div class="field run-date-field">
              <label for="adjustment-date">As-of date</label>
              <p-datepicker
                inputId="adjustment-date"
                appendTo="body"
                dateFormat="yy-mm-dd"
                [showIcon]="true"
                [readonlyInput]="true"
                [minDate]="minDate"
                [maxDate]="maxDate"
                [disabledDates]="disabledDates"
                [(ngModel)]="selectedDateValue"
                (ngModelChange)="onDateSelected($event)"
              />
            </div>

            <div class="field run-date-field">
              <label for="adjustment-version">Versioning timestamp</label>
              <select id="adjustment-version" [(ngModel)]="selectedVersion" (ngModelChange)="loadContext()">
                @for (version of availableVersions; track version.version_name) {
                  <option [ngValue]="version.version_name">{{ versionTimestampLabel(version) }}</option>
                }
              </select>
            </div>

            <div class="field run-date-field">
              <label for="adjustment-business-line">Business line</label>
              <select id="adjustment-business-line" [(ngModel)]="selectedBusinessLine" (ngModelChange)="loadContext()">
                @for (businessLine of businessLineOptions; track businessLine.value) {
                  <option [ngValue]="businessLine.value">{{ businessLine.label }}</option>
                }
              </select>
            </div>
          </div>

          <div class="run-toolbar-group run-toolbar-stats">
            <div class="run-stat">
              <strong>{{ adjustmentRows.length }}</strong>
              <span>adjustments</span>
            </div>
            <div class="run-stat">
              <strong>{{ simulatedRows.length }}</strong>
              <span>simulated rows</span>
            </div>
          </div>
        </div>
      </section>

      <section class="dashboard-panel adjustment-action-panel">
        <div class="dashboard-panel-head">
          <div>
            <p class="mini-eyebrow">Workflow</p>
            <h3>Draft, simulate, submit</h3>
          </div>

          <div class="adjustment-action-row">
            <p-button label="Add fictional trade" icon="pi pi-plus" (onClick)="addFictionalTrade()"></p-button>
            <p-button label="Simulate impact" icon="pi pi-calculator" severity="secondary" [outlined]="true" (onClick)="simulate()"></p-button>
            <p-button label="Submit adjustments" icon="pi pi-check" [disabled]="!simulationReady" (onClick)="submit()"></p-button>
            <p-button label="View in dashboard" icon="pi pi-chart-bar" severity="secondary" [outlined]="true" [disabled]="!simulationReady" (onClick)="openScenarioInDashboard()"></p-button>
          </div>
        </div>
      </section>

      <section class="dashboard-panel adjustment-trade-search-panel">
        <div class="dashboard-panel-head">
          <div>
            <p class="mini-eyebrow">Existing trades</p>
            <h3>Find a booked trade to adjust</h3>
          </div>
        </div>

        <div class="adjustment-search-row">
          <div class="search-box adjustment-search-box">
            <span class="pi pi-search"></span>
            <input
              pInputText
              type="text"
              [(ngModel)]="tradeSearchQuery"
              (keyup.enter)="searchTrades()"
              placeholder="Search by trade id, book, instrument, counterparty..."
            />
          </div>
          <p-button label="Search trade" icon="pi pi-search" severity="secondary" [outlined]="true" (onClick)="searchTrades()"></p-button>
        </div>

        @if (tradeSearchResults.length) {
          <div class="adjustment-search-results">
            @for (trade of tradeSearchResults; track trade.trade_id) {
              <div class="adjustment-trade-card">
                <div>
                  <strong>{{ trade.trade_id }}</strong>
                  <span>{{ trade.book }} · {{ trade.instrument_type }} · {{ trade.counterparty }}</span>
                </div>
                <div class="adjustment-trade-meta">
                  <p-tag [value]="trade.side" severity="secondary"></p-tag>
                  <span>{{ formatAmount(trade.amount) }}</span>
                  <span>{{ formatPercent(trade.lcr) }}</span>
                  <p-button label="Use trade" icon="pi pi-plus" size="small" (onClick)="addExistingTrade(trade)"></p-button>
                </div>
              </div>
            }
          </div>
        }
      </section>

      <section class="dashboard-panel inputs-detail-panel">
        <div class="dashboard-panel-head">
          <div>
            <p class="mini-eyebrow">Draft adjustments</p>
            <h3>Trade-level correction grid</h3>
          </div>
        </div>

        <div class="table-card analytics-grid-shell dashboard-grid-shell">
          <ag-grid-angular
            class="ag-theme-quartz analytics-grid adjustment-grid"
            [modules]="agGridModules"
            [columnDefs]="adjustmentColumnDefs"
            [rowData]="adjustmentRows"
            [defaultColDef]="defaultColDef"
            [animateRows]="true"
            [stopEditingWhenCellsLoseFocus]="true"
            (gridReady)="onAdjustmentGridReady($event)"
            (cellClicked)="onAdjustmentCellClicked($event)"
          ></ag-grid-angular>
        </div>
      </section>

      @if (simulationSummary) {
        <section class="kpi-overview-grid">
          <div class="kpi-card">
            <div class="p-card-body">
              <div class="kpi-card-label">Base 0D</div>
              <div class="kpi-card-value">{{ formatAmount(simulationSummary.base_balance_0d) }}</div>
              <div class="kpi-card-subtle">Before manual trade corrections.</div>
            </div>
          </div>
          <div class="kpi-card">
            <div class="p-card-body">
              <div class="kpi-card-label">Adjusted 0D</div>
              <div class="kpi-card-value">{{ formatAmount(simulationSummary.adjusted_balance_0d) }}</div>
              <div class="kpi-card-subtle">After simulated adjustments.</div>
            </div>
          </div>
          <div class="kpi-card">
            <div class="p-card-body">
              <div class="kpi-card-label">Adjusted HQLA</div>
              <div class="kpi-card-value">{{ formatAmount(simulationSummary.adjusted_hqla) }}</div>
              <div class="kpi-card-subtle">Liquidity buffer after corrections.</div>
            </div>
          </div>
          <div class="kpi-card">
            <div class="p-card-body">
              <div class="kpi-card-label">Adjusted LCR</div>
              <div class="kpi-card-value">{{ formatPercent(simulationSummary.adjusted_lcr) }}</div>
              <div class="kpi-card-subtle">Simulated weighted LCR.</div>
            </div>
          </div>
        </section>
      }

      <section class="dashboard-panel inputs-detail-panel">
        <div class="dashboard-panel-head">
          <div>
            <p class="mini-eyebrow">Simulation result</p>
            <h3>Adjusted balance sheet</h3>
          </div>
        </div>

        <div class="table-card analytics-grid-shell dashboard-grid-shell">
          <ag-grid-angular
            class="ag-theme-quartz analytics-grid dashboard-grid"
            [modules]="agGridModules"
            [columnDefs]="simulationColumnDefs"
            [rowData]="simulatedRows"
            [defaultColDef]="defaultColDef"
            [animateRows]="true"
            (gridReady)="onSimulationGridReady($event)"
          ></ag-grid-angular>
        </div>
      </section>
    </section>
  `,
})
export class AdjustmentsPageComponent implements OnInit {
  private readonly api = inject(LimonApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private adjustmentGridApi?: GridApi<AdjustmentEntry>;
  private simulationGridApi?: GridApi<LiquidityDashboardRow>;
  private focusPath = '';

  readonly agGridModules = [AllCommunityModule];
  readonly businessLineOptions = [
    { label: 'Equity', value: 'Equity' },
    { label: 'FI', value: 'Fixed Income' },
  ];
  readonly defaultColDef: ColDef = {
    resizable: true,
    minWidth: 120,
    editable: false,
  };
  readonly adjustmentColumnDefs: Array<ColDef<AdjustmentEntry>> = [
    { headerName: 'Type', field: 'adjustment_type', editable: true, minWidth: 150 },
    { headerName: 'Trade ID', field: 'trade_id', editable: true, minWidth: 150 },
    { headerName: 'Book', field: 'book', editable: true, minWidth: 150 },
    { headerName: 'Instrument', field: 'instrument_type', editable: true, minWidth: 150 },
    { headerName: 'Side', field: 'side', editable: true, minWidth: 110 },
    { headerName: 'Amount Delta', field: 'amount_delta', editable: true, minWidth: 150, valueFormatter: (p) => this.currencyFormatterRaw(p.value) },
    { headerName: 'LCR Override', field: 'lcr_override', editable: true, minWidth: 140, valueFormatter: (p) => (p.value == null || p.value === '' ? 'n/a' : `${Number(p.value).toFixed(1)}%`) },
    { headerName: 'HQLA Level', field: 'hqla_level', editable: true, minWidth: 150 },
    { headerName: 'Comment', field: 'comment', editable: true, minWidth: 280, flex: 1.3 },
    {
      headerName: 'Remove',
      field: 'adjustment_id',
      minWidth: 110,
      maxWidth: 110,
      cellRenderer: () => '<button class="adjustment-delete-button">Delete</button>',
    },
  ];
  readonly simulationColumnDefs: Array<ColDef<LiquidityDashboardRow>> = [
    {
      headerName: 'Balance Sheet View',
      minWidth: 360,
      flex: 1.9,
      valueGetter: (params) => params.data?.hierarchy.join(' / ') ?? '',
      cellRenderer: (params: { data?: LiquidityDashboardRow; value?: string }) => {
        if (!params.data) {
          return '';
        }
        const indent = Math.max((params.data.depth - 1) * 18, 0);
        const tone = params.data.side === 'Actif' ? 'asset' : 'liability';
        return `
          <div class="dashboard-tree-node tone-${tone}" style="padding-left:${indent}px">
            <span class="dashboard-tree-branch"></span>
            <div>
              <strong>${params.data.hierarchy.at(-1) ?? ''}</strong>
              <span>${params.data.hierarchy.slice(0, -1).join(' / ')}</span>
            </div>
          </div>
        `;
      },
    },
    { headerName: 'Side', field: 'side', minWidth: 110, maxWidth: 120 },
    { headerName: '0D', field: 'balance_0d', minWidth: 140, valueFormatter: (p) => this.currencyFormatter(p) },
    { headerName: 'Assets', field: 'assets', minWidth: 140, valueFormatter: (p) => this.currencyFormatter(p) },
    { headerName: 'Inflows', field: 'inflows', minWidth: 140, valueFormatter: (p) => this.currencyFormatter(p) },
    { headerName: 'Outflows', field: 'outflows', minWidth: 140, valueFormatter: (p) => this.currencyFormatter(p) },
    { headerName: 'HQLA', field: 'hqla', minWidth: 140, valueFormatter: (p) => this.currencyFormatter(p) },
    { headerName: 'LCR', field: 'lcr', minWidth: 110, valueFormatter: (p) => `${Number(p.value ?? 0).toFixed(1)}%` },
  ];

  asOfDates: string[] = ['2026-05-11', '2026-05-10', '2026-05-09'];
  availableVersions: VersionStatus[] = [];
  adjustmentRows: AdjustmentEntry[] = [];
  simulatedRows: LiquidityDashboardRow[] = [];
  simulationSummary: AdjustmentSimulationResponse['summary'] | null = null;
  selectedDate = '2026-05-11';
  selectedDateValue: Date | null = new Date('2026-05-11T00:00:00');
  selectedVersion = 'REGULATORY';
  selectedBusinessLine = 'Fixed Income';
  minDate: Date | null = new Date('2026-05-09T00:00:00');
  maxDate: Date | null = new Date('2026-05-11T00:00:00');
  disabledDates: Date[] = [];
  availableBooks: string[] = [];
  tradeSearchQuery = '';
  tradeSearchResults: AdjustmentTradeCandidate[] = [];
  submissionMessage = '';
  simulationReady = false;

  get selectedBusinessLineLabel(): string {
    return this.businessLineOptions.find((item) => item.value === this.selectedBusinessLine)?.label ?? this.selectedBusinessLine;
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const asOfDate = params.get('as_of_date');
      const versionName = params.get('version_name');
      const businessLine = params.get('business_line');
      const tradeQuery = params.get('trade_query');
      this.focusPath = params.get('focus_path') ?? '';

      if (asOfDate) {
        this.selectedDate = asOfDate;
        this.selectedDateValue = this.toDate(asOfDate);
      }
      if (versionName) {
        this.selectedVersion = versionName;
      }
      if (businessLine) {
        this.selectedBusinessLine = businessLine;
      }
      if (tradeQuery) {
        this.tradeSearchQuery = tradeQuery;
      }
    });
    this.syncDatePickerState();
    this.loadDates();
    this.loadVersions();
    this.loadContext();
  }

  onDateSelected(value: Date | null): void {
    if (!value) {
      return;
    }
    this.selectedDate = this.toIsoDate(value);
    this.loadVersions();
    this.loadContext();
  }

  onAdjustmentGridReady(event: GridReadyEvent<AdjustmentEntry>): void {
    this.adjustmentGridApi = event.api;
    this.fitAdjustmentColumns();
  }

  onSimulationGridReady(event: GridReadyEvent<LiquidityDashboardRow>): void {
    this.simulationGridApi = event.api;
    this.fitSimulationColumns();
  }

  onAdjustmentCellClicked(event: CellClickedEvent<AdjustmentEntry>): void {
    if (event.colDef.field !== 'adjustment_id' || !event.data) {
      return;
    }
    this.adjustmentRows = this.adjustmentRows.filter((row) => row.adjustment_id !== event.data?.adjustment_id);
    this.simulationReady = false;
    this.submissionMessage = '';
  }

  addFictionalTrade(): void {
    this.adjustmentRows = [
      ...this.adjustmentRows,
      {
        adjustment_id: `adj_manual_${Date.now()}`,
        adjustment_type: 'fictional_trade',
        trade_id: `MANUAL-${this.selectedBusinessLine === 'Fixed Income' ? 'FI' : 'EQ'}-${this.adjustmentRows.length + 1}`,
        book: this.availableBooks[0] ?? '',
        instrument_type: 'Manual Entry',
        side: 'Actif',
        amount_delta: 0,
        lcr_override: null,
        hqla_level: 'Non-HQLA',
        comment: 'New manual trade adjustment.',
        status: 'draft',
      },
    ];
    this.simulationReady = false;
    queueMicrotask(() => this.fitAdjustmentColumns());
  }

  searchTrades(): void {
    this.api
      .searchAdjustmentTrades(this.selectedDate, this.selectedVersion, this.selectedBusinessLine, this.tradeSearchQuery)
      .subscribe({
        next: (response) => {
          this.tradeSearchResults = response.items;
        },
      });
  }

  addExistingTrade(trade: AdjustmentTradeCandidate): void {
    this.adjustmentRows = [
      ...this.adjustmentRows,
      {
        adjustment_id: `adj_existing_${Date.now()}`,
        adjustment_type: 'update_amount',
        trade_id: trade.trade_id,
        book: trade.book,
        instrument_type: trade.instrument_type,
        side: trade.side,
        amount_delta: 0,
        lcr_override: trade.lcr,
        hqla_level: trade.hqla_level,
        comment: `Adjustment created from existing trade ${trade.trade_id}.`,
        status: 'draft',
      },
    ];
    this.simulationReady = false;
    this.submissionMessage = '';
    queueMicrotask(() => this.fitAdjustmentColumns());
  }

  simulate(): void {
    const payload = this.buildContextPayload();
    this.simulateLocally(payload);
    this.api.simulateAdjustments(payload).subscribe({
      next: (response) => this.applySimulation(response),
      error: () => {
        // Keep local simulation when the mock API is unavailable.
      },
    });
  }

  submit(): void {
    const payload = this.buildContextPayload();
    this.api.submitAdjustments(payload).subscribe({
      next: (response) => {
        this.submissionMessage = `Submitted · ${response.adjustment_count} adjustments`;
        this.adjustmentRows = this.adjustmentRows.map((row) => ({ ...row, status: 'submitted' }));
      },
    });
  }

  formatAmount(value: number): string {
    return this.currencyFormatterRaw(value);
  }

  formatPercent(value: number): string {
    return `${value.toFixed(1)}%`;
  }

  versionTimestampLabel(version: VersionStatus): string {
    const stamp = version.finished_at ?? version.started_at ?? `${version.as_of_date}T00:00:00Z`;
    return stamp.replace('T', ' ').replace('Z', '');
  }

  openScenarioInDashboard(): void {
    if (!this.simulationSummary) {
      return;
    }

    const scenarioKey = `northstar-scenario-${Date.now()}`;
    sessionStorage.setItem(
      scenarioKey,
      JSON.stringify({
        as_of_date: this.selectedDate,
        version_name: this.selectedVersion,
        business_line: this.selectedBusinessLine,
        summary: this.simulationSummary,
        simulated_balance_sheet: this.simulatedRows,
      }),
    );

    this.router.navigate(['/dashboard'], {
      queryParams: {
        as_of_date: this.selectedDate,
        version_name: this.selectedVersion,
        business_line: this.selectedBusinessLine,
        scenario: scenarioKey,
      },
    });
  }

  private loadDates(): void {
    this.api.getAsofDates().subscribe({
      next: (dates) => {
        if (dates.length) {
          this.asOfDates = dates;
          if (!dates.includes(this.selectedDate)) {
            this.selectedDate = dates[0] ?? this.selectedDate;
          }
          this.selectedDateValue = this.toDate(this.selectedDate);
          this.syncDatePickerState();
        }
      },
      error: () => {
        this.syncDatePickerState();
      },
    });
  }

  private loadVersions(): void {
    const fallback: VersionStatus[] = [
      { version_name: 'REGULATORY', as_of_date: this.selectedDate, dag_name: 'cacib_lcr_regulatory_daily', status: 'success', signed_off: true, signed_off_by: 'Treasury Control', signed_off_team: 'Treasury', signed_off_at: '2026-05-11T07:42:00Z', started_at: '2026-05-11T06:00:00Z', finished_at: '2026-05-11T07:15:00Z' },
      { version_name: 'INTRADAY', as_of_date: this.selectedDate, dag_name: 'cacib_lcr_intraday_refresh', status: 'running', signed_off: false, signed_off_by: null, signed_off_team: null, signed_off_at: null, started_at: '2026-05-11T10:00:00Z', finished_at: null },
      { version_name: 'STRESS', as_of_date: this.selectedDate, dag_name: 'cacib_liquidity_stress_projection', status: 'failed', signed_off: false, signed_off_by: null, signed_off_team: null, signed_off_at: null, started_at: '2026-05-11T08:00:00Z', finished_at: '2026-05-11T08:24:00Z' },
    ];
    this.availableVersions = fallback;
    if (!this.availableVersions.some((item) => item.version_name === this.selectedVersion)) {
      this.selectedVersion = this.availableVersions[0]?.version_name ?? 'REGULATORY';
    }

    this.api.getVersionings(this.selectedDate).subscribe({
      next: (response) => {
        this.availableVersions = response.items;
        if (!this.availableVersions.some((item) => item.version_name === this.selectedVersion)) {
          this.selectedVersion = this.availableVersions[0]?.version_name ?? this.selectedVersion;
        }
        this.loadContext();
      },
    });
  }

  loadContext(): void {
    const fallback = this.getFallbackContext();
    this.applyContext(fallback);
    this.api.getAdjustments(this.selectedDate, this.selectedVersion, this.selectedBusinessLine).subscribe({
      next: (response) => this.applyContext(response),
      error: () => {
        // Keep fallback context.
      },
    });
  }

  private applyContext(response: AdjustmentContextResponse): void {
    this.availableBooks = response.available_books;
    this.adjustmentRows = response.draft_adjustments.map((row) => ({ ...row }));
    this.simulatedRows = response.base_balance_sheet;
    this.tradeSearchResults = [];
    this.simulationSummary = null;
    this.simulationReady = false;
    this.submissionMessage = '';
    queueMicrotask(() => {
      this.fitAdjustmentColumns();
      this.fitSimulationColumns();
      this.autoFocusContext();
    });
  }

  private buildContextPayload(): AdjustmentContextResponse {
    return {
      request: {
        as_of_date: this.selectedDate,
        version_name: this.selectedVersion,
        business_line: this.selectedBusinessLine,
      },
      available_books: this.availableBooks,
      draft_adjustments: this.adjustmentRows,
      base_balance_sheet: this.simulatedRows,
    };
  }

  private applySimulation(response: AdjustmentSimulationResponse): void {
    this.simulatedRows = response.simulated_balance_sheet;
    this.simulationSummary = response.summary;
    this.simulationReady = true;
    queueMicrotask(() => this.fitSimulationColumns());
  }

  private simulateLocally(payload: AdjustmentContextResponse): void {
    const baseRows = this.getFallbackContext().base_balance_sheet.map((row) => ({ ...row, hierarchy: [...row.hierarchy] }));
    const byKey = new Map(baseRows.map((row) => [row.hierarchy.join('|'), row]));

    for (const adjustment of payload.draft_adjustments) {
      const hierarchy = [adjustment.side, adjustment.book, adjustment.instrument_type, adjustment.hqla_level];
      const key = hierarchy.join('|');
      const amount = Number(adjustment.amount_delta ?? 0);
      let row = byKey.get(key);
      if (!row) {
        row = {
          row_id: adjustment.adjustment_id,
          hierarchy,
          side: adjustment.side,
          level_1: hierarchy[1],
          level_2: hierarchy[2],
          level_3: hierarchy[3],
          depth: 3,
          balance_0d: 0,
          assets: 0,
          inflows: 0,
          outflows: 0,
          hqla: 0,
          lcr: 0,
        };
        baseRows.push(row);
        byKey.set(key, row);
      }

      row.balance_0d += amount;
      if (adjustment.side === 'Actif') {
        row.assets += Math.max(amount, 0);
        row.inflows += Math.max(amount * 0.15, 0);
        if (adjustment.hqla_level.includes('HQLA')) {
          row.hqla += Math.max(amount, 0);
        }
      } else {
        row.outflows += amount < 0 ? Math.abs(amount) : amount;
      }
      if (adjustment.lcr_override != null) {
        row.lcr = adjustment.lcr_override;
      }
    }

    const baseBalance = this.getFallbackContext().base_balance_sheet.reduce((sum, row) => sum + row.balance_0d, 0);
    const baseHqla = this.getFallbackContext().base_balance_sheet.reduce((sum, row) => sum + row.hqla, 0);
    const baseLcrRows = this.getFallbackContext().base_balance_sheet.filter((row) => row.lcr > 0);
    const adjustedLcrRows = baseRows.filter((row) => row.lcr > 0);
    this.simulationSummary = {
      base_balance_0d: baseBalance,
      adjusted_balance_0d: baseRows.reduce((sum, row) => sum + row.balance_0d, 0),
      base_hqla: baseHqla,
      adjusted_hqla: baseRows.reduce((sum, row) => sum + row.hqla, 0),
      base_lcr: baseLcrRows.length ? baseLcrRows.reduce((sum, row) => sum + row.lcr, 0) / baseLcrRows.length : 0,
      adjusted_lcr: adjustedLcrRows.length ? adjustedLcrRows.reduce((sum, row) => sum + row.lcr, 0) / adjustedLcrRows.length : 0,
    };
    this.simulatedRows = baseRows.sort((left, right) => left.hierarchy.join('|').localeCompare(right.hierarchy.join('|')));
    this.simulationReady = true;
  }

  private getFallbackContext(): AdjustmentContextResponse {
    return (
      ADJUSTMENT_FALLBACKS[`${this.selectedDate}|${this.selectedVersion}|${this.selectedBusinessLine}`] ??
      ADJUSTMENT_FALLBACKS['2026-05-11|REGULATORY|Fixed Income']
    );
  }

  private fitAdjustmentColumns(): void {
    this.adjustmentGridApi?.sizeColumnsToFit();
  }

  private fitSimulationColumns(): void {
    this.simulationGridApi?.sizeColumnsToFit();
  }

  private autoFocusContext(): void {
    if (this.tradeSearchQuery) {
      this.searchTrades();
    }

    if (!this.focusPath) {
      return;
    }

    const focusParts = this.focusPath.split('|');
    const existing = this.adjustmentRows.find(
      (row) =>
        row.side === (focusParts[0] as 'Actif' | 'Passif') &&
        row.book === (focusParts[1] ?? '') &&
        row.instrument_type === (focusParts[2] ?? ''),
    );

    if (!existing && focusParts.length >= 4) {
      this.adjustmentRows = [
        ...this.adjustmentRows,
        {
          adjustment_id: `adj_focus_${Date.now()}`,
          adjustment_type: 'update_amount',
          trade_id: this.tradeSearchQuery || `FOCUS-${Date.now()}`,
          book: focusParts[1] ?? '',
          instrument_type: focusParts[2] ?? '',
          side: (focusParts[0] as 'Actif' | 'Passif') ?? 'Actif',
          amount_delta: 0,
          lcr_override: null,
          hqla_level: focusParts[3] ?? 'Non-HQLA',
          comment: 'Context row pushed from liquidity dashboard.',
          status: 'draft',
        },
      ];
      queueMicrotask(() => this.fitAdjustmentColumns());
    }
  }

  private syncDatePickerState(): void {
    const dates = this.asOfDates.map((value) => this.toDate(value));
    this.minDate = dates[dates.length - 1] ?? null;
    this.maxDate = dates[0] ?? null;
    const allowed = new Set(dates.map((value) => value.setHours(0, 0, 0, 0)));
    const disabled: Date[] = [];
    if (this.minDate && this.maxDate) {
      const cursor = new Date(this.minDate);
      while (cursor <= this.maxDate) {
        const candidate = new Date(cursor);
        if (!allowed.has(candidate.setHours(0, 0, 0, 0))) {
          disabled.push(new Date(candidate));
        }
        cursor.setDate(cursor.getDate() + 1);
      }
    }
    this.disabledDates = disabled;
  }

  private toDate(value: string): Date {
    return new Date(`${value}T00:00:00`);
  }

  private toIsoDate(value: Date): string {
    const year = value.getFullYear();
    const month = `${value.getMonth() + 1}`.padStart(2, '0');
    const day = `${value.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private currencyFormatter(params: ValueFormatterParams<LiquidityDashboardRow>): string {
    return this.currencyFormatterRaw(Number(params.value ?? 0));
  }

  private currencyFormatterRaw(value: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'EUR',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(Number(value ?? 0));
  }
}
