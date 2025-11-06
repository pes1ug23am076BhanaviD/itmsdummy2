from flask import Flask
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

def create_app(test_config=None):
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_mapping(
        SECRET_KEY='dev', 
        SQLALCHEMY_DATABASE_URI='sqlite:///asset_management.db',
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
    )
    if test_config is not None:
        app.config.from_mapping(test_config)
    db.init_app(app)

    @app.cli.command('init-db')
    def init_db_command():
        with app.app_context():
            from . import models 
            db.create_all()
            print('Database initialized (Tables created).')

    from . import models
    from .routes import asset_bp
    app.register_blueprint(asset_bp)
    return app
