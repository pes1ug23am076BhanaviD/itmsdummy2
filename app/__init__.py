# app/__init__.py - Complete Content
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
import logging

db = SQLAlchemy()

def create_app(test_config=None):
    """
    Application factory function. Creates and configures the Flask app.
    """
    app = Flask(__name__, instance_relative_config=True)

    # Set up basic logging (needed for scheduler output)
    logging.basicConfig(level=logging.INFO)
    
    # Default configuration
    app.config.from_mapping(
        SECRET_KEY='dev', 
        SQLALCHEMY_DATABASE_URI='sqlite:///asset_management.db',
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
    )

    if test_config is not None:
        app.config.from_mapping(test_config)

    # Initialize extensions
    db.init_app(app)

    # --- Start Scheduler (Crucial for Story 2.3) ---
    from .scheduler import start_scheduler
    start_scheduler(app)
    # ---------------------------------------------

    # CLI command for database initialization
    @app.cli.command('init-db')
    def init_db_command():
        """Creates database tables if they don't exist."""
        with app.app_context():
            from . import models 
            db.create_all()
            print('Database initialized (Tables created).')

    # Import models and register routes
    from . import models  # noqa: F401
    from .routes import asset_bp
    app.register_blueprint(asset_bp)

    return app