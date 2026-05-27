# Streamlit Adjustment Mockup

This is a separate Streamlit mockup for the Limon adjustment journey.

It is independent from:

- [streamlit_adjustment_preview](/Users/zaimyouness/fastapi_webapp/angular_powerbi_webapp/northstar-analytics/streamlit_adjustment_preview)

## Purpose

Use this mockup to explore a second UX direction without changing the first Streamlit prototype.

It now includes a real Flask backend with:

- `mock` mode
- `vertica` mode

So later you can switch from seeded data to the real database mostly by editing configuration instead of rewriting the UI.

## Files

- `app.py`
- `api_client.py`
- `config.toml`
- `backend/config.py`
- `backend/repository.py`
- `backend/service.py`
- `flask_backend/app.py`
- `flask_backend/routes.py`

## Backend switch

Default:

- `mode = "mock"` in `config.toml`

To use Vertica later:

1. set `mode = "vertica"` in `config.toml`
2. fill the `vertica` connection block
3. adapt the SQL in the `queries` section if your real schema names differ

You can also override config with environment variables:

- `LIMON_BACKEND_MODE`
- `VERTICA_HOST`
- `VERTICA_PORT`
- `VERTICA_USER`
- `VERTICA_PASSWORD`
- `VERTICA_DATABASE`

## Run locally

Start the Flask backend first:

```bash
cd /Users/zaimyouness/fastapi_webapp/angular_powerbi_webapp/northstar-analytics/streamlit_adjustment_mockup
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m flask_backend.app
```

Then in a second terminal run Streamlit:

```bash
cd /Users/zaimyouness/fastapi_webapp/angular_powerbi_webapp/northstar-analytics/streamlit_adjustment_mockup
source .venv/bin/activate
streamlit run app.py
```
