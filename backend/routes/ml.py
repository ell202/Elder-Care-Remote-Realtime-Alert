
from flask import Blueprint, request, jsonify
from app import db
from models.health_metrics import RiskAssessment
from services.ml_service import MLService
from datetime import datetime
from sqlalchemy import and_
from routes.metrics import token_required

ml_bp = Blueprint('ml', __name__)

@ml_bp.route('/predict', methods=['POST'])
@token_required
def predict_risk():
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    # Extract health metrics
    heart_rate = data.get('heart_rate')
    temperature = data.get('temperature')
    steps = data.get('steps', 0)
    
    if heart_rate is None or temperature is None:
        return jsonify({'error': 'Heart rate and temperature are required'}), 400
    
    try:
        # Get prediction from ML service
        risk_level, message, specific_risks = MLService.predict_risk(heart_rate, temperature, steps)
        
        # Save prediction to database
        user_id = request.user.id
        risk_assessment = RiskAssessment(
            user_id=user_id,
            risk_level=risk_level,
            message=message,
            heart_rate=heart_rate,
            temperature=temperature,
            steps=steps,
            arrhythmia_risk=specific_risks.get('arrhythmia'),
            fever_risk=specific_risks.get('fever'),
            inactivity_risk=specific_risks.get('inactivity')
        )
        
        db.session.add(risk_assessment)
        db.session.commit()
        
        return jsonify({
            'risk_level': risk_level,
            'message': message,
            'specific_risks': specific_risks,
            'timestamp': datetime.utcnow().isoformat()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@ml_bp.route('/risks', methods=['GET'])
@token_required
def get_all_risks():
    try:
        user_id = request.user.id
        risks = RiskAssessment.query.filter_by(user_id=user_id).order_by(RiskAssessment.timestamp.desc()).all()
        return jsonify([risk.to_dict() for risk in risks]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@ml_bp.route('/risks/<string:start_date>/<string:end_date>', methods=['GET'])
@token_required
def get_risks_by_date_range(start_date, end_date):
    try:
        user_id = request.user.id
        
        # Parse dates
        start = datetime.strptime(start_date, '%Y-%m-%d')
        end = datetime.strptime(end_date, '%Y-%m-%d')
        end = end.replace(hour=23, minute=59, second=59)
        
        risks = RiskAssessment.query.filter(
            and_(
                RiskAssessment.user_id == user_id,
                RiskAssessment.timestamp >= start,
                RiskAssessment.timestamp <= end
            )
        ).order_by(RiskAssessment.timestamp.desc()).all()
        
        return jsonify([risk.to_dict() for risk in risks]), 200
    except ValueError:
        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@ml_bp.route('/evaluate', methods=['GET'])
@token_required
def evaluate_model():
    """Evaluate model performance"""
    try:
        metrics = MLService.evaluate_model_performance()
        return jsonify(metrics), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
