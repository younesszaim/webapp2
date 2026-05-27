# Flask + Vertica Adjustment API

This document defines the recommended backend contract for the `Liquidity Dashboard` and `Adjust` workflow when moving from local mock data to:

- `Flask` as the API layer
- `Vertica` as the source database

The goal is to keep the adjustment preview fast while preserving a path to official recalculation after submission.

## Core Principle

Do not recompute the full balance sheet from raw Vertica trades on every user action.

Use a two-layer model:

1. `Base report`
   - pre-aggregated balance sheet for a given:
     - `as_of_date`
     - `version_name`
     - `business_line`
2. `Adjustment delta`
   - booked trade corrections or fictional trades applied on top of the base report for preview

That means:

- `preview` is fast
- `trade search` stays narrow and targeted
- `submit` can trigger an optional official recomputation in the background

---

## Recommended Flow

1. User opens the liquidity dashboard.
2. Flask loads the base report for:
   - `as_of_date`
   - `version_name`
   - `business_line`
3. User opens the adjustment workspace.
4. User searches booked trades from Vertica or adds fictional trades.
5. User clicks `Preview`.
6. Flask applies the adjustment basket to the base report in memory and returns:
   - preview summary
   - adjusted balance sheet
7. User clicks `Submit adjusted report`.
8. Flask stores the adjustment batch.
9. Optional but recommended:
   - a background job recomputes the official adjusted report from Vertica
10. Dashboard refreshes on the new adjusted scenario/report.

---

## API Design

Use `/api/v1` as the prefix.

### 1. Get dashboard context

`GET /api/v1/liquidity/context`

Purpose:
- load available dates, versions, and business lines

Query params:
- `as_of_date` optional

Response:

```json
{
  "available_as_of_dates": ["2026-05-11", "2026-05-10", "2026-05-09"],
  "versions": [
    {
      "version_id": "reg_2026-05-11_142718",
      "version_name": "REGULATORY",
      "version_timestamp": "2026-05-11T14:27:18Z",
      "status": "success"
    }
  ],
  "business_lines": ["Equity", "Fixed Income"]
}
```

### 2. Get base liquidity dashboard

`GET /api/v1/liquidity/report`

Query params:
- `as_of_date`
- `version_id`
- `business_line`
- `view` optional
  - `original`
  - `adjusted`
- `scenario_id` optional

Response:

```json
{
  "query": {
    "as_of_date": "2026-05-11",
    "version_id": "reg_2026-05-11_142718",
    "business_line": "Fixed Income",
    "view": "original",
    "scenario_id": null
  },
  "rows": [
    {
      "row_id": "fi-a-1",
      "hierarchy": ["Actif", "Bond Inventory", "Sovereigns", "Level 1 HQLA"],
      "side": "Actif",
      "level_1": "Bond Inventory",
      "level_2": "Sovereigns",
      "level_3": "Level 1 HQLA",
      "depth": 3,
      "balance_0d": 124800000,
      "assets": 124800000,
      "inflows": 18500000,
      "outflows": 0,
      "hqla": 118000000,
      "lcr": 148.1
    }
  ],
  "summary": {
    "balance_0d": 87200000,
    "assets": 218300000,
    "inflows": 37100000,
    "outflows": 44500000,
    "hqla": 159800000,
    "lcr": 135.7
  }
}
```

### 3. Search trades for adjustment

`GET /api/v1/adjustments/trades/search`

Query params:
- `as_of_date`
- `version_id`
- `business_line`
- `query`
- `limit` default `25`
- `offset` default `0`

Response:

```json
{
  "query_context": {
    "as_of_date": "2026-05-11",
    "version_id": "reg_2026-05-11_142718",
    "business_line": "Fixed Income",
    "query": "repo"
  },
  "total": 2,
  "items": [
    {
      "trade_id": "FI-TRD-2288",
      "book": "Secured Funding",
      "instrument_type": "Repo Funding",
      "side": "Passif",
      "amount": -9800000,
      "lcr": 0,
      "hqla_level": "0-30D",
      "counterparty": "Street Counterparty"
    }
  ]
}
```

Notes:
- return only lightweight search results
- do not return full raw trade payloads unless the UI explicitly needs them

### 4. Load draft adjustment context

`GET /api/v1/adjustments/context`

Query params:
- `as_of_date`
- `version_id`
- `business_line`

Response:

```json
{
  "request": {
    "as_of_date": "2026-05-11",
    "version_id": "reg_2026-05-11_142718",
    "business_line": "Fixed Income"
  },
  "available_books": [
    "Bond Inventory",
    "Secured Funding",
    "Loans and Receivables"
  ],
  "draft_adjustments": [],
  "base_balance_sheet": []
}
```

This is optional if the front-end already loaded the base report separately.

### 5. Preview adjustments

`POST /api/v1/adjustments/preview`

Request:

```json
{
  "as_of_date": "2026-05-11",
  "version_id": "reg_2026-05-11_142718",
  "business_line": "Fixed Income",
  "draft_adjustments": [
    {
      "adjustment_id": "adj-1",
      "adjustment_type": "update_amount",
      "trade_id": "FI-TRD-2288",
      "book": "Secured Funding",
      "instrument_type": "Repo Funding",
      "side": "Passif",
      "amount_delta": -3500000,
      "lcr_override": null,
      "hqla_level": "0-30D",
      "comment": "Correct funding amount",
      "status": "draft"
    },
    {
      "adjustment_id": "adj-2",
      "adjustment_type": "fictional_trade",
      "trade_id": "MANUAL",
      "book": "Treasury Buffer",
      "instrument_type": "Manual Liquidity Buffer",
      "side": "Actif",
      "amount_delta": 5000000,
      "lcr_override": 125,
      "hqla_level": "Level 1 HQLA",
      "comment": "Front office booking missing",
      "status": "draft"
    }
  ]
}
```

Response:

```json
{
  "request": {
    "as_of_date": "2026-05-11",
    "version_id": "reg_2026-05-11_142718",
    "business_line": "Fixed Income"
  },
  "adjustments": [],
  "summary": {
    "base_balance_0d": 87200000,
    "adjusted_balance_0d": 88700000,
    "base_hqla": 159800000,
    "adjusted_hqla": 164050000,
    "base_lcr": 135.7,
    "adjusted_lcr": 139.2
  },
  "simulated_balance_sheet": []
}
```

Important:
- this should usually be computed from:
  - cached base report
  - plus in-memory delta application
- not by rereading every underlying raw trade from Vertica

### 6. Submit adjustments

`POST /api/v1/adjustments/submit`

Request:
- same payload as preview
- plus submit metadata

```json
{
  "as_of_date": "2026-05-11",
  "version_id": "reg_2026-05-11_142718",
  "business_line": "Fixed Income",
  "submitter_name": "Jane Doe",
  "submitter_email": "jane.doe@cacib.com",
  "submitter_group": "Treasury Control",
  "draft_adjustments": []
}
```

Response:

```json
{
  "submission_id": "subm_20260511_0001",
  "scenario_id": "scn_20260511_0001",
  "submitted_at": "2026-05-26T10:12:44Z",
  "adjustment_count": 2,
  "status": "submitted",
  "recompute_status": "queued"
}
```

### 7. Get scenario status

`GET /api/v1/adjustments/scenarios/<scenario_id>`

Response:

```json
{
  "scenario_id": "scn_20260511_0001",
  "status": "ready",
  "as_of_date": "2026-05-11",
  "version_id": "reg_2026-05-11_142718",
  "business_line": "Fixed Income",
  "submitted_by": "Jane Doe",
  "submitted_group": "Treasury Control",
  "submitted_at": "2026-05-26T10:12:44Z"
}
```

---

## Data Model

### 1. Base report table

Recommended table:
- `liquidity_report_snapshot`

Columns:
- `as_of_date`
- `version_id`
- `version_name`
- `version_timestamp`
- `business_line`
- `row_id`
- `side`
- `level_1`
- `level_2`
- `level_3`
- `depth`
- `balance_0d`
- `assets`
- `inflows`
- `outflows`
- `hqla`
- `lcr`
- `created_at`

This should be the main source for dashboard loading and preview base state.

### 2. Trade search view

Recommended view:
- `vw_liquidity_adjustment_trade_search`

Columns:
- `as_of_date`
- `version_id`
- `business_line`
- `trade_id`
- `book`
- `instrument_type`
- `side`
- `amount`
- `lcr`
- `hqla_level`
- `counterparty`

This should be indexed or optimized for:
- `trade_id`
- `book`
- `instrument_type`
- `counterparty`

### 3. Adjustment submission header

Recommended table:
- `liquidity_adjustment_submission`

Columns:
- `submission_id`
- `scenario_id`
- `as_of_date`
- `version_id`
- `business_line`
- `submitter_name`
- `submitter_email`
- `submitter_group`
- `status`
- `recompute_status`
- `submitted_at`

### 4. Adjustment lines

Recommended table:
- `liquidity_adjustment_line`

Columns:
- `submission_id`
- `adjustment_id`
- `adjustment_type`
- `trade_id`
- `book`
- `instrument_type`
- `side`
- `amount_delta`
- `lcr_override`
- `hqla_level`
- `comment`
- `status`

### 5. Published adjusted report

Recommended table:
- `liquidity_report_adjusted_snapshot`

Columns:
- same shape as `liquidity_report_snapshot`
- plus `scenario_id`

This lets the dashboard load a fully published adjusted report without replaying every adjustment every time.

---

## Performance Strategy

### For dashboard load

Use:
- pre-aggregated snapshot table
- optional Redis or in-process cache keyed by:
  - `as_of_date`
  - `version_id`
  - `business_line`
  - `view`
  - `scenario_id`

Target:
- `200ms` to `800ms`

### For trade search

Use:
- Vertica search view
- strict `LIMIT`
- indexed search predicates
- debounce in UI

Target:
- `150ms` to `600ms`

### For preview

Use:
- base report from cache or snapshot table
- apply adjustments in Python memory

Avoid:
- querying every raw trade again
- recalculating all business logic from scratch for every click

Target:
- `100ms` to `500ms` for normal baskets

### For submit

Use:
- synchronous write for submission and lines
- asynchronous official recomputation job

Target:
- `150ms` to `400ms` immediate response
- recomputation can complete later

---

## Recommended Flask Service Layout

```text
backend_flask/
  app.py
  routes/
    liquidity.py
    adjustments.py
  services/
    liquidity_report_service.py
    trade_search_service.py
    adjustment_preview_service.py
    adjustment_submission_service.py
  repositories/
    vertica_liquidity_repository.py
    vertica_trade_repository.py
    adjustment_repository.py
  models/
    dto.py
    schemas.py
  jobs/
    recompute_adjusted_report.py
```

### Suggested responsibilities

- `liquidity_report_service`
  - load original or adjusted report
- `trade_search_service`
  - search trades from Vertica
- `adjustment_preview_service`
  - apply delta logic to base report
- `adjustment_submission_service`
  - persist submission
  - trigger recompute job

---

## Preview Calculation Strategy

The preview engine should:

1. load base snapshot rows
2. index them by:
   - `side`
   - `book`
   - `instrument_type`
   - `hqla_level`
3. apply each adjustment:
   - update an existing row if a match exists
   - add a new row if it is a fictional trade
4. recalculate summary totals
5. return:
   - original summary
   - adjusted summary
   - adjusted rows

This is exactly the part that should stay outside Vertica for speed.

Use Vertica for:
- retrieving the source report
- retrieving the trade candidates
- persisting the submission

Use Python in Flask for:
- preview transformation

---

## When Full Recomputation Is Needed

Run a full recomputation after submit if:

- official LCR logic is much more complex than the preview logic
- multiple dependent derived datasets must be updated
- downstream consumers need a fully auditable adjusted snapshot

In that case:

1. preview stays fast with Python delta logic
2. submit persists the request
3. a job rebuilds the official adjusted report
4. the dashboard later loads from `liquidity_report_adjusted_snapshot`

This hybrid pattern is usually the safest production choice.

---

## Risks To Avoid

- recomputing the whole balance sheet from raw Vertica trades on every preview
- returning huge trade payloads to the UI
- mixing preview state with published state
- storing only the final adjusted snapshot without the submitted lines
- not versioning the adjusted scenario separately

---

## Recommendation For Limon

Use this production pattern:

1. `GET liquidity/report` from pre-aggregated snapshot
2. `GET adjustments/trades/search` from a narrow Vertica search view
3. `POST adjustments/preview` using Flask in-memory delta logic
4. `POST adjustments/submit` storing a submission + lines
5. background recomputation to create the official adjusted snapshot
6. dashboard reload on `scenario_id`

That gives:

- fast UX
- controlled DB load
- clean audit trail
- publishable adjusted reports

