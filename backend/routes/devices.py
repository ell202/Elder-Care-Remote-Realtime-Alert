
from flask import Blueprint, request, jsonify
from app import db
from models.health_metrics import HealthMetric, DeviceInfo
from models.user import User
from utils.mi_band_utils import MiBandConnector
from datetime import datetime, timedelta
from routes.metrics import token_required
import json

devices_bp = Blueprint('devices', __name__)

@devices_bp.route('/register', methods=['POST'])
@token_required
def register_device():
    """Register a new device for the current user"""
    try:
        user_id = request.user.id
        data = request.get_json()
        
        if not data or not data.get('device_type') or not data.get('device_id'):
            return jsonify({'error': 'Missing required data'}), 400
        
        # Check if device already registered
        existing_device = DeviceInfo.query.filter_by(
            user_id=user_id, 
            device_id=data.get('device_id')
        ).first()
        
        if existing_device:
            # Update existing device
            existing_device.device_type = data.get('device_type')
            existing_device.model = data.get('model')
            existing_device.auth_token = data.get('auth_token')
            existing_device.is_active = True
            db.session.commit()
            
            return jsonify({
                'message': 'Device updated successfully',
                'device': existing_device.to_dict()
            }), 200
        
        # Create new device
        new_device = DeviceInfo(
            user_id=user_id,
            device_type=data.get('device_type'),
            model=data.get('model'),
            device_id=data.get('device_id'),
            auth_token=data.get('auth_token'),
            is_active=True
        )
        
        db.session.add(new_device)
        db.session.commit()
        
        return jsonify({
            'message': 'Device registered successfully',
            'device': new_device.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@devices_bp.route('/', methods=['GET'])
@token_required
def get_user_devices():
    """Get all devices registered for the current user"""
    try:
        user_id = request.user.id
        devices = DeviceInfo.query.filter_by(user_id=user_id).all()
        
        return jsonify([device.to_dict() for device in devices]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@devices_bp.route('/<int:device_id>', methods=['DELETE'])
@token_required
def remove_device(device_id):
    """Remove a device from the user's account"""
    try:
        user_id = request.user.id
        device = DeviceInfo.query.filter_by(id=device_id, user_id=user_id).first()
        
        if not device:
            return jsonify({'error': 'Device not found'}), 404
            
        db.session.delete(device)
        db.session.commit()
        
        return jsonify({'message': 'Device removed successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@devices_bp.route('/sync/<int:device_id>', methods=['POST'])
@token_required
def sync_device_data(device_id):
    """Sync data from the specified device"""
    try:
        user_id = request.user.id
        device = DeviceInfo.query.filter_by(id=device_id, user_id=user_id).first()
        
        if not device:
            return jsonify({'error': 'Device not found'}), 404
            
        if device.device_type != 'mi_band':
            return jsonify({'error': 'Unsupported device type'}), 400
            
        # Get sync parameters from request
        data = request.get_json() or {}
        days = data.get('days', 1)  # Default to 1 day
        
        # In production, use the real connector
        # connector = MiBandConnector()
        
        # For testing, use the simulator
        connector = MiBandConnector()
        
        # Get data for last X days
        heart_rate_data = connector.simulate_data('heart_rate', days=days)
        steps_data = connector.simulate_data('steps', days=days)
        temp_data = connector.simulate_data('temperature', days=days)
        
        # In production system:
        # heart_rate_data = connector.get_heart_rate_data(device.auth_token)
        # steps_data = connector.get_steps_data(device.auth_token)
        # temp_data = connector.get_temperature_data(device.auth_token)
        
        # Save all metrics to database
        metrics_added = 0
        for data_list in [heart_rate_data, steps_data, temp_data]:
            for item in data_list:
                metric = HealthMetric(
                    user_id=user_id,
                    type=item['type'],
                    value=item['value'],
                    timestamp=item['timestamp'],
                    source=item.get('source', 'mi_band'),
                    device_id=device.device_id
                )
                db.session.add(metric)
                metrics_added += 1
                
        # Update last sync time
        device.last_sync = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': f'Sync completed successfully. Added {metrics_added} metrics.',
            'metrics_added': metrics_added,
            'device': device.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
