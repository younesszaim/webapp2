# Northstar Analytics Local Setup

This folder is intended to be self-contained.

## Frontend

```bash
cd /Users/zaimyouness/fastapi_webapp/angular_powerbi_webapp/northstar-analytics
npm start
```

## Mock API

Create a local virtual environment in this folder:

```bash
cd /Users/zaimyouness/fastapi_webapp/angular_powerbi_webapp/northstar-analytics
python3 -m venv .venv
.venv/bin/pip install -r mock_api/requirements.txt
```

Start the API:

```bash
cd /Users/zaimyouness/fastapi_webapp/angular_powerbi_webapp/northstar-analytics
./scripts/start-mock-api.sh
```

The Angular app expects the mock API at:

`http://localhost:8000/api`

