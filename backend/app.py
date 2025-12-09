
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager
from flask_cors import CORS
from flask_migrate import Migrate
from config import Config
import os

# Initialize extensions
db = SQLAlchemy()
login_manager = LoginManager()
migrate = Migrate()

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Initialize extensions with app
    db.init_app(app)
    login_manager.init_app(app)
    migrate.init_app(app, db)
    CORS(app, origins=app.config['CORS_ORIGINS'])
    
    # Import and register blueprints
    from routes.auth import auth_bp
    from routes.metrics import metrics_bp
    from routes.ml import ml_bp
    from routes.devices import devices_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(metrics_bp, url_prefix='/api/metrics')
    app.register_blueprint(ml_bp, url_prefix='/api')
    app.register_blueprint(devices_bp, url_prefix='/api/devices')
    
    # Create database tables if they don't exist
    with app.app_context():
        db.create_all()
        
        # Initialize ML model
        from services.ml_service import MLService
        MLService.initialize_model()
    
    return app

if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('PORT', 5000))
    app.run(debug=True, host='0.0.0.0', port=port)
