from __future__ import annotations

from flask import Flask

from backend import AdjustmentService, create_repository, load_config

from .routes import create_blueprint


def create_app() -> Flask:
    config = load_config()
    service = AdjustmentService(create_repository(config))

    app = Flask(__name__)
    app.config["JSON_SORT_KEYS"] = False
    app.register_blueprint(create_blueprint(service), url_prefix="/api/v1")
    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8001, debug=True)
