import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Tag } from 'primeng/tag';

import { DealExtractionItem, DealExtractionJob, VersionStatus } from '../models/limon.models';
import { LimonApiService } from '../services/limon-api.service';

const DEAL_EXTRACTION_FALLBACKS: Record<string, DealExtractionItem[]> = {
  '2026-05-11|REGULATORY|Equity': [
    {
      extract_id: 'equity_positions_full',
      dataset_name: 'Equity Positions Full',
      category: 'Positions',
      description: 'Complete Equity front-office and treasury positions enriched with desk, product, collateral, and liquidity flags.',
      source_table: 'vertica.liquidity_equity_positions',
      row_count: 238420,
      column_count: 72,
      estimated_size_mb: 186.4,
      freshness_timestamp: '2026-05-11T07:18:00Z',
    },
  ],
  '2026-05-11|REGULATORY|Fixed Income': [
    {
      extract_id: 'fi_positions_full',
      dataset_name: 'Fixed Income Positions Full',
      category: 'Positions',
      description: 'Large-scale FI positions export including inventory, repo, and funding attributes for desk-level analysis.',
      source_table: 'vertica.liquidity_fi_positions',
      row_count: 284210,
      column_count: 74,
      estimated_size_mb: 223.1,
      freshness_timestamp: '2026-05-11T07:19:00Z',
    },
  ],
};

@Component({
  selector: 'app-deal-extractor-page',
  standalone: true,
  imports: [CommonModule, FormsModule, Button, DatePicker, Tag],
  template: `
    <section class="run-page">
      <section class="run-header">
        <div>
          <p>Deal Extractor</p>
          <h2>Large-scale Vertica exports</h2>
          <span class="run-header-subtitle">Choose the date, versioning, and business line, then stream large CSV extracts without loading them into the browser.</span>
        </div>

        <div class="run-header-meta">
          <span class="badge">{{ selectedDate || 'No date selected' }}</span>
          <p-tag [value]="selectedBusinessLineLabel" severity="secondary"></p-tag>
        </div>
      </section>

      <section class="dashboard-panel run-toolbar-panel">
        <div class="run-toolbar">
          <div class="run-toolbar-group">
            <div class="field run-date-field">
              <label for="extractor-date">As-of date</label>
              <p-datepicker
                inputId="extractor-date"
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
              <label for="extractor-version">Versioning timestamp</label>
              <select id="extractor-version" [(ngModel)]="selectedVersion" (ngModelChange)="loadExtractions()">
                @for (version of availableVersions; track version.version_name) {
                  <option [ngValue]="version.version_name">{{ versionTimestampLabel(version) }}</option>
                }
              </select>
            </div>

            <div class="field run-date-field">
              <label for="extractor-business-line">Business line</label>
              <select id="extractor-business-line" [(ngModel)]="selectedBusinessLine" (ngModelChange)="loadExtractions()">
                @for (businessLine of businessLineOptions; track businessLine.value) {
                  <option [ngValue]="businessLine.value">{{ businessLine.label }}</option>
                }
              </select>
            </div>
          </div>

          <div class="run-toolbar-group run-toolbar-stats">
            <div class="run-stat">
              <strong>{{ extractionItems.length }}</strong>
              <span>datasets</span>
            </div>
            <div class="run-stat">
              <strong>{{ totalRowsLabel }}</strong>
              <span>rows</span>
            </div>
            <div class="run-stat">
              <strong>{{ totalSizeLabel }}</strong>
              <span>estimated</span>
            </div>
          </div>
        </div>
      </section>

      <section class="dashboard-panel extractor-guidance-panel">
        <div class="dashboard-panel-head">
          <div>
            <p class="mini-eyebrow">Download model</p>
            <h3>Optimised for very large extracts</h3>
          </div>
        </div>

        <div class="extractor-guidance-grid">
          <div class="extractor-guidance-card">
            <strong>Streamed CSV delivery</strong>
            <span>The backend streams rows directly, so the browser never tries to render the full dataset.</span>
          </div>
          <div class="extractor-guidance-card">
            <strong>Metadata first</strong>
            <span>Users can compare row counts, columns, freshness, and file size before downloading.</span>
          </div>
          <div class="extractor-guidance-card">
            <strong>One dataset per file</strong>
            <span>Each extract remains focused and usable in Excel, Python, or downstream controls.</span>
          </div>
        </div>
      </section>

      @if (extractionItems.length) {
        <section class="extractor-card-grid">
          @for (item of extractionItems; track item.extract_id) {
            <article class="dashboard-panel extractor-card">
              <div class="extractor-card-head">
                <div>
                  <p class="mini-eyebrow">{{ item.category }}</p>
                  <h3>{{ item.dataset_name }}</h3>
                </div>
                <p-tag [value]="formatSize(item.estimated_size_mb)" severity="contrast"></p-tag>
              </div>

              <p class="extractor-card-description">{{ item.description }}</p>

              <div class="extractor-metrics">
                <div class="extractor-metric">
                  <strong>{{ formatCount(item.row_count) }}</strong>
                  <span>rows</span>
                </div>
                <div class="extractor-metric">
                  <strong>{{ item.column_count }}</strong>
                  <span>columns</span>
                </div>
                <div class="extractor-metric">
                  <strong>{{ formatTimestamp(item.freshness_timestamp) }}</strong>
                  <span>freshness</span>
                </div>
              </div>

              <div class="input-path-card extractor-path-card">
                <span>Vertica source</span>
                <code>{{ item.source_table }}</code>
              </div>

              @if (latestJobForExtract(item.extract_id); as job) {
                <div class="extractor-job-inline">
                  <p-tag
                    [value]="job.status + ' · ' + job.progress_percent + '%'"
                    [severity]="jobSeverity(job)"
                  ></p-tag>
                  <span>Created {{ formatTimestamp(job.created_at) }}</span>
                </div>
              }

              <div class="extractor-card-actions">
                @if (latestJobForExtract(item.extract_id); as job) {
                  @if (job.status === 'ready') {
                    <p-button
                      label="Download prepared CSV"
                      icon="pi pi-download"
                      (onClick)="downloadPreparedJob(job)"
                    ></p-button>
                  } @else {
                    <p-button
                      label="Preparing export"
                      icon="pi pi-spin pi-spinner"
                      severity="secondary"
                      [disabled]="true"
                    ></p-button>
                  }
                } @else {
                  <p-button
                    label="Prepare export"
                    icon="pi pi-cloud-download"
                    (onClick)="prepareExtract(item)"
                  ></p-button>
                }
              </div>
            </article>
          }
        </section>

        @if (jobs.length) {
          <section class="dashboard-panel extractor-jobs-panel">
            <div class="dashboard-panel-head">
              <div>
                <p class="mini-eyebrow">Export jobs</p>
                <h3>Background preparation status</h3>
              </div>
            </div>

            <div class="extractor-job-list">
              @for (job of jobs; track job.job_id) {
                <div class="extractor-job-row">
                  <div class="extractor-job-copy">
                    <strong>{{ job.dataset_name }}</strong>
                    <span>{{ job.job_id }} · {{ formatTimestamp(job.created_at) }}</span>
                  </div>

                  <div class="extractor-job-meta">
                    <p-tag [value]="job.status + ' · ' + job.progress_percent + '%'" [severity]="jobSeverity(job)"></p-tag>
                    @if (job.status === 'ready') {
                      <p-button
                        label="Download"
                        icon="pi pi-download"
                        size="small"
                        (onClick)="downloadPreparedJob(job)"
                      ></p-button>
                    }
                  </div>
                </div>
              }
            </div>
          </section>
        }
      } @else {
        <div class="dashboard-panel run-empty-state">{{ emptyMessage }}</div>
      }
    </section>
  `,
})
export class DealExtractorPageComponent implements OnInit {
  private readonly api = inject(LimonApiService);
  private pollHandle: ReturnType<typeof window.setInterval> | null = null;

  readonly businessLineOptions = [
    { label: 'Equity', value: 'Equity' },
    { label: 'FI', value: 'Fixed Income' },
  ];

  asOfDates: string[] = ['2026-05-11', '2026-05-10', '2026-05-09'];
  availableVersions: VersionStatus[] = [];
  extractionItems: DealExtractionItem[] = [];
  jobs: DealExtractionJob[] = [];
  selectedDate = '2026-05-11';
  selectedDateValue: Date | null = new Date('2026-05-11T00:00:00');
  selectedVersion = 'REGULATORY';
  selectedBusinessLine = 'Fixed Income';
  minDate: Date | null = new Date('2026-05-09T00:00:00');
  maxDate: Date | null = new Date('2026-05-11T00:00:00');
  disabledDates: Date[] = [];
  emptyMessage = 'No Vertica extracts are available for the selected date, versioning timestamp, and business line.';

  get selectedBusinessLineLabel(): string {
    return this.businessLineOptions.find((item) => item.value === this.selectedBusinessLine)?.label ?? this.selectedBusinessLine;
  }

  get totalRowsLabel(): string {
    return this.formatCount(this.extractionItems.reduce((sum, item) => sum + item.row_count, 0));
  }

  get totalSizeLabel(): string {
    return this.formatSize(this.extractionItems.reduce((sum, item) => sum + item.estimated_size_mb, 0));
  }

  ngOnInit(): void {
    this.syncDatePickerState();
    this.loadDates();
    this.loadVersions();
    this.loadExtractions();
    this.startPolling();
  }

  ngOnDestroy(): void {
    if (this.pollHandle) {
      window.clearInterval(this.pollHandle);
      this.pollHandle = null;
    }
  }

  onDateSelected(value: Date | null): void {
    if (!value) {
      return;
    }
    this.selectedDate = this.toIsoDate(value);
    this.loadVersions();
    this.loadExtractions();
  }

  loadExtractions(): void {
    const fallback = this.getFallbackExtractions();
    this.extractionItems = fallback;
    this.loadJobs();

    if (!this.selectedDate || !this.selectedVersion || !this.selectedBusinessLine) {
      return;
    }

    this.api.getDealExtractions(this.selectedDate, this.selectedVersion, this.selectedBusinessLine).subscribe({
      next: (response) => {
        this.extractionItems = response.items.length ? response.items : fallback;
        this.loadJobs();
      },
      error: () => {
        // Keep fallback extraction list when the mock API is unavailable.
      },
    });
  }

  prepareExtract(item: DealExtractionItem): void {
    this.api
      .createDealExtractionJob({
        as_of_date: this.selectedDate,
        version_name: this.selectedVersion,
        business_line: this.selectedBusinessLine,
        extract_id: item.extract_id,
      })
      .subscribe({
        next: (response) => {
          this.jobs = [response.job, ...this.jobs.filter((job) => job.job_id !== response.job.job_id)];
        },
      });
  }

  downloadPreparedJob(job: DealExtractionJob): void {
    const url = this.api.buildDealExtractionJobDownloadUrl(job.job_id);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.rel = 'noopener';
    anchor.click();
  }

  latestJobForExtract(extractId: string): DealExtractionJob | undefined {
    return this.jobs.find((job) => job.extract_id === extractId);
  }

  hasPendingJobs(): boolean {
    return this.jobs.some((job) => job.status === 'queued' || job.status === 'preparing');
  }

  jobSeverity(job: DealExtractionJob): 'secondary' | 'warn' | 'success' | 'danger' {
    switch (job.status) {
      case 'queued':
        return 'secondary';
      case 'preparing':
        return 'warn';
      case 'ready':
        return 'success';
      case 'failed':
        return 'danger';
    }
  }

  formatCount(value: number): string {
    return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  }

  formatSize(value: number): string {
    return `${value.toFixed(1)} MB`;
  }

  formatTimestamp(value: string): string {
    return value.replace('T', ' ').replace('Z', '');
  }

  versionTimestampLabel(version: VersionStatus): string {
    const stamp = version.finished_at ?? version.started_at ?? `${version.as_of_date}T00:00:00Z`;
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
        this.loadExtractions();
      },
      error: () => {
        // Keep fallback version list.
      },
    });
  }

  private getFallbackExtractions(): DealExtractionItem[] {
    return DEAL_EXTRACTION_FALLBACKS[`${this.selectedDate}|${this.selectedVersion}|${this.selectedBusinessLine}`] ?? [];
  }

  private loadJobs(): void {
    if (!this.selectedDate || !this.selectedVersion || !this.selectedBusinessLine) {
      this.jobs = [];
      return;
    }

    this.api.getDealExtractionJobs(this.selectedDate, this.selectedVersion, this.selectedBusinessLine).subscribe({
      next: (response) => {
        this.jobs = response.items;
      },
      error: () => {
        // Keep current job list if the mock API is unavailable.
      },
    });
  }

  private startPolling(): void {
    this.pollHandle = window.setInterval(() => {
      if (this.hasPendingJobs()) {
        this.loadJobs();
      }
    }, 2500);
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
}
