import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CacibButton, CacibTag } from '@insidedesign/angular21';
import { ActivatedRoute } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import {
  AllCommunityModule,
  ColDef,
  GridApi,
  GridReadyEvent,
  ValueFormatterParams,
} from 'ag-grid-community';

import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Tag } from 'primeng/tag';

import {
  AdjustmentContextResponse,
  AdjustmentEntry,
  AdjustmentSimulationResponse,
  AdjustmentTradeCandidate,
  LiquidityDashboardResponse,
  LiquidityDashboardRow,
  VersionStatus,
} from '../models/limon.models';
import { LimonApiService } from '../services/limon-api.service';

interface DashboardTreeRow extends LiquidityDashboardRow {
  node_key: string;
  node_label: string;
  node_path: string[];
  can_expand: boolean;
  expanded: boolean;
  is_group: boolean;
}

interface DashboardScenarioSummary {
  base_balance_0d: number;
  adjusted_balance_0d: number;
  base_hqla: number;
  adjusted_hqla: number;
  base_lcr: number;
  adjusted_lcr: number;
}

interface DashboardScenarioPayload {
  as_of_date: string;
  version_name: string;
  business_line: string;
  summary: DashboardScenarioSummary | null;
  simulated_balance_sheet: LiquidityDashboardRow[];
}

const DASHBOARD_FALLBACKS: Record<string, LiquidityDashboardResponse> = {
  '2026-05-11|REGULATORY|Fixed Income': {
    query: { as_of_date: '2026-05-11', version_name: 'REGULATORY', business_line: 'Fixed Income' },
    business_lines: ['Equity', 'Fixed Income'],
    rows: [
      { row_id: 'fi-a-1', hierarchy: ['Actif', 'Bond Inventory', 'Sovereigns', 'Level 1 HQLA'], side: 'Actif', level_1: 'Bond Inventory', level_2: 'Sovereigns', level_3: 'Level 1 HQLA', depth: 3, balance_0d: 124800000, assets: 124800000, inflows: 18500000, outflows: 0, hqla: 118000000, lcr: 148.1 },
      { row_id: 'fi-a-2', hierarchy: ['Actif', 'Bond Inventory', 'Covered Bonds', 'Level 2A HQLA'], side: 'Actif', level_1: 'Bond Inventory', level_2: 'Covered Bonds', level_3: 'Level 2A HQLA', depth: 3, balance_0d: 54600000, assets: 54600000, inflows: 7400000, outflows: 0, hqla: 41800000, lcr: 121.7 },
      { row_id: 'fi-a-3', hierarchy: ['Actif', 'Loans and Receivables', 'Reverse Repo', 'Non-HQLA'], side: 'Actif', level_1: 'Loans and Receivables', level_2: 'Reverse Repo', level_3: 'Non-HQLA', depth: 3, balance_0d: 38900000, assets: 38900000, inflows: 11200000, outflows: 0, hqla: 0, lcr: 0 },
      { row_id: 'fi-p-1', hierarchy: ['Passif', 'Wholesale Funding', 'Senior Unsecured', '0-30D'], side: 'Passif', level_1: 'Wholesale Funding', level_2: 'Senior Unsecured', level_3: '0-30D', depth: 3, balance_0d: -86300000, assets: 0, inflows: 0, outflows: 29600000, hqla: 0, lcr: 0 },
      { row_id: 'fi-p-2', hierarchy: ['Passif', 'Secured Funding', 'Repo Funding', '0-30D'], side: 'Passif', level_1: 'Secured Funding', level_2: 'Repo Funding', level_3: '0-30D', depth: 3, balance_0d: -44700000, assets: 0, inflows: 0, outflows: 14900000, hqla: 0, lcr: 0 },
      { row_id: 'fi-p-3', hierarchy: ['Passif', 'Derivatives', 'Margin Calls', 'Intraday'], side: 'Passif', level_1: 'Derivatives', level_2: 'Margin Calls', level_3: 'Intraday', depth: 3, balance_0d: -17500000, assets: 0, inflows: 0, outflows: 5200000, hqla: 0, lcr: 0 },
    ],
  },
  '2026-05-11|REGULATORY|Equity': {
    query: { as_of_date: '2026-05-11', version_name: 'REGULATORY', business_line: 'Equity' },
    business_lines: ['Equity', 'Fixed Income'],
    rows: [
      { row_id: 'eq-a-1', hierarchy: ['Actif', 'Trading Assets', 'Equities', 'Level 1 HQLA'], side: 'Actif', level_1: 'Trading Assets', level_2: 'Equities', level_3: 'Level 1 HQLA', depth: 3, balance_0d: 82000000, assets: 82000000, inflows: 12000000, outflows: 0, hqla: 54000000, lcr: 132.4 },
      { row_id: 'eq-a-2', hierarchy: ['Actif', 'Prime Brokerage', 'Margin Receivables', 'Non-HQLA'], side: 'Actif', level_1: 'Prime Brokerage', level_2: 'Margin Receivables', level_3: 'Non-HQLA', depth: 3, balance_0d: 31500000, assets: 31500000, inflows: 8400000, outflows: 0, hqla: 0, lcr: 0 },
      { row_id: 'eq-a-3', hierarchy: ['Actif', 'Treasury Buffer', 'Cash at Central Bank', 'Level 1 HQLA'], side: 'Actif', level_1: 'Treasury Buffer', level_2: 'Cash at Central Bank', level_3: 'Level 1 HQLA', depth: 3, balance_0d: 46200000, assets: 46200000, inflows: 3800000, outflows: 0, hqla: 46200000, lcr: 156.2 },
      { row_id: 'eq-p-1', hierarchy: ['Passif', 'Secured Funding', 'Equity Finance Repo', '0-30D'], side: 'Passif', level_1: 'Secured Funding', level_2: 'Equity Finance Repo', level_3: '0-30D', depth: 3, balance_0d: -58400000, assets: 0, inflows: 0, outflows: 21400000, hqla: 0, lcr: 0 },
      { row_id: 'eq-p-2', hierarchy: ['Passif', 'Client Funding', 'Broker Deposits', 'Operational'], side: 'Passif', level_1: 'Client Funding', level_2: 'Broker Deposits', level_3: 'Operational', depth: 3, balance_0d: -26100000, assets: 0, inflows: 0, outflows: 7500000, hqla: 0, lcr: 0 },
      { row_id: 'eq-p-3', hierarchy: ['Passif', 'Derivatives', 'Variation Margin Payables', 'Intraday'], side: 'Passif', level_1: 'Derivatives', level_2: 'Variation Margin Payables', level_3: 'Intraday', depth: 3, balance_0d: -13800000, assets: 0, inflows: 0, outflows: 4600000, hqla: 0, lcr: 0 },
    ],
  },
};

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, FormsModule, AgGridAngular, Button, DatePicker, Dialog, InputText, Tag, CacibButton, CacibTag],
  template: `
    <section class="run-page">
      <section class="run-header">
        <div>
          <p>Liquidity Dashboard</p>
          <h2>Balance sheet pivot</h2>
          <span class="run-header-subtitle">Open an adjustment workspace, simulate the result side by side, and publish it only when the new balance sheet looks right.</span>
        </div>

        <div class="run-header-meta">
          <span class="badge">{{ selectedDate || 'No date selected' }}</span>
          <p-tag [value]="selectedBusinessLine || 'No business line'" severity="secondary"></p-tag>
          <p-tag [value]="reportModeLabel" [severity]="reportMode === 'adjusted' ? 'success' : 'secondary'"></p-tag>
        </div>
      </section>

      <section class="dashboard-panel run-toolbar-panel">
        <div class="run-toolbar">
          <div class="run-toolbar-group">
            <div class="field run-date-field">
              <label for="dashboard-asof">As-of date</label>
              <p-datepicker
                inputId="dashboard-asof"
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
              <label for="dashboard-version">Versioning timestamp</label>
              <select id="dashboard-version" [(ngModel)]="selectedVersion" (ngModelChange)="onFiltersChanged()">
                @for (version of availableVersions; track version.version_name) {
                  <option [ngValue]="version.version_name">{{ versionTimestampLabel(version) }}</option>
                }
              </select>
            </div>

            <div class="field run-date-field">
              <label for="dashboard-business-line">Business line</label>
              <select id="dashboard-business-line" [(ngModel)]="selectedBusinessLine" (ngModelChange)="onFiltersChanged()">
                @for (businessLine of businessLines; track businessLine) {
                  <option [ngValue]="businessLine">{{ businessLine }}</option>
                }
              </select>
            </div>
          </div>

          <div class="run-toolbar-group run-toolbar-stats">
            <div class="run-stat">
              <strong>{{ visibleRows.length }}</strong>
              <span>visible rows</span>
            </div>
            <div class="run-stat">
              <strong>{{ selectedVersionLabel }}</strong>
              <span>versioning</span>
            </div>
            <cacib-button text="Adjust" icon="ic_edit" (click)="openAdjustmentDialog()"></cacib-button>
            @if (hasComparisonData) {
              <cacib-button
                [text]="comparisonVisible ? 'Hide comparison' : 'Compare versions'"
                icon="ic_compare"
                appearance="secondary"
                (click)="toggleComparison()"
              ></cacib-button>
            }
          </div>
        </div>
      </section>

      <section class="kpi-overview-grid">
        <div class="kpi-card">
          <div class="p-card-body">
            <div class="kpi-card-label">0D Balance</div>
            <div class="kpi-card-value">{{ formatAmount(totalBalance0d) }}</div>
            <div class="kpi-card-subtle">Current balance-sheet view.</div>
          </div>
        </div>

        <div class="kpi-card">
          <div class="p-card-body">
            <div class="kpi-card-label">Assets</div>
            <div class="kpi-card-value">{{ formatAmount(totalAssets) }}</div>
            <div class="kpi-card-subtle">Asset contribution on the active report.</div>
          </div>
        </div>

        <div class="kpi-card">
          <div class="p-card-body">
            <div class="kpi-card-label">HQLA Buffer</div>
            <div class="kpi-card-value">{{ formatAmount(totalHqla) }}</div>
            <div class="kpi-card-subtle">Eligible liquidity buffer.</div>
          </div>
        </div>

        <div class="kpi-card">
          <div class="p-card-body">
            <div class="kpi-card-label">Weighted LCR</div>
            <div class="kpi-card-value">{{ formatPercent(weightedLcr) }}</div>
            <div class="kpi-card-subtle">Average coverage ratio on the active report.</div>
          </div>
        </div>
      </section>

      @if (scenarioSummary) {
        <section class="dashboard-panel adjustment-trade-search-panel">
          <div class="dashboard-panel-head">
            <div>
              <p class="mini-eyebrow">Adjustment Summary</p>
              <h3>{{ reportMode === 'adjusted' ? 'Published adjusted report' : 'Adjustment preview ready' }}</h3>
            </div>
          </div>

          <div class="extractor-guidance-grid">
            <div class="extractor-guidance-card">
              <strong>0D Delta</strong>
              <span>{{ formatAmount(scenarioSummary.adjusted_balance_0d - scenarioSummary.base_balance_0d) }}</span>
            </div>
            <div class="extractor-guidance-card">
              <strong>HQLA Delta</strong>
              <span>{{ formatAmount(scenarioSummary.adjusted_hqla - scenarioSummary.base_hqla) }}</span>
            </div>
            <div class="extractor-guidance-card">
              <strong>LCR Delta</strong>
              <span>{{ formatPercent(scenarioSummary.adjusted_lcr - scenarioSummary.base_lcr) }}</span>
            </div>
          </div>
        </section>
      }

      @if (comparisonVisible && comparisonOriginalRows.length && comparisonAdjustedRows.length) {
        <section class="dashboard-panel adjustment-comparison-banner">
          <div class="dashboard-panel-head">
            <div>
              <p class="mini-eyebrow">Compare Before Publish</p>
              <h3>Validate the adjusted report against the original one</h3>
            </div>

            <div class="adjustment-action-row">
              <cacib-button text="Edit adjustments" icon="ic_edit" appearance="secondary" (click)="openAdjustmentDialog()"></cacib-button>
              @if (reportMode === 'original') {
                <cacib-button text="Submit adjusted report" icon="ic_check" (click)="submitAdjustedReport()"></cacib-button>
              }
            </div>
          </div>
        </section>

        <section class="dashboard-comparison-grid">
          <section class="dashboard-panel inputs-detail-panel">
            <div class="dashboard-panel-head">
              <div>
                <p class="mini-eyebrow">Original report</p>
                <h3>Base liquidity dashboard</h3>
              </div>
              <p-tag value="Original" severity="secondary"></p-tag>
            </div>

            <div class="table-card analytics-grid-shell dashboard-grid-shell">
              <ag-grid-angular
                class="ag-theme-quartz analytics-grid dashboard-grid"
                [modules]="agGridModules"
                [columnDefs]="comparisonColumnDefs"
                [rowData]="comparisonOriginalRows"
                [defaultColDef]="defaultColDef"
                [animateRows]="true"
                (gridReady)="onOriginalComparisonGridReady($event)"
              ></ag-grid-angular>
            </div>
          </section>

          <section class="dashboard-panel inputs-detail-panel">
            <div class="dashboard-panel-head">
              <div>
                <p class="mini-eyebrow">Adjusted report</p>
                <h3>{{ reportMode === 'adjusted' ? 'Published liquidity dashboard' : 'Simulated liquidity dashboard' }}</h3>
              </div>
              <p-tag [value]="reportMode === 'adjusted' ? 'Adjusted' : 'Preview'" [severity]="reportMode === 'adjusted' ? 'success' : 'warn'"></p-tag>
            </div>

            <div class="table-card analytics-grid-shell dashboard-grid-shell">
              <ag-grid-angular
                class="ag-theme-quartz analytics-grid dashboard-grid"
                [modules]="agGridModules"
                [columnDefs]="comparisonColumnDefs"
                [rowData]="comparisonAdjustedRows"
                [defaultColDef]="defaultColDef"
                [animateRows]="true"
                (gridReady)="onAdjustedComparisonGridReady($event)"
              ></ag-grid-angular>
            </div>
          </section>
        </section>
      }

      @if (visibleRows.length) {
        <section class="dashboard-panel inputs-detail-panel">
          <div class="dashboard-panel-head">
            <div>
              <p class="mini-eyebrow">Liquidity balance sheet</p>
              <h3>{{ selectedBusinessLine }} {{ reportMode === 'adjusted' ? 'adjusted' : 'original' }} dashboard</h3>
            </div>

            <div class="adjustment-action-row">
              @if (reportMode === 'adjusted') {
                <cacib-button text="Show original report" icon="ic_eye" appearance="secondary" (click)="showOriginalReport()"></cacib-button>
              }
              @if (reportMode === 'original' && hasComparisonData) {
                <cacib-button text="Show adjusted report" icon="ic_check" appearance="secondary" (click)="showAdjustedReport()"></cacib-button>
              }
            </div>
          </div>

          <div class="input-detail-meta">
            <span>{{ selectedDate }}</span>
            <span>{{ selectedVersionLabel }}</span>
            <span>{{ reportMode === 'adjusted' ? 'You are looking at the adjusted report.' : 'You are looking at the original report.' }}</span>
          </div>

          <div class="table-card analytics-grid-shell dashboard-grid-shell">
            <ag-grid-angular
              class="ag-theme-quartz analytics-grid dashboard-grid"
              [modules]="agGridModules"
              [columnDefs]="mainColumnDefs"
              [rowData]="visibleRows"
              [defaultColDef]="defaultColDef"
              [animateRows]="true"
              (gridReady)="onMainGridReady($event)"
              (cellClicked)="onMainGridCellClicked($event)"
            ></ag-grid-angular>
          </div>

          <div class="dashboard-entry-hint">
            <strong>How adjustments work</strong>
            <span>Use the Adjust button to open a guided workspace. You can search for an existing trade or create a manual one, preview the result, compare original versus adjusted reports, then publish only if the new balance sheet is correct.</span>
          </div>
        </section>
      } @else {
        <div class="dashboard-panel run-empty-state">No liquidity dashboard data is available for the selected date, versioning timestamp, and business line.</div>
      }
    </section>

    <p-dialog
      header="Adjust liquidity dashboard"
      [(visible)]="adjustmentDialogVisible"
      [modal]="true"
      [style]="workspaceDialogStyle"
      [contentStyle]="workspaceContentStyle"
      [dismissableMask]="true"
      [maximizable]="true"
      [draggable]="false"
    >
      <div class="dialog-stack dashboard-adjust-dialog">
        <div class="dialog-summary-card">
          <strong>{{ selectedBusinessLine }} · {{ selectedVersionLabel }}</strong>
          <span>{{ selectedDate }}</span>
          <p>{{ adjustmentDialogContext }}</p>
        </div>

        <div class="dashboard-workspace-tabs">
          <button
            type="button"
            class="dashboard-workspace-tab"
            [class.is-active]="workspaceStep === 'edit'"
            (click)="goToWorkspaceStep('edit')"
          >
            1. Edit adjustments
          </button>
          <button
            type="button"
            class="dashboard-workspace-tab"
            [class.is-active]="workspaceStep === 'preview'"
            [disabled]="!scenarioSummary"
            (click)="goToWorkspaceStep('preview')"
          >
            2. Simulation result
          </button>
        </div>

        @if (workspaceStep === 'edit') {
          <div class="dashboard-mode-toggle">
            <button
              type="button"
              class="dashboard-mode-button"
              [class.is-active]="correctionMode === 'existing'"
              (click)="setCorrectionMode('existing')"
            >
              Adjust a booked trade
            </button>
            <button
              type="button"
              class="dashboard-mode-button"
              [class.is-active]="correctionMode === 'manual'"
              (click)="setCorrectionMode('manual')"
            >
              Add a manual trade
            </button>
          </div>

          @if (correctionMode === 'existing') {
            <div class="adjustment-search-row">
              <div class="search-box adjustment-search-box">
                <span class="pi pi-search"></span>
                <input
                  pInputText
                  type="text"
                  [(ngModel)]="tradeSearchQuery"
                  id="trade-search-query"
                  placeholder="Search a trade id, book, instrument, or counterparty"
                  (keyup.enter)="searchTrades()"
                />
              </div>
              <p-button label="Find trade" icon="pi pi-search" severity="secondary" [outlined]="true" (onClick)="searchTrades()"></p-button>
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
                      <p-button label="Add" icon="pi pi-plus" size="small" (onClick)="addExistingTrade(trade)"></p-button>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="dashboard-helper-text">Search for the trade you want to correct. If the trade is not yet booked, switch to manual trade.</div>
            }
          } @else {
            <div class="adjustment-manual-grid">
              <div class="field">
                <label for="manual-book">Book</label>
                <select id="manual-book" [(ngModel)]="manualDraft.book">
                  @for (book of availableBooks; track book) {
                    <option [ngValue]="book">{{ book }}</option>
                  }
                </select>
              </div>
              <div class="field">
                <label for="manual-instrument">Instrument</label>
                <input id="manual-instrument" pInputText type="text" [(ngModel)]="manualDraft.instrument_type" />
              </div>
              <div class="field">
                <label for="manual-side">Side</label>
                <select id="manual-side" [(ngModel)]="manualDraft.side">
                  <option [ngValue]="'Actif'">Actif</option>
                  <option [ngValue]="'Passif'">Passif</option>
                </select>
              </div>
              <div class="field">
                <label for="manual-hqla">Bucket</label>
                <input id="manual-hqla" pInputText type="text" [(ngModel)]="manualDraft.hqla_level" />
              </div>
              <div class="field">
                <label for="manual-amount">Amount delta</label>
                <input id="manual-amount" pInputText type="number" [(ngModel)]="manualDraft.amount_delta" />
              </div>
              <div class="field">
                <label for="manual-lcr">LCR override</label>
                <input id="manual-lcr" pInputText type="number" [(ngModel)]="manualDraft.lcr_override" />
              </div>
              <div class="field adjustment-manual-comment">
                <label for="manual-comment">Comment</label>
                <input id="manual-comment" pInputText type="text" [(ngModel)]="manualDraft.comment" />
              </div>
              <div class="field adjustment-manual-action">
                <label>&nbsp;</label>
                <p-button label="Add manual trade" icon="pi pi-plus" (onClick)="addManualAdjustment()"></p-button>
              </div>
            </div>
          }

          <div class="adjustment-draft-panel">
            <p class="mini-eyebrow">Adjustment basket</p>
            <h4>{{ issueAdjustments.length }} item{{ issueAdjustments.length === 1 ? '' : 's' }} ready for simulation</h4>

            @if (issueAdjustments.length) {
              <div class="dashboard-helper-text">
                Update the amount delta or LCR override for each line below, then click <strong>Preview impact</strong> to move to the simulation result.
              </div>

              <div class="adjustment-draft-list">
                @for (item of issueAdjustments; track item.adjustment_id) {
                  <div class="adjustment-draft-item">
                    <div class="adjustment-draft-copy">
                      <strong>{{ item.trade_id }}</strong>
                      <span>{{ item.book }} · {{ item.instrument_type }} · {{ item.hqla_level }} · {{ item.side }}</span>
                    </div>

                    <div class="adjustment-draft-editor">
                      <div class="field">
                        <label for="draft-amount-{{ item.adjustment_id }}">Amount delta</label>
                        <input
                          id="draft-amount-{{ item.adjustment_id }}"
                          pInputText
                          type="number"
                          [(ngModel)]="item.amount_delta"
                          placeholder="Enter amount delta"
                        />
                      </div>

                      <div class="field">
                        <label for="draft-lcr-{{ item.adjustment_id }}">LCR override</label>
                        <input
                          id="draft-lcr-{{ item.adjustment_id }}"
                          pInputText
                          type="number"
                          [(ngModel)]="item.lcr_override"
                          placeholder="Optional"
                        />
                      </div>

                      <div class="field adjustment-draft-comment">
                        <label for="draft-comment-{{ item.adjustment_id }}">Comment</label>
                        <input
                          id="draft-comment-{{ item.adjustment_id }}"
                          pInputText
                          type="text"
                          [(ngModel)]="item.comment"
                          placeholder="Why is this adjustment needed?"
                        />
                      </div>

                      <div class="adjustment-draft-meta">
                        <span>{{ item.adjustment_type === 'fictional_trade' ? 'Manual trade' : 'Booked trade adjustment' }}</span>
                        <button type="button" class="adjustment-delete-button" (click)="removeIssueAdjustment(item.adjustment_id)">Remove</button>
                      </div>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="dashboard-helper-text">Add one or more corrections, then preview the impact on the full liquidity dashboard.</div>
            }
          </div>

          <div class="workspace-next-panel">
            <div>
              <strong>Next step</strong>
              <span>Move to the simulation result to compare the original balance sheet with the adjusted one.</span>
            </div>
            <p-button
              label="Next: Preview simulation"
              icon="pi pi-arrow-right"
              [disabled]="!issueAdjustments.length"
              (onClick)="simulateIssueAdjustments()"
            ></p-button>
          </div>
        } @else {
          <div class="adjustment-preview-panel">
            <div class="dashboard-panel-head">
              <div>
                <p class="mini-eyebrow">Simulation Result</p>
                <h3>Original versus adjusted report</h3>
              </div>

              <div class="adjustment-action-row">
                <p-button label="Back to adjustments" icon="pi pi-arrow-left" severity="secondary" [outlined]="true" (onClick)="goToWorkspaceStep('edit')"></p-button>
                <p-button label="Submit adjusted report" icon="pi pi-check" [disabled]="!scenarioSummary" (onClick)="submitAdjustedReport()"></p-button>
              </div>
            </div>

            @if (scenarioSummary) {
              <div class="adjustment-preview-grid">
                <div class="extractor-guidance-card">
                  <strong>Original 0D</strong>
                  <span>{{ formatAmount(scenarioSummary.base_balance_0d) }}</span>
                </div>
                <div class="extractor-guidance-card">
                  <strong>Adjusted 0D</strong>
                  <span>{{ formatAmount(scenarioSummary.adjusted_balance_0d) }}</span>
                </div>
                <div class="extractor-guidance-card">
                  <strong>0D Delta</strong>
                  <span>{{ formatAmount(scenarioSummary.adjusted_balance_0d - scenarioSummary.base_balance_0d) }}</span>
                </div>
                <div class="extractor-guidance-card">
                  <strong>LCR Delta</strong>
                  <span>{{ formatPercent(scenarioSummary.adjusted_lcr - scenarioSummary.base_lcr) }}</span>
                </div>
              </div>
            }

            <div class="workspace-next-panel workspace-submit-panel">
              <div>
                <strong>Ready to publish</strong>
                <span>Use the wider view or compare both reports below, then submit the adjusted report when you are satisfied with the simulation.</span>
              </div>
              <div class="adjustment-action-row">
                <p-button label="Back to adjustments" icon="pi pi-arrow-left" severity="secondary" [outlined]="true" (onClick)="goToWorkspaceStep('edit')"></p-button>
                <p-button label="Submit adjusted report" icon="pi pi-check" [disabled]="!scenarioSummary" (onClick)="submitAdjustedReport()"></p-button>
              </div>
            </div>

            <div class="dashboard-comparison-grid dashboard-comparison-grid-inline">
              <section class="dashboard-panel inputs-detail-panel">
                <div class="dashboard-panel-head">
                  <div>
                    <p class="mini-eyebrow">Original report</p>
                    <h3>Base liquidity dashboard</h3>
                  </div>
                  <p-tag value="Original" severity="secondary"></p-tag>
                </div>

                <div class="table-card analytics-grid-shell dashboard-grid-shell">
                  <ag-grid-angular
                    class="ag-theme-quartz analytics-grid dashboard-grid"
                    [modules]="agGridModules"
                    [columnDefs]="comparisonColumnDefs"
                    [rowData]="comparisonOriginalRows"
                    [defaultColDef]="defaultColDef"
                    [animateRows]="true"
                    (gridReady)="onOriginalComparisonGridReady($event)"
                  ></ag-grid-angular>
                </div>
              </section>

              <section class="dashboard-panel inputs-detail-panel">
                <div class="dashboard-panel-head">
                  <div>
                    <p class="mini-eyebrow">Adjusted report</p>
                    <h3>Simulated liquidity dashboard</h3>
                  </div>
                  <p-tag value="Preview" severity="warn"></p-tag>
                </div>

                <div class="table-card analytics-grid-shell dashboard-grid-shell">
                  <ag-grid-angular
                    class="ag-theme-quartz analytics-grid dashboard-grid"
                    [modules]="agGridModules"
                    [columnDefs]="comparisonColumnDefs"
                    [rowData]="comparisonAdjustedRows"
                    [defaultColDef]="defaultColDef"
                    [animateRows]="true"
                    (gridReady)="onAdjustedComparisonGridReady($event)"
                  ></ag-grid-angular>
                </div>
              </section>
            </div>
          </div>
        }

        @if (assistantMessage) {
          <div class="dashboard-helper-text dashboard-helper-success">{{ assistantMessage }}</div>
        }
      </div>
      <ng-template pTemplate="footer">
        @if (workspaceStep === 'edit') {
          <p-button label="Close" severity="secondary" [outlined]="true" (onClick)="closeAdjustmentDialog()"></p-button>
          <p-button label="Reset" severity="secondary" [outlined]="true" (onClick)="resetAdjustmentDraft()"></p-button>
          <p-button label="Next: Preview simulation" icon="pi pi-arrow-right" [disabled]="!issueAdjustments.length" (onClick)="simulateIssueAdjustments()"></p-button>
        } @else {
          <p-button label="Back to adjustments" severity="secondary" [outlined]="true" (onClick)="goToWorkspaceStep('edit')"></p-button>
          <p-button
            label="Submit adjusted report"
            icon="pi pi-check"
            [disabled]="!scenarioSummary"
            (onClick)="submitAdjustedReport()"
          ></p-button>
        }
      </ng-template>
    </p-dialog>
  `,
})
export class DashboardPageComponent implements OnInit {
  private readonly api = inject(LimonApiService);
  private readonly route = inject(ActivatedRoute);
  private mainGridApi?: GridApi<DashboardTreeRow>;
  private originalComparisonGridApi?: GridApi<DashboardTreeRow>;
  private adjustedComparisonGridApi?: GridApi<DashboardTreeRow>;
  private readonly expandedNodes = new Set<string>();
  private baseDashboardRows: LiquidityDashboardRow[] = [];
  private adjustedDashboardRows: LiquidityDashboardRow[] = [];
  private scenarioKey: string | null = null;

  readonly agGridModules = [AllCommunityModule];
  readonly defaultColDef: ColDef<DashboardTreeRow> = {
    sortable: false,
    resizable: true,
    minWidth: 130,
    flex: 1,
  };
  readonly mainColumnDefs: Array<ColDef<DashboardTreeRow>> = [
    {
      headerName: 'Balance Sheet View',
      field: 'node_label',
      minWidth: 380,
      pinned: 'left',
      flex: 2.2,
      cellClass: 'dashboard-tree-cell',
      cellRenderer: (params: { data?: DashboardTreeRow }) => this.renderTreeNode(params.data),
    },
    { headerName: 'Side', field: 'side', minWidth: 110, maxWidth: 120 },
    { headerName: '0D', field: 'balance_0d', minWidth: 140, type: 'numericColumn', valueFormatter: (p) => this.currencyFormatter(p) },
    { headerName: 'Assets', field: 'assets', minWidth: 140, type: 'numericColumn', valueFormatter: (p) => this.currencyFormatter(p) },
    { headerName: 'Inflows', field: 'inflows', minWidth: 140, type: 'numericColumn', valueFormatter: (p) => this.currencyFormatter(p) },
    { headerName: 'Outflows', field: 'outflows', minWidth: 140, type: 'numericColumn', valueFormatter: (p) => this.currencyFormatter(p) },
    { headerName: 'HQLA', field: 'hqla', minWidth: 140, type: 'numericColumn', valueFormatter: (p) => this.currencyFormatter(p) },
    { headerName: 'LCR', field: 'lcr', minWidth: 110, type: 'numericColumn', valueFormatter: (p) => this.percentFormatter(p) },
  ];
  readonly comparisonColumnDefs = this.mainColumnDefs;

  asOfDates: string[] = ['2026-05-11', '2026-05-10', '2026-05-09'];
  availableVersions: VersionStatus[] = [];
  businessLines: string[] = ['Equity', 'Fixed Income'];
  availableBooks: string[] = [];
  selectedDate = '2026-05-11';
  selectedDateValue: Date | null = new Date('2026-05-11T00:00:00');
  selectedVersion = 'REGULATORY';
  selectedBusinessLine = 'Fixed Income';
  allRows: DashboardTreeRow[] = [];
  visibleRows: DashboardTreeRow[] = [];
  comparisonOriginalRows: DashboardTreeRow[] = [];
  comparisonAdjustedRows: DashboardTreeRow[] = [];
  minDate: Date | null = new Date('2026-05-09T00:00:00');
  maxDate: Date | null = new Date('2026-05-11T00:00:00');
  disabledDates: Date[] = [];
  adjustmentDialogVisible = false;
  comparisonVisible = false;
  reportMode: 'original' | 'adjusted' = 'original';
  workspaceStep: 'edit' | 'preview' = 'edit';
  scenarioSummary: DashboardScenarioSummary | null = null;
  selectedRowContext = '';
  correctionMode: 'existing' | 'manual' = 'existing';
  tradeSearchQuery = '';
  tradeSearchResults: AdjustmentTradeCandidate[] = [];
  issueAdjustments: AdjustmentEntry[] = [];
  assistantMessage = '';
  manualDraft: {
    book: string;
    instrument_type: string;
    side: 'Actif' | 'Passif';
    amount_delta: number;
    lcr_override: number | null;
    hqla_level: string;
    comment: string;
  } = {
    book: '',
    instrument_type: '',
    side: 'Actif',
    amount_delta: 0,
    lcr_override: null,
    hqla_level: 'Non-HQLA',
    comment: '',
  };

  get selectedRun(): VersionStatus | undefined {
    return this.availableVersions.find((item) => item.version_name === this.selectedVersion);
  }

  get selectedVersionLabel(): string {
    return this.selectedRun ? this.versionTimestampLabel(this.selectedRun) : 'No version';
  }

  get reportModeLabel(): string {
    return this.reportMode === 'adjusted' ? 'Adjusted report' : 'Original report';
  }

  get adjustmentDialogContext(): string {
    return this.selectedRowContext
      ? `You started from ${this.selectedRowContext}. Build the adjustment basket, preview the result, then compare original and adjusted reports side by side.`
      : 'Create an adjustment basket for this as-of date and versioning. Preview first, then publish only if the adjusted report looks right.';
  }

  get workspaceDialogStyle(): Record<string, string> {
    return {
      width: this.workspaceStep === 'preview' ? '92vw' : '72rem',
      maxWidth: '96vw',
    };
  }

  get workspaceContentStyle(): Record<string, string> {
    return {
      overflow: 'auto',
      maxHeight: this.workspaceStep === 'preview' ? '82vh' : '74vh',
      padding: '1rem',
    };
  }

  get hasComparisonData(): boolean {
    return this.comparisonOriginalRows.length > 0 && this.comparisonAdjustedRows.length > 0;
  }

  get totalBalance0d(): number {
    return this.leafRows.reduce((sum, row) => sum + row.balance_0d, 0);
  }

  get totalAssets(): number {
    return this.leafRows.reduce((sum, row) => sum + row.assets, 0);
  }

  get totalHqla(): number {
    return this.leafRows.reduce((sum, row) => sum + row.hqla, 0);
  }

  get weightedLcr(): number {
    const rows = this.leafRows.filter((row) => row.lcr > 0);
    return rows.length ? rows.reduce((sum, row) => sum + row.lcr, 0) / rows.length : 0;
  }

  private get leafRows(): DashboardTreeRow[] {
    return this.allRows.filter((row) => !row.is_group);
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const asOfDate = params.get('as_of_date');
      const versionName = params.get('version_name');
      const businessLine = params.get('business_line');
      this.scenarioKey = params.get('scenario');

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
    });

    this.syncDatePickerState();
    this.loadDates();
    this.loadVersions();
    this.loadCorrectionContext();
    this.loadDashboard();
  }

  onDateSelected(value: Date | null): void {
    if (!value) {
      return;
    }
    this.selectedDate = this.toIsoDate(value);
    this.resetAdjustmentDraft();
    this.loadVersions();
    this.loadCorrectionContext();
    this.loadDashboard();
  }

  onFiltersChanged(): void {
    this.resetAdjustmentDraft();
    this.loadCorrectionContext();
    this.loadDashboard();
  }

  onMainGridReady(event: GridReadyEvent<DashboardTreeRow>): void {
    this.mainGridApi = event.api;
    this.fitColumns(this.mainGridApi, this.visibleRows);
  }

  onMainGridCellClicked(event: { colDef?: ColDef<DashboardTreeRow>; data?: DashboardTreeRow }): void {
    if (event.colDef?.field !== 'node_label' || !event.data?.can_expand) {
      return;
    }

    if (this.expandedNodes.has(event.data.node_key)) {
      this.expandedNodes.delete(event.data.node_key);
    } else {
      this.expandedNodes.add(event.data.node_key);
    }

    this.visibleRows = this.flattenVisibleRows();
    queueMicrotask(() => this.fitColumns(this.mainGridApi, this.visibleRows));
  }

  onOriginalComparisonGridReady(event: GridReadyEvent<DashboardTreeRow>): void {
    this.originalComparisonGridApi = event.api;
    this.fitColumns(this.originalComparisonGridApi, this.comparisonOriginalRows);
  }

  onAdjustedComparisonGridReady(event: GridReadyEvent<DashboardTreeRow>): void {
    this.adjustedComparisonGridApi = event.api;
    this.fitColumns(this.adjustedComparisonGridApi, this.comparisonAdjustedRows);
  }

  openAdjustmentDialog(): void {
    this.adjustmentDialogVisible = true;
    this.assistantMessage = '';
  }

  closeAdjustmentDialog(): void {
    this.adjustmentDialogVisible = false;
    this.workspaceStep = 'edit';

    if (this.reportMode !== 'adjusted') {
      this.comparisonVisible = false;
      this.assistantMessage = '';
      this.setActiveRows(this.baseDashboardRows);
    }
  }

  goToWorkspaceStep(step: 'edit' | 'preview'): void {
    if (step === 'preview' && !this.scenarioSummary) {
      return;
    }
    this.workspaceStep = step;
    queueMicrotask(() => {
      this.fitColumns(this.originalComparisonGridApi, this.comparisonOriginalRows);
      this.fitColumns(this.adjustedComparisonGridApi, this.comparisonAdjustedRows);
    });
  }

  toggleComparison(): void {
    this.comparisonVisible = !this.comparisonVisible;
    queueMicrotask(() => {
      this.fitColumns(this.originalComparisonGridApi, this.comparisonOriginalRows);
      this.fitColumns(this.adjustedComparisonGridApi, this.comparisonAdjustedRows);
    });
  }

  showOriginalReport(): void {
    this.reportMode = 'original';
    this.setActiveRows(this.baseDashboardRows);
  }

  showAdjustedReport(): void {
    if (!this.adjustedDashboardRows.length) {
      return;
    }
    this.reportMode = 'adjusted';
    this.setActiveRows(this.adjustedDashboardRows);
  }

  searchTrades(): void {
    this.api
      .searchAdjustmentTrades(this.selectedDate, this.selectedVersion, this.selectedBusinessLine, this.tradeSearchQuery)
      .subscribe({
        next: (response) => {
          this.tradeSearchResults = response.items;
        },
        error: () => {
          this.tradeSearchResults = [];
        },
      });
  }

  setCorrectionMode(mode: 'existing' | 'manual'): void {
    this.correctionMode = mode;
  }

  addExistingTrade(trade: AdjustmentTradeCandidate): void {
    this.issueAdjustments = [
      ...this.issueAdjustments,
      {
        adjustment_id: `dashboard_adj_${Date.now()}`,
        adjustment_type: 'update_amount',
        trade_id: trade.trade_id,
        book: trade.book,
        instrument_type: trade.instrument_type,
        side: trade.side,
        amount_delta: 0,
        lcr_override: trade.lcr,
        hqla_level: trade.hqla_level,
        comment: `Adjustment created from ${trade.trade_id}.`,
        status: 'draft',
      },
    ];
    this.assistantMessage = '';
  }

  addManualAdjustment(): void {
    if (!this.manualDraft.book || !this.manualDraft.instrument_type) {
      return;
    }

    this.issueAdjustments = [
      ...this.issueAdjustments,
      {
        adjustment_id: `dashboard_manual_${Date.now()}`,
        adjustment_type: 'fictional_trade',
        trade_id: `MANUAL-${Date.now()}`,
        book: this.manualDraft.book,
        instrument_type: this.manualDraft.instrument_type,
        side: this.manualDraft.side,
        amount_delta: Number(this.manualDraft.amount_delta ?? 0),
        lcr_override: this.manualDraft.lcr_override != null ? Number(this.manualDraft.lcr_override) : null,
        hqla_level: this.manualDraft.hqla_level,
        comment: this.manualDraft.comment || 'Manual trade entered from the adjustment workspace.',
        status: 'draft',
      },
    ];
    this.manualDraft = {
      ...this.manualDraft,
      amount_delta: 0,
      lcr_override: null,
      comment: '',
    };
    this.assistantMessage = '';
  }

  removeIssueAdjustment(adjustmentId: string): void {
    this.issueAdjustments = this.issueAdjustments.filter((item) => item.adjustment_id !== adjustmentId);
  }

  simulateIssueAdjustments(): void {
    const payload = this.buildAdjustmentPayload();
    this.simulateLocally(payload);
    this.api.simulateAdjustments(payload).subscribe({
      next: (response) => this.applyAdjustmentPreview(response),
      error: () => {
        // Keep local preview if the mock API is unavailable.
      },
    });
  }

  submitAdjustedReport(): void {
    const payload = this.buildAdjustmentPayload();
    this.api.submitAdjustments(payload).subscribe({
      next: () => {
        this.reportMode = 'adjusted';
        this.setActiveRows(this.adjustedDashboardRows);
        this.comparisonVisible = true;
        this.assistantMessage = 'Adjusted report published.';
        this.workspaceStep = 'edit';
        this.adjustmentDialogVisible = false;
      },
      error: () => {
        this.reportMode = 'adjusted';
        this.setActiveRows(this.adjustedDashboardRows);
        this.comparisonVisible = true;
        this.workspaceStep = 'edit';
        this.adjustmentDialogVisible = false;
      },
    });
  }

  resetAdjustmentDraft(): void {
    this.adjustmentDialogVisible = false;
    this.tradeSearchQuery = '';
    this.tradeSearchResults = [];
    this.issueAdjustments = [];
    this.selectedRowContext = '';
    this.assistantMessage = '';
    this.correctionMode = 'existing';
    this.manualDraft = {
      book: this.availableBooks[0] ?? '',
      instrument_type: '',
      side: 'Actif',
      amount_delta: 0,
      lcr_override: null,
      hqla_level: 'Non-HQLA',
      comment: '',
    };
    this.scenarioSummary = null;
    this.workspaceStep = 'edit';
    this.adjustedDashboardRows = [];
    this.comparisonOriginalRows = [];
    this.comparisonAdjustedRows = [];
    this.comparisonVisible = false;
    this.reportMode = 'original';
    this.setActiveRows(this.baseDashboardRows);
  }

  loadDashboard(): void {
    const fallback = this.getFallbackDashboard();
    this.applyDashboard(fallback);

    if (!this.selectedDate || !this.selectedVersion || !this.selectedBusinessLine) {
      return;
    }

    this.api.getDashboard(this.selectedDate, this.selectedVersion, this.selectedBusinessLine).subscribe({
      next: (response) => this.applyDashboard(response),
      error: () => {
        // Keep local fallback dashboard when the mock API is unavailable.
      },
    });
  }

  formatAmount(value: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'EUR',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  }

  formatPercent(value: number): string {
    return `${Number(value ?? 0).toFixed(1)}%`;
  }

  versionTimestampLabel(version: VersionStatus): string {
    const stamp = version.finished_at ?? version.started_at ?? `${version.as_of_date}T00:00:00`;
    return this.formatTimestamp(stamp);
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
        this.loadCorrectionContext();
        this.loadDashboard();
      },
      error: () => {
        // Keep fallback version list.
      },
    });
  }

  private loadCorrectionContext(): void {
    this.availableBooks = this.deriveBooksFromRows(this.baseDashboardRows);
    this.api.getAdjustments(this.selectedDate, this.selectedVersion, this.selectedBusinessLine).subscribe({
      next: (response) => {
        this.availableBooks = response.available_books.length ? response.available_books : this.availableBooks;
        if (!this.manualDraft.book) {
          this.manualDraft.book = this.availableBooks[0] ?? '';
        }
      },
      error: () => {
        if (!this.manualDraft.book) {
          this.manualDraft.book = this.availableBooks[0] ?? '';
        }
      },
    });
  }

  private applyDashboard(response: LiquidityDashboardResponse): void {
    this.businessLines = response.business_lines.length ? response.business_lines : this.businessLines;
    if (!this.businessLines.includes(this.selectedBusinessLine)) {
      this.selectedBusinessLine = this.businessLines[0] ?? this.selectedBusinessLine;
    }

    this.baseDashboardRows = this.cloneRows(response.rows);
    if (!this.adjustedDashboardRows.length || this.reportMode === 'original') {
      this.setActiveRows(this.baseDashboardRows);
    }

    if (this.scenarioKey) {
      this.hydrateScenario();
    }
  }

  private buildAdjustmentPayload(): AdjustmentContextResponse {
    return {
      request: {
        as_of_date: this.selectedDate,
        version_name: this.selectedVersion,
        business_line: this.selectedBusinessLine,
      },
      available_books: this.availableBooks,
      draft_adjustments: this.issueAdjustments,
      base_balance_sheet: this.cloneRows(this.baseDashboardRows),
    };
  }

  private applyAdjustmentPreview(response: AdjustmentSimulationResponse): void {
    this.adjustedDashboardRows = this.cloneRows(response.simulated_balance_sheet);
    this.scenarioSummary = response.summary;
    this.comparisonOriginalRows = this.flattenRows(this.baseDashboardRows);
    this.comparisonAdjustedRows = this.flattenRows(this.adjustedDashboardRows);
    this.comparisonVisible = false;
    this.reportMode = 'original';
    this.setActiveRows(this.baseDashboardRows);
    this.workspaceStep = 'preview';
    this.assistantMessage = 'Preview ready. Review the simulation result in this workspace, then submit if it looks right.';
    queueMicrotask(() => {
      this.fitColumns(this.originalComparisonGridApi, this.comparisonOriginalRows);
      this.fitColumns(this.adjustedComparisonGridApi, this.comparisonAdjustedRows);
    });
  }

  private simulateLocally(payload: AdjustmentContextResponse): void {
    const simulatedRows = this.cloneRows(payload.base_balance_sheet);
    const byKey = new Map(simulatedRows.map((row) => [row.hierarchy.join('|'), row]));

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
        simulatedRows.push(row);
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

    const baseRows = payload.base_balance_sheet;
    const baseLcrRows = baseRows.filter((row) => row.lcr > 0);
    const adjustedLcrRows = simulatedRows.filter((row) => row.lcr > 0);

    this.applyAdjustmentPreview({
      request: payload.request,
      adjustments: payload.draft_adjustments,
      summary: {
        base_balance_0d: baseRows.reduce((sum, row) => sum + row.balance_0d, 0),
        adjusted_balance_0d: simulatedRows.reduce((sum, row) => sum + row.balance_0d, 0),
        base_hqla: baseRows.reduce((sum, row) => sum + row.hqla, 0),
        adjusted_hqla: simulatedRows.reduce((sum, row) => sum + row.hqla, 0),
        base_lcr: baseLcrRows.length ? baseLcrRows.reduce((sum, row) => sum + row.lcr, 0) / baseLcrRows.length : 0,
        adjusted_lcr: adjustedLcrRows.length ? adjustedLcrRows.reduce((sum, row) => sum + row.lcr, 0) / adjustedLcrRows.length : 0,
      },
      simulated_balance_sheet: simulatedRows,
    });
  }

  private hydrateScenario(): void {
    if (!this.scenarioKey) {
      return;
    }

    const raw = sessionStorage.getItem(this.scenarioKey);
    if (!raw) {
      return;
    }

    try {
      const payload = JSON.parse(raw) as DashboardScenarioPayload;
      if (
        payload.as_of_date === this.selectedDate &&
        payload.version_name === this.selectedVersion &&
        payload.business_line === this.selectedBusinessLine
      ) {
        this.adjustedDashboardRows = this.cloneRows(payload.simulated_balance_sheet);
        this.scenarioSummary = payload.summary;
        this.comparisonOriginalRows = this.flattenRows(this.baseDashboardRows);
        this.comparisonAdjustedRows = this.flattenRows(this.adjustedDashboardRows);
        this.reportMode = 'adjusted';
        this.comparisonVisible = true;
        this.setActiveRows(this.adjustedDashboardRows);
      }
    } catch {
      // Ignore stale scenario payloads.
    }
  }

  private setActiveRows(rows: LiquidityDashboardRow[]): void {
    this.allRows = this.buildTreeRows(this.cloneRows(rows));
    this.visibleRows = this.flattenVisibleRows();
    queueMicrotask(() => this.fitColumns(this.mainGridApi, this.visibleRows));
  }

  private flattenRows(rows: LiquidityDashboardRow[]): DashboardTreeRow[] {
    const previous = this.allRows;
    this.allRows = this.buildTreeRows(this.cloneRows(rows));
    const flattened = this.flattenVisibleRows();
    this.allRows = previous;
    return flattened;
  }

  private renderTreeNode(data?: DashboardTreeRow): string {
    if (!data) {
      return '';
    }
    const indent = data.depth * 18;
    const tone = data.side === 'Actif' ? 'asset' : 'liability';
    const toggle = data.can_expand ? (data.expanded ? '▾' : '▸') : '•';
    return `
      <div class="dashboard-tree-node tone-${tone}" style="padding-left:${indent}px">
        <span class="dashboard-tree-toggle">${toggle}</span>
        <div>
          <strong>${data.node_label}</strong>
          <span>${data.is_group ? data.node_path.join(' / ') : data.hierarchy.slice(0, -1).join(' / ')}</span>
        </div>
      </div>
    `;
  }

  private buildTreeRows(rows: LiquidityDashboardRow[]): DashboardTreeRow[] {
    const nodeMap = new Map<string, DashboardTreeRow>();
    const childMap = new Map<string, string[]>();

    for (const row of rows) {
      row.hierarchy.forEach((label, index) => {
        const path = row.hierarchy.slice(0, index + 1);
        const key = path.join('|');
        const parentKey = path.slice(0, -1).join('|');
        const isLeaf = index === row.hierarchy.length - 1;

        if (!nodeMap.has(key)) {
          nodeMap.set(key, {
            row_id: isLeaf ? row.row_id : `${key}-group`,
            hierarchy: path,
            side: row.side,
            level_1: path[1] ?? '',
            level_2: path[2] ?? '',
            level_3: path[3] ?? '',
            depth: index,
            balance_0d: 0,
            assets: 0,
            inflows: 0,
            outflows: 0,
            hqla: 0,
            lcr: 0,
            node_key: key,
            node_label: label,
            node_path: path,
            can_expand: false,
            expanded: index === 0,
            is_group: !isLeaf,
          });
        }

        const current = nodeMap.get(key)!;
        current.balance_0d += row.balance_0d;
        current.assets += row.assets;
        current.inflows += row.inflows;
        current.outflows += row.outflows;
        current.hqla += row.hqla;
        current.lcr += row.lcr;

        if (parentKey) {
          const siblings = childMap.get(parentKey) ?? [];
          if (!siblings.includes(key)) {
            siblings.push(key);
            childMap.set(parentKey, siblings);
          }
        }
      });
    }

    for (const [key, node] of nodeMap.entries()) {
      const children = childMap.get(key) ?? [];
      node.can_expand = children.length > 0;
      node.expanded = this.expandedNodes.has(key) || node.depth === 0;
      if (node.can_expand && node.depth === 0) {
        this.expandedNodes.add(key);
      }
      if (node.lcr > 0 && node.is_group) {
        const leafCount = rows.filter((row) => row.hierarchy.slice(0, node.node_path.length).join('|') === key).length;
        node.lcr = leafCount ? node.lcr / leafCount : node.lcr;
      }
    }

    return [...nodeMap.values()].sort((left, right) => left.node_key.localeCompare(right.node_key));
  }

  private flattenVisibleRows(): DashboardTreeRow[] {
    const byParent = new Map<string, DashboardTreeRow[]>();
    const roots: DashboardTreeRow[] = [];

    for (const row of this.allRows) {
      const parentKey = row.node_path.slice(0, -1).join('|');
      if (!parentKey) {
        roots.push(row);
        continue;
      }
      const siblings = byParent.get(parentKey) ?? [];
      siblings.push(row);
      byParent.set(parentKey, siblings);
    }

    const flatten = (rows: DashboardTreeRow[]): DashboardTreeRow[] =>
      rows.flatMap((row) => {
        const output = [{ ...row, expanded: this.expandedNodes.has(row.node_key) || row.depth === 0 }];
        if (row.can_expand && (this.expandedNodes.has(row.node_key) || row.depth === 0)) {
          output.push(...flatten((byParent.get(row.node_key) ?? []).sort((a, b) => a.node_key.localeCompare(b.node_key))));
        }
        return output;
      });

    return flatten(roots.sort((a, b) => a.node_key.localeCompare(b.node_key)));
  }

  private fitColumns(gridApi: GridApi<DashboardTreeRow> | undefined, rows: DashboardTreeRow[]): void {
    if (!gridApi || !rows.length) {
      return;
    }
    gridApi.sizeColumnsToFit();
  }

  private getFallbackDashboard(): LiquidityDashboardResponse {
    return (
      DASHBOARD_FALLBACKS[`${this.selectedDate}|${this.selectedVersion}|${this.selectedBusinessLine}`] ??
      DASHBOARD_FALLBACKS['2026-05-11|REGULATORY|Fixed Income']
    );
  }

  private deriveBooksFromRows(rows: LiquidityDashboardRow[]): string[] {
    return [...new Set(rows.map((row) => row.level_1).filter(Boolean))];
  }

  private cloneRows(rows: LiquidityDashboardRow[]): LiquidityDashboardRow[] {
    return rows.map((row) => ({ ...row, hierarchy: [...row.hierarchy] }));
  }

  private formatTimestamp(value: string | null): string {
    if (!value) {
      return 'Pending';
    }
    return value.replace('T', ' ').replace('Z', '');
  }

  private currencyFormatter(params: ValueFormatterParams<DashboardTreeRow>): string {
    return this.formatAmount(Number(params.value ?? 0));
  }

  private percentFormatter(params: ValueFormatterParams<DashboardTreeRow>): string {
    return this.formatPercent(Number(params.value ?? 0));
  }

  private syncDatePickerState(): void {
    const dates = this.asOfDates.map((value) => this.toDate(value)).filter((value): value is Date => value instanceof Date);
    this.minDate = dates[dates.length - 1] ?? null;
    this.maxDate = dates[0] ?? null;
    const allowedTimes = new Set(dates.map((value) => value.setHours(0, 0, 0, 0)));
    const disabled: Date[] = [];

    if (this.minDate && this.maxDate) {
      const cursor = new Date(this.minDate);
      while (cursor <= this.maxDate) {
        const candidate = new Date(cursor);
        if (!allowedTimes.has(candidate.setHours(0, 0, 0, 0))) {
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
}
