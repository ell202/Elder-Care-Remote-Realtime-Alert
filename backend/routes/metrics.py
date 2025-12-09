
from flask import Blueprint, request, jsonify
from app import db
from models.health_metrics import HealthMetric
from datetime import datetime
from sqlalchemy import and_
from routes.auth import auth_status

metrics_bp = Blueprint('metrics', __name__)

# Decorator for routes that require authentication
def token_required(f):
    def decorated(*args, **kwargs):
        response = auth_status()
        if response[1] != 200:
            return response
        return f(*args, **kwargs)
    decorated.__name__ = f.__name__
    return decorated

@metrics_bp.route('', methods=['POST'])
@token_required
def save_metrics():
    data = request.get_json()
    
    if not data or 'metrics' not in data:
        return jsonify({'error': 'No metrics provided'}), 400
    
    try:
        user_id = request.user.id  # Set by token_required decorator
        metrics = []
        
        for metric_data in data['metrics']:
            if not all(k in metric_data for k in ('type', 'value', 'timestamp')):
                return jsonify({'error': 'Invalid metric data'}), 400
            
            # Convert timestamp to datetime
            timestamp = datetime.fromtimestamp(metric_data['timestamp']) if isinstance(metric_data['timestamp'], (int, float)) else datetime.fromisoformat(metric_data['timestamp'])
            
            metric = HealthMetric(
                user_id=user_id,
                type=metric_data['type'],
                value=float(metric_data['value']),
                timestamp=timestamp
            )
            metrics.append(metric)
        
        db.session.add_all(metrics)
        db.session.commit()
        
        return jsonify({'message': f'Saved {len(metrics)} metrics'}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@metrics_bp.route('', methods=['GET'])
@token_required
def get_all_metrics():
    try:
        user_id = request.user.id
        metrics = HealthMetric.query.filter_by(user_id=user_id).all()
        return jsonify([metric.to_dict() for metric in metrics]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@metrics_bp.route('/<string:metric_type>', methods=['GET'])
@token_required
def get_metrics_by_type(metric_type):
    if metric_type not in ('heart_rate', 'steps', 'temperature'):
        return jsonify({'error': 'Invalid metric type'}), 400
    
    try:
        user_id = request.user.id
        metrics = HealthMetric.query.filter_by(
            user_id=user_id, 
            type=metric_type
        ).order_by(HealthMetric.timestamp).all()
        
        return jsonify([metric.to_dict() for metric in metrics]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@metrics_bp.route('/<string:metric_type>/<string:start_date>/<string:end_date>', methods=['GET'])
@token_required
def get_metrics_by_type_and_date(metric_type, start_date, end_date):
    if metric_type not in ('heart_rate', 'steps', 'temperature'):
        return jsonify({'error': 'Invalid metric type'}), 400
    
    try:
        user_id = request.user.id
        
        # Parse dates
        start = datetime.strptime(start_date, '%Y-%m-%d')
        end = datetime.strptime(end_date, '%Y-%m-%d')
        end = end.replace(hour=23, minute=59, second=59)
        
        metrics = HealthMetric.query.filter(
            and_(
                HealthMetric.user_id == user_id,
                HealthMetric.type == metric_type,
                HealthMetric.timestamp >= start,
                HealthMetric.timestamp <= end
            )
        ).order_by(HealthMetric.timestamp).all()
        
        return jsonify([metric.to_dict() for metric in metrics]), 200
    except ValueError:
        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500
