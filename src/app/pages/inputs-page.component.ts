import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AgGridAngular } from 'ag-grid-angular';
import { AllCommunityModule, ColDef, GridApi, GridReadyEvent } from 'ag-grid-community';

import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';

import { InputTable } from '../models/limon.models';
import { LimonApiService } from '../services/limon-api.service';

const INPUT_FALLBACKS: Record<string, InputTable[]> = {
  '2026-05-11|REGULATORY': [
    {
      name: 'cashflow_contracts',
      category: 'Contractual Flows',
      description: 'Contract-level projected inflows and outflows used to compute the regulatory cash ladder.',
      s3_path: 's3://cacib-liquidity-prod/regulatory/2026-05-11/cashflow/cashflow_contracts.csv',
      row_count: 1240,
      updated_at: '2026-05-11T05:51:00Z',
      columns: ['trade_id', 'currency', 'bucket', 'contractual_flow'],
      preview_rows: [
        { trade_id: 'T001', currency: 'EUR', bucket: '0-7D', contractual_flow: 8200000 },
        { trade_id: 'T002', currency: 'USD', bucket: '8-30D', contractual_flow: -3150000 },
        { trade_id: 'T003', currency: 'GBP', bucket: '31-90D', contractual_flow: 1980000 },
      ],
    },
    {
      name: 'collateral_inventory',
      category: 'Collateral',
      description: 'Eligible collateral inventory with market values and asset classes for HQLA eligibility checks.',
      s3_path: 's3://cacib-liquidity-prod/regulatory/2026-05-11/collateral/collateral_inventory.csv',
      row_count: 315,
      updated_at: '2026-05-11T05:47:00Z',
      columns: ['isin', 'asset_class', 'currency', 'market_value'],
      preview_rows: [
        { isin: 'FR0000120271', asset_class: 'Gov Bond', currency: 'EUR', market_value: 14800000 },
        { isin: 'US91282CAV37', asset_class: 'Gov Bond', currency: 'USD', market_value: 9100000 },
        { isin: 'XS0987654321', asset_class: 'Covered Bond', currency: 'EUR', market_value: 6250000 },
      ],
    },
    {
      name: 'retail_outflows',
      category: 'Behavioural Assumptions',
      description: 'Retail and client-segment outflow assumptions feeding short-term behavioural liquidity stress.',
      s3_path: 's3://cacib-liquidity-prod/regulatory/2026-05-11/behavioural/retail_outflows.csv',
      row_count: 86,
      updated_at: '2026-05-11T05:39:00Z',
      columns: ['segment', 'currency', 'bucket', 'outflow_amount'],
      preview_rows: [
        { segment: 'Stable Retail', currency: 'EUR', bucket: '0-7D', outflow_amount: 5460000 },
        { segment: 'Less Stable', currency: 'EUR', bucket: '8-30D', outflow_amount: 2940000 },
        { segment: 'Stable Retail', currency: 'USD', bucket: '31-90D', outflow_amount: 1350000 },
      ],
    },
  ],
  '2026-05-11|INTRADAY': [
    {
      name: 'intraday_cash_positions',
      category: 'Intraday Liquidity',
      description: 'Live intraday nostro balances by currency and booking location.',
      s3_path: 's3://cacib-liquidity-prod/intraday/2026-05-11/cash/intraday_cash_positions.csv',
      row_count: 188,
      updated_at: '2026-05-11T10:12:00Z',
      columns: ['account_id', 'currency', 'location', 'current_balance'],
      preview_rows: [
        { account_id: 'N001', currency: 'EUR', location: 'Paris', current_balance: 12440000 },
        { account_id: 'N002', currency: 'USD', location: 'New York', current_balance: 8110000 },
        { account_id: 'N003', currency: 'GBP', location: 'London', current_balance: 3880000 },
      ],
    },
  ],
  '2026-05-11|STRESS': [
    {
      name: 'stress_run_parameters',
      category: 'Stress Configuration',
      description: 'Stress scenario assumptions and parameter overrides used for the latest projection run.',
      s3_path: 's3://cacib-liquidity-prod/stress/2026-05-11/config/stress_run_parameters.csv',
      row_count: 26,
      updated_at: '2026-05-11T07:44:00Z',
      columns: ['parameter_name', 'scenario', 'parameter_value'],
      preview_rows: [
        { parameter_name: 'deposit_outflow_multiplier', scenario: 'Idiosyncratic', parameter_value: 1.35 },
        { parameter_name: 'secured_rollover_rate', scenario: 'Market', parameter_value: 0.58 },
        { parameter_name: 'fx_haircut', scenario: 'Combined', parameter_value: 0.12 },
      ],
    },
  ],
};

@Component({
  selector: 'app-inputs-page',
  standalone: true,
  imports: [CommonModule, FormsModule, AgGridAngular, Button, Tag],
  template: `
    <section class="run-page">
      <section class="run-header">
        <div>
          <p>Input Explorer</p>
          <h2>Source data traceability</h2>
          <span class="run-header-subtitle">Browse one input at a time with category, S3 location, preview, and CSV download.</span>
        </div>

        @if (selectedTable) {
          <div class="run-header-meta">
            <span class="badge">{{ selectedTable.category }}</span>
            <p-tag value="{{ selectedTable.row_count }} rows" severity="secondary"></p-tag>
          </div>
        }
      </section>

      <section class="dashboard-panel run-toolbar-panel">
        <div class="run-toolbar">
          <div class="run-toolbar-group">
            <div class="field run-date-field">
              <label for="input-date">As-of date</label>
              <select id="input-date" [(ngModel)]="selectedDate" (ngModelChange)="loadInputs()">
                @for (asOfDate of asOfDates; track asOfDate) {
                  <option [ngValue]="asOfDate">{{ asOfDate }}</option>
                }
              </select>
            </div>

            <div class="field run-date-field">
              <label for="version-name">Version</label>
              <select id="version-name" [(ngModel)]="selectedVersion" (ngModelChange)="loadInputs()">
                @for (version of versions; track version) {
                  <option [ngValue]="version">{{ version }}</option>
                }
              </select>
            </div>
          </div>

          <div class="run-toolbar-group run-toolbar-stats">
            <div class="run-stat">
              <strong>{{ tables.length }}</strong>
              <span>inputs</span>
            </div>
            <div class="run-stat">
              <strong>{{ categoryNames.length }}</strong>
              <span>categories</span>
            </div>
          </div>
        </div>
      </section>

      @if (tables.length && selectedTable) {
        <section class="dashboard-panel inputs-browser-panel">
          <div class="dashboard-panel-head">
            <div>
              <p class="mini-eyebrow">Input browser</p>
              <h3>Choose a category and dataset</h3>
            </div>
          </div>

          <div class="inputs-browser-bar">
            <div class="inputs-browser-row">
              <span class="inputs-browser-label">Categories</span>

              <div class="inputs-category-switcher">
                @for (category of categoryNames; track category) {
                  <button
                    type="button"
                    class="inputs-category-pill"
                    [class.active]="selectedCategory === category"
                    (click)="selectCategory(category)"
                  >
                    <span>{{ category }}</span>
                    <small>{{ tablesByCategory(category).length }}</small>
                  </button>
                }
              </div>
            </div>

            <div class="inputs-browser-row">
              <span class="inputs-browser-label">Files</span>

              <div class="inputs-child-menu">
                @for (table of visibleTables; track table.name) {
                  <button
                    type="button"
                    class="inputs-child-item"
                    [class.active]="selectedTableName === table.name"
                    [attr.aria-pressed]="selectedTableName === table.name"
                    (click)="selectTable(table)"
                  >
                    <span class="inputs-child-toggle" [class.active]="selectedTableName === table.name">
                      <span class="inputs-child-toggle-thumb"></span>
                    </span>

                    <span class="inputs-child-copy">
                      <strong>{{ table.name }}</strong>
                      <span>{{ table.row_count }} rows</span>
                    </span>
                  </button>
                }
              </div>
            </div>
          </div>
        </section>

        <section class="dashboard-panel inputs-detail-panel">
          <div class="dashboard-panel-head">
            <div>
              <p class="mini-eyebrow">Selected input</p>
              <h3>{{ selectedTable.name }}</h3>
            </div>

            <p-button
              label="Download CSV"
              icon="pi pi-download"
              (onClick)="downloadSelectedTable()"
            ></p-button>
          </div>

          <div class="input-detail-meta">
            <p-tag [value]="selectedTable.category" severity="secondary"></p-tag>
            <span>{{ selectedTable.row_count }} rows</span>
            <span>Updated {{ formatTimestamp(selectedTable.updated_at) }}</span>
            <span>{{ previewColumnDefs.length }} columns</span>
          </div>

          <p class="input-detail-description">{{ selectedTable.description }}</p>

          <div class="input-path-card">
            <span>S3 path</span>
            <code>{{ selectedTable.s3_path }}</code>
          </div>

          <div class="table-card analytics-grid-shell inputs-grid-shell">
            <ag-grid-angular
              class="ag-theme-quartz analytics-grid inputs-grid"
              [modules]="agGridModules"
              [columnDefs]="previewColumnDefs"
              [rowData]="previewRows"
              [defaultColDef]="defaultColDef"
              [animateRows]="true"
              [pagination]="true"
              [paginationPageSize]="8"
              (gridReady)="onGridReady($event)"
            ></ag-grid-angular>
          </div>
        </section>
      } @else {
        <div class="dashboard-panel run-empty-state">{{ emptyMessage }}</div>
      }
    </section>
  `,
})
export class InputsPageComponent implements OnInit {
  private readonly api = inject(LimonApiService);
  private gridApi?: GridApi<Record<string, string | number>>;
  readonly agGridModules = [AllCommunityModule];
  readonly defaultColDef: ColDef = {
    sortable: true,
    filter: true,
    resizable: true,
    minWidth: 160,
    flex: 1,
    floatingFilter: true,
  };

  asOfDates: string[] = [];
  selectedDate = '';
  selectedVersion = 'REGULATORY';
  versions = ['REGULATORY', 'INTRADAY', 'STRESS'];
  tables: InputTable[] = [];
  selectedCategory = '';
  selectedTableName = '';
  previewRows: Record<string, string | number>[] = [];
  previewColumnDefs: Array<ColDef<Record<string, string | number>>> = [];
  emptyMessage = 'Choose an as-of date and version to load input datasets.';

  ngOnInit(): void {
    this.asOfDates = ['2026-05-11', '2026-05-10', '2026-05-09'];
    this.selectedDate = this.asOfDates[0] ?? '';
    this.loadInputs();

    this.api.getAsofDates().subscribe({
      next: (dates) => {
        if (dates.length) {
          this.asOfDates = dates;
          if (!this.asOfDates.includes(this.selectedDate)) {
            this.selectedDate = dates[0] ?? '';
            this.loadInputs();
          }
        }
      },
      error: () => {
        // Keep the local seeded dates when the mock API is unavailable.
      },
    });
  }

  get selectedTable(): InputTable | undefined {
    return this.tables.find((table) => table.name === this.selectedTableName) ?? this.tables[0];
  }

  get categoryNames(): string[] {
    return [...new Set(this.tables.map((table) => table.category))];
  }

  get visibleTables(): InputTable[] {
    return this.selectedCategory ? this.tablesByCategory(this.selectedCategory) : this.tables;
  }

  loadInputs(): void {
    if (!this.selectedDate || !this.selectedVersion) {
      this.tables = [];
      this.selectedCategory = '';
      this.selectedTableName = '';
      this.previewRows = [];
      this.previewColumnDefs = [];
      this.emptyMessage = 'Choose an as-of date and version to load input datasets.';
      return;
    }

    const fallbackTables = this.getFallbackTables();
    this.tables = fallbackTables;
    this.restoreSelection(fallbackTables);
    this.updatePreviewState();
    this.emptyMessage = fallbackTables.length
      ? ''
      : `No input datasets are available for ${this.selectedVersion} on ${this.selectedDate}.`;

    this.api.getInputs(this.selectedDate, this.selectedVersion).subscribe({
      next: (response) => {
        const normalized = this.normalizeTables(response.tables);
        const tables = normalized.length ? normalized : fallbackTables;
        this.tables = tables;
        this.restoreSelection(tables);
        this.updatePreviewState();
        this.emptyMessage = tables.length
          ? ''
          : `No input datasets are available for ${this.selectedVersion} on ${this.selectedDate}.`;
      },
      error: () => {
        // Keep the local seeded tables when the mock API is unavailable or stale.
      },
    });
  }

  selectTable(table: InputTable): void {
    this.selectedCategory = table.category;
    this.selectedTableName = table.name;
    this.updatePreviewState();
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
    const firstTable = this.tablesByCategory(category)[0];
    this.selectedTableName = firstTable?.name ?? '';
    this.updatePreviewState();
  }

  tablesByCategory(category: string): InputTable[] {
    return this.tables.filter((table) => table.category === category);
  }

  downloadSelectedTable(): void {
    if (!this.selectedTable) {
      return;
    }

    const csv = this.toCsv(this.selectedTable.columns, this.selectedTable.preview_rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${this.selectedTable.name}_${this.selectedDate}_${this.selectedVersion}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  formatTimestamp(value: string): string {
    return value.replace('T', ' ').replace('Z', '');
  }

  onGridReady(event: GridReadyEvent<Record<string, string | number>>): void {
    this.gridApi = event.api;
    this.fitPreviewColumns();
  }

  private toTitle(value: string): string {
    return value
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (character) => character.toUpperCase());
  }

  private updatePreviewState(): void {
    const table = this.selectedTable;
    this.previewRows = table?.preview_rows ?? [];
    this.previewColumnDefs = (table?.columns ?? []).map((column) => ({
      field: column,
      headerName: this.toTitle(column),
      minWidth: 160,
      flex: 1,
    }));

    queueMicrotask(() => this.fitPreviewColumns());
  }

  private restoreSelection(tables: InputTable[]): void {
    const selectedTable = tables.find((table) => table.name === this.selectedTableName);
    if (selectedTable) {
      this.selectedCategory = selectedTable.category;
      this.selectedTableName = selectedTable.name;
      return;
    }

    this.selectedCategory = tables[0]?.category ?? '';
    this.selectedTableName = tables[0]?.name ?? '';
  }

  private getFallbackTables(): InputTable[] {
    return INPUT_FALLBACKS[`${this.selectedDate}|${this.selectedVersion}`] ?? [];
  }

  private normalizeTables(tables: InputTable[]): InputTable[] {
    return tables.map((table) => ({
      ...table,
      category: table.category || 'Uncategorised',
      description: table.description || 'Input dataset used by the selected versioning run.',
      s3_path:
        table.s3_path ||
        `s3://cacib-liquidity-prod/${this.selectedVersion.toLowerCase()}/${this.selectedDate}/${table.name}.csv`,
    }));
  }

  private toCsv(columns: string[], rows: Record<string, string | number>[]): string {
    const escape = (value: string | number | undefined): string => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const header = columns.map((column) => escape(column)).join(',');
    const body = rows.map((row) => columns.map((column) => escape(row[column])).join(',')).join('\n');
    return `${header}\n${body}`;
  }

  private fitPreviewColumns(): void {
    if (!this.gridApi || !this.previewColumnDefs.length) {
      return;
    }

    this.gridApi.sizeColumnsToFit();
  }
}
