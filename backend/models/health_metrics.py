
from datetime import datetime
from app import db

class HealthMetric(db.Model):
    __tablename__ = 'health_metrics'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    type = db.Column(db.String(20), nullable=False)  # 'heart_rate', 'steps', 'temperature'
    value = db.Column(db.Float, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    source = db.Column(db.String(50), default='manual')  # 'manual', 'mi_band', 'health_connect', etc.
    device_id = db.Column(db.String(100), nullable=True)  # Device identifier
    
    def to_dict(self):
        return {
            'id': self.id,
            'type': self.type,
            'value': self.value,
            'timestamp': self.timestamp.isoformat(),
            'source': self.source,
            'device_id': self.device_id
        }

class RiskAssessment(db.Model):
    __tablename__ = 'risk_assessments'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    risk_level = db.Column(db.String(20), nullable=False)  # 'low', 'moderate', 'high'
    message = db.Column(db.String(255), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Input metrics that led to this assessment
    heart_rate = db.Column(db.Float, nullable=True)
    temperature = db.Column(db.Float, nullable=True)
    steps = db.Column(db.Integer, nullable=True)
    
    # Risk scores for specific conditions
    arrhythmia_risk = db.Column(db.Float, nullable=True)  # Specific risk scores
    fever_risk = db.Column(db.Float, nullable=True)
    inactivity_risk = db.Column(db.Float, nullable=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'risk_level': self.risk_level,
            'message': self.message,
            'timestamp': self.timestamp.isoformat(),
            'heart_rate': self.heart_rate,
            'temperature': self.temperature,
            'steps': self.steps,
            'specific_risks': {
                'arrhythmia': self.arrhythmia_risk,
                'fever': self.fever_risk,
                'inactivity': self.inactivity_risk
            }
        }

# New model for storing device information
class DeviceInfo(db.Model):
    __tablename__ = 'device_info'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    device_type = db.Column(db.String(50), nullable=False)  # 'mi_band', 'apple_watch', etc.
    model = db.Column(db.String(100), nullable=True)
    device_id = db.Column(db.String(100), nullable=False)
    auth_token = db.Column(db.String(500), nullable=True)  # Store authentication token securely
    last_sync = db.Column(db.DateTime, nullable=True)
    is_active = db.Column(db.Boolean, default=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'device_type': self.device_type,
            'model': self.model,
            'device_id': self.device_id,
            'last_sync': self.last_sync.isoformat() if self.last_sync else None,
            'is_active': self.is_active
        }
