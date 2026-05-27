# Streamlit Adjustment Preview

This folder contains a standalone Streamlit prototype of the `Adjust` workspace from Limon.

## What it includes

- context selection for:
  - as-of date
  - versioning timestamp
  - business line
- booked trade search and selection
- fictional trade creation
- editable adjustment basket
- simulation step with:
  - original report on the left
  - adjusted report on the right
  - delta summary cards

## Run locally

From `northstar-analytics`:

```bash
cd /Users/zaimyouness/fastapi_webapp/angular_powerbi_webapp/northstar-analytics/streamlit_adjustment_preview
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
streamlit run app.py
```

This prototype is self-contained and uses seeded mock data so you can review the workflow without the Angular app.
