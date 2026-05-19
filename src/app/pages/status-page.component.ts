import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CacibButton, CacibButtonGroup, CacibButtonGroupItem, CacibCard } from '@insidedesign/angular21';
import { forkJoin } from 'rxjs';

import { DatePicker } from 'primeng/datepicker';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';

import { VersionSignatureSummary, VersionStatus } from '../models/limon.models';
import { LimonApiService } from '../services/limon-api.service';

@Component({
  selector: 'app-status-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CacibButton,
    CacibButtonGroup,
    CacibButtonGroupItem,
    CacibCard,
    DatePicker,
    Dialog,
    InputText,
    TableModule,
  ],
  template: `
    <section class="run-page run-status-page">
      <section class="run-header">
        <div>
          <p>Run Status</p>
          <h2>Versioning control</h2>
          <span class="run-header-subtitle">Review daily runs, inspect DAG execution, and manage approvals.</span>
        </div>
      </section>

      <section class="dashboard-panel run-toolbar-panel">
        <div class="run-toolbar">
          <div class="run-toolbar-group">
            <div class="field run-date-field">
              <label for="as-of-calendar">As-of date</label>
              <div class="run-date-shell">
                <p-datepicker
                  inputId="as-of-calendar"
                  appendTo="body"
                  dateFormat="yy-mm-dd"
                  [showIcon]="true"
                  [readonlyInput]="true"
                  [minDate]="minDate"
                  [maxDate]="maxDate"
                  [disabledDates]="disabledDates"
                  [(ngModel)]="selectedDateValue"
                  (ngModelChange)="onDateChange($event)"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="run-toolbar-stats">
        <cacib-card class="run-stat-card" [hasShadow]="true">
          <div class="run-stat" slot="card-content">
            <strong>{{ statuses.length }}</strong>
            <span>versionings</span>
          </div>
        </cacib-card>
        <cacib-card class="run-stat-card" [hasShadow]="true">
          <div class="run-stat" slot="card-content">
            <strong>{{ signedCount }}</strong>
            <span>signed</span>
          </div>
        </cacib-card>
        <cacib-card class="run-stat-card" [hasShadow]="true">
          <div class="run-stat" slot="card-content">
            <strong>{{ runningCount }}</strong>
            <span>running</span>
          </div>
        </cacib-card>
        <cacib-card class="run-stat-card" [hasShadow]="true">
          <div class="run-stat" slot="card-content">
            <strong>{{ failedCount }}</strong>
            <span>failed</span>
          </div>
        </cacib-card>
      </section>

      <section class="dashboard-panel run-table-panel">
        <div class="dashboard-panel-head">
          <div>
            <p class="mini-eyebrow">Operations</p>
            <div class="run-review-heading">
              <h3>Versioning review</h3>
              <span class="run-review-date">{{ selectedDate || 'No date selected' }}</span>
            </div>
          </div>
        </div>

        <div class="run-status-nav">
          <cacib-button-group>
            <cacib-button-group-item
              text="Runs"
              value="runs"
              size="small"
              [isSelected]="activeView === 'runs'"
              (buttonGroupItemClick)="setActiveView('runs')"
            ></cacib-button-group-item>
            <cacib-button-group-item
              text="Signature Summary"
              value="summary"
              size="small"
              [isSelected]="activeView === 'summary'"
              (buttonGroupItemClick)="setActiveView('summary')"
            ></cacib-button-group-item>
          </cacib-button-group>
        </div>

        @if (activeView === 'runs') {
              @if (statuses.length) {
                <p-table [value]="statuses" styleClass="run-status-table" [tableStyle]="{ 'min-width': '78rem' }">
                  <ng-template pTemplate="header">
                    <tr>
                      <th>Versioning</th>
                      <th>DAG Name</th>
                      <th>Status</th>
                      <th>Started</th>
                      <th>Finished</th>
                      <th>Signed</th>
                      <th>Signer</th>
                      <th>Team</th>
                      <th>Action</th>
                    </tr>
                  </ng-template>

                  <ng-template pTemplate="body" let-item>
                    <tr>
                      <td>
                        <div class="table-primary-cell">
                          <strong>{{ item.version_name }}</strong>
                          <span>{{ item.as_of_date }}</span>
                        </div>
                      </td>
                      <td><code>{{ item.dag_name }}</code></td>
                      <td>
                        <span class="status-chip" [ngClass]="statusChipClass(item.status)">{{ item.status }}</span>
                      </td>
                      <td>{{ formatTimestamp(item.started_at) }}</td>
                      <td>{{ formatTimestamp(item.finished_at) }}</td>
                      <td>{{ item.signed_off ? 'Yes' : 'No' }}</td>
                      <td>{{ item.signed_off_by || 'n/a' }}</td>
                      <td>{{ item.signed_off_team || 'n/a' }}</td>
                      <td>
                        <cacib-button
                          [text]="item.signed_off ? 'Unsign' : 'Sign'"
                          [appearance]="item.signed_off ? 'secondary' : undefined"
                          size="small"
                          [disabled]="!item.signed_off && item.status !== 'success'"
                          (click)="openSigningDialog(item)"
                        ></cacib-button>
                      </td>
                    </tr>
                  </ng-template>
                </p-table>
              } @else {
                <div class="empty-state run-empty-state">{{ dataMessage || 'No version runs are available for the selected as-of date.' }}</div>
              }
        } @else {
              @if (signatureSummaries.length) {
                <p-table [value]="signatureSummaries" styleClass="run-status-table" [tableStyle]="{ 'min-width': '70rem' }">
                  <ng-template pTemplate="header">
                    <tr>
                      <th>Versioning</th>
                      <th>DAG Name</th>
                      <th>Status</th>
                      <th>Signed</th>
                      <th>Signed By</th>
                      <th>Team</th>
                      <th>Signed At</th>
                    </tr>
                  </ng-template>

                  <ng-template pTemplate="body" let-item>
                    <tr>
                      <td>{{ item.version_name }}</td>
                      <td><code>{{ item.dag_name }}</code></td>
                      <td>
                        <span class="status-chip" [ngClass]="statusChipClass(item.status)">{{ item.status }}</span>
                      </td>
                      <td>{{ item.signed_off ? 'Signed' : 'Unsigned' }}</td>
                      <td>{{ item.signed_off_by || 'n/a' }}</td>
                      <td>{{ item.signed_off_team || 'n/a' }}</td>
                      <td>{{ formatTimestamp(item.signed_off_at) }}</td>
                    </tr>
                  </ng-template>
                </p-table>
              } @else {
                <div class="empty-state run-empty-state">{{ dataMessage || 'No signed versionings are available for the selected date.' }}</div>
              }
        }
      </section>
    </section>

    <p-dialog
      header="{{ pendingActionLabel }} versioning"
      [(visible)]="signingDialogVisible"
      [modal]="true"
      [style]="{ width: '32rem' }"
      [dismissableMask]="true"
    >
      @if (selectedVersioning) {
        <div class="dialog-stack">
          <div class="dialog-summary-card">
            <strong>{{ selectedVersioning.version_name }}</strong>
            <span>{{ selectedVersioning.dag_name }}</span>
            <p>Status: {{ selectedVersioning.status }}</p>
          </div>

          <div class="field">
            <label for="signer-name">Your name</label>
            <input
              pInputText
              id="signer-name"
              [(ngModel)]="signingForm.username"
              placeholder="Jane Doe"
            />
          </div>

          <div class="field">
            <label for="signer-team">Team group</label>
            <input
              pInputText
              id="signer-team"
              [(ngModel)]="signingForm.teamGroup"
              placeholder="Treasury Control"
            />
          </div>
        </div>
      }

      <ng-template pTemplate="footer">
        <cacib-button text="Cancel" appearance="secondary" (click)="closeSigningDialog()"></cacib-button>
        <cacib-button
          [text]="pendingActionLabel"
          [disabled]="!canSubmitSigning"
          (click)="submitSigningAction()"
        ></cacib-button>
      </ng-template>
    </p-dialog>
  `,
})
export class StatusPageComponent implements OnInit {
  private readonly api = inject(LimonApiService);

  asOfDates: string[] = [];
  activeView: 'runs' | 'summary' = 'runs';
  selectedDate = '';
  selectedDateValue: Date | null = null;
  minDate: Date | null = null;
  maxDate: Date | null = null;
  disabledDates: Date[] = [];
  dataMessage = '';
  statuses: VersionStatus[] = [];
  signatureSummaries: VersionSignatureSummary[] = [];

  signingDialogVisible = false;
  selectedVersioning: VersionStatus | null = null;
  signingForm = {
    username: '',
    teamGroup: '',
  };

  ngOnInit(): void {
    this.api.getAsofDates().subscribe((dates) => {
      this.asOfDates = dates;
      this.configureCalendarDates(dates);
      this.selectedDate = dates[0] ?? '';
      this.selectedDateValue = this.selectedDate ? new Date(`${this.selectedDate}T00:00:00`) : null;
      this.loadStatusData();
    });
  }

  get signedCount(): number {
    return this.statuses.filter((item) => item.signed_off).length;
  }

  get runningCount(): number {
    return this.statuses.filter((item) => item.status === 'running').length;
  }

  get failedCount(): number {
    return this.statuses.filter((item) => item.status === 'failed').length;
  }

  get pendingActionLabel(): string {
    return this.selectedVersioning?.signed_off ? 'Unsign' : 'Sign';
  }

  get canSubmitSigning(): boolean {
    return Boolean(this.signingForm.username.trim() && this.signingForm.teamGroup.trim() && this.selectedVersioning);
  }

  setActiveView(view: 'runs' | 'summary'): void {
    this.activeView = view;
  }

  onDateChange(value: Date | null): void {
    this.selectedDateValue = value;
    this.selectedDate = value ? this.toIsoDate(value) : '';
    this.loadStatusData();
  }

  loadStatusData(): void {
    if (!this.selectedDate) {
      this.statuses = [];
      this.signatureSummaries = [];
      this.dataMessage = 'Choose an available as-of date to load run data.';
      return;
    }

    if (!this.asOfDates.includes(this.selectedDate)) {
      this.statuses = [];
      this.signatureSummaries = [];
      this.dataMessage = `No mocked data is available for ${this.selectedDate}. Please choose one of the enabled as-of dates.`;
      return;
    }

    forkJoin({
      statuses: this.api.getVersionings(this.selectedDate),
      signatures: this.api.getVersioningSignatures(this.selectedDate),
    }).subscribe(({ statuses, signatures }) => {
      this.statuses = statuses.items;
      this.signatureSummaries = signatures.items.filter((item) => item.signed_off);
      this.dataMessage = statuses.items.length ? '' : `No version runs are available for ${this.selectedDate}.`;
    });
  }

  openSigningDialog(item: VersionStatus): void {
    this.selectedVersioning = item;
    this.signingForm.username = item.signed_off_by ?? '';
    this.signingForm.teamGroup = item.signed_off_team ?? '';
    this.signingDialogVisible = true;
  }

  closeSigningDialog(): void {
    this.signingDialogVisible = false;
    this.selectedVersioning = null;
  }

  submitSigningAction(): void {
    if (!this.selectedVersioning || !this.canSubmitSigning) {
      return;
    }

    this.api
      .updateSignoff(
        this.selectedVersioning.version_name,
        this.selectedVersioning.as_of_date,
        this.signingForm.username.trim(),
        this.signingForm.teamGroup.trim(),
        this.selectedVersioning.signed_off ? 'sign_off' : 'sign_on',
      )
      .subscribe(() => {
        this.closeSigningDialog();
        this.loadStatusData();
      });
  }

  tagSeverity(status: VersionStatus['status']): 'success' | 'danger' | 'warn' {
    if (status === 'success') {
      return 'success';
    }

    if (status === 'failed') {
      return 'danger';
    }

    return 'warn';
  }

  statusChipClass(status: VersionStatus['status']): string {
    if (status === 'success') {
      return 'status-chip-success';
    }

    if (status === 'failed') {
      return 'status-chip-danger';
    }

    return 'status-chip-warning';
  }

  formatTimestamp(value: string | null): string {
    return value ? value.replace('T', ' ').replace('Z', '') : 'n/a';
  }

  private toIsoDate(value: Date): string {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private configureCalendarDates(dates: string[]): void {
    if (!dates.length) {
      this.minDate = null;
      this.maxDate = null;
      this.disabledDates = [];
      return;
    }

    const parsedDates = dates
      .map((value) => new Date(`${value}T00:00:00`))
      .sort((left, right) => left.getTime() - right.getTime());

    this.minDate = parsedDates[0];
    this.maxDate = parsedDates[parsedDates.length - 1];

    const allowedDates = new Set(dates);
    const disabled: Date[] = [];
    const cursor = new Date(this.minDate);

    while (cursor <= this.maxDate) {
      const isoDate = this.toIsoDate(cursor);
      if (!allowedDates.has(isoDate)) {
        disabled.push(new Date(cursor));
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    this.disabledDates = disabled;
  }
}
