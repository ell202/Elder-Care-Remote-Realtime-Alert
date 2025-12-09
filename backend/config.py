
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    # Database
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URI', 'sqlite:///health_monitor.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # Security
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-secret-key')
    
    # API Settings
    CORS_ORIGINS = os.environ.get('CORS_ORIGINS', '*')
    
    # ML Model settings
    ML_MODEL_PATH = os.path.join(os.path.dirname(__file__), 'ml_models', 'risk_model.joblib')
