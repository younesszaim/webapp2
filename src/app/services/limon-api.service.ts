import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  AdjustmentContextResponse,
  AdjustmentSubmitResponse,
  AdjustmentSimulationResponse,
  AdjustmentTradeSearchResponse,
  DealExtractionJobCreateRequest,
  DealExtractionJobListResponse,
  DealExtractionJobResponse,
  DealExtractionResponse,
  InputPreviewResponse,
  LiquidityDashboardResponse,
  SignoffResponse,
  VersionSignatureSummaryResponse,
  VersionStatusResponse,
} from '../models/limon.models';

@Injectable({ providedIn: 'root' })
export class LimonApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8000/api';

  getAsofDates(): Observable<string[]> {
    return this.http.get<string[]>(`${this.baseUrl}/asof-dates`);
  }

  getVersionings(asOfDate: string): Observable<VersionStatusResponse> {
    return this.http.get<VersionStatusResponse>(`${this.baseUrl}/versionings`, {
      params: { as_of_date: asOfDate },
    });
  }

  updateSignoff(
    versionName: string,
    asOfDate: string,
    username: string,
    teamGroup: string,
    action: 'sign_on' | 'sign_off',
  ): Observable<SignoffResponse> {
    return this.http.post<SignoffResponse>(`${this.baseUrl}/versionings/${versionName}/signoff`, {
      as_of_date: asOfDate,
      username,
      team_group: teamGroup,
      action,
    });
  }

  getVersioningSignatures(asOfDate: string): Observable<VersionSignatureSummaryResponse> {
    return this.http.get<VersionSignatureSummaryResponse>(`${this.baseUrl}/versionings/signatures`, {
      params: { as_of_date: asOfDate },
    });
  }

  getInputs(asOfDate: string, versionName: string): Observable<InputPreviewResponse> {
    return this.http.get<InputPreviewResponse>(`${this.baseUrl}/inputs`, {
      params: { as_of_date: asOfDate, version_name: versionName },
    });
  }

  getAdjustments(asOfDate: string, versionName: string, businessLine: string): Observable<AdjustmentContextResponse> {
    return this.http.get<AdjustmentContextResponse>(`${this.baseUrl}/adjustments`, {
      params: { as_of_date: asOfDate, version_name: versionName, business_line: businessLine },
    });
  }

  searchAdjustmentTrades(
    asOfDate: string,
    versionName: string,
    businessLine: string,
    query: string,
  ): Observable<AdjustmentTradeSearchResponse> {
    return this.http.get<AdjustmentTradeSearchResponse>(`${this.baseUrl}/adjustments/trades`, {
      params: {
        as_of_date: asOfDate,
        version_name: versionName,
        business_line: businessLine,
        query,
      },
    });
  }

  simulateAdjustments(payload: AdjustmentContextResponse): Observable<AdjustmentSimulationResponse> {
    return this.http.post<AdjustmentSimulationResponse>(`${this.baseUrl}/adjustments/simulate`, payload);
  }

  submitAdjustments(payload: AdjustmentContextResponse): Observable<AdjustmentSubmitResponse> {
    return this.http.post<AdjustmentSubmitResponse>(`${this.baseUrl}/adjustments/submit`, payload);
  }

  getDealExtractions(asOfDate: string, versionName: string, businessLine: string): Observable<DealExtractionResponse> {
    return this.http.get<DealExtractionResponse>(`${this.baseUrl}/deal-extractor`, {
      params: { as_of_date: asOfDate, version_name: versionName, business_line: businessLine },
    });
  }

  buildDealExtractionDownloadUrl(asOfDate: string, versionName: string, businessLine: string, extractId: string): string {
    const params = new URLSearchParams({
      as_of_date: asOfDate,
      version_name: versionName,
      business_line: businessLine,
    });
    return `${this.baseUrl}/deal-extractor/${extractId}/download?${params.toString()}`;
  }

  createDealExtractionJob(request: DealExtractionJobCreateRequest): Observable<DealExtractionJobResponse> {
    return this.http.post<DealExtractionJobResponse>(`${this.baseUrl}/deal-extractor/jobs`, request);
  }

  getDealExtractionJobs(asOfDate: string, versionName: string, businessLine: string): Observable<DealExtractionJobListResponse> {
    return this.http.get<DealExtractionJobListResponse>(`${this.baseUrl}/deal-extractor/jobs`, {
      params: { as_of_date: asOfDate, version_name: versionName, business_line: businessLine },
    });
  }

  buildDealExtractionJobDownloadUrl(jobId: string): string {
    return `${this.baseUrl}/deal-extractor/jobs/${jobId}/download`;
  }

  buildDownloadUrl(asOfDate: string, versionName: string, tableName: string): string {
    const params = new URLSearchParams({
      as_of_date: asOfDate,
      version_name: versionName,
    });
    return `${this.baseUrl}/inputs/${tableName}/download?${params.toString()}`;
  }

  getDashboard(asOfDate: string, versionName: string, businessLine: string): Observable<LiquidityDashboardResponse> {
    return this.http.get<LiquidityDashboardResponse>(`${this.baseUrl}/dashboard`, {
      params: {
        as_of_date: asOfDate,
        version_name: versionName,
        business_line: businessLine,
      },
    });
  }
}
