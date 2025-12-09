
from flask import Blueprint, request, jsonify
from flask_login import login_user, logout_user, login_required, current_user
from app import db
from models.user import User
import jwt
import datetime
import json
import requests

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Email and password are required'}), 400
    
    # Check if user already exists
    user = User.query.filter_by(email=data['email']).first()
    if user:
        return jsonify({'error': 'Email already registered'}), 400
    
    # Create new user
    new_user = User(email=data['email'], name=data.get('name'))
    new_user.set_password(data['password'])
    
    db.session.add(new_user)
    db.session.commit()
    
    # Generate JWT token
    token = generate_token(new_user.id)
    
    return jsonify({
        'user': new_user.to_dict(),
        'token': token
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Email and password are required'}), 400
    
    # Find user by email
    user = User.query.filter_by(email=data['email']).first()
    
    # Check password
    if not user or not user.check_password(data['password']):
        return jsonify({'error': 'Invalid email or password'}), 401
    
    # Log in user and generate token
    login_user(user)
    token = generate_token(user.id)
    
    return jsonify({
        'user': user.to_dict(),
        'token': token
    }), 200

@auth_bp.route('/google-login', methods=['POST'])
def google_login():
    data = request.get_json()
    
    if not data or not data.get('token'):
        return jsonify({'error': 'Google token is required'}), 400
    
    # Verify Google token
    try:
        # Make request to Google to verify token
        google_response = requests.get(
            f"https://oauth2.googleapis.com/tokeninfo?id_token={data.get('token')}"
        )
        
        if google_response.status_code != 200:
            return jsonify({'error': 'Invalid Google token'}), 401
            
        google_data = google_response.json()
        
        # Get user email from Google response
        email = google_data.get('email')
        if not email:
            return jsonify({'error': 'Email not found in Google account'}), 400
            
        # Check if user exists
        user = User.query.filter_by(email=email).first()
        
        if not user:
            # Create new user if not exists
            user = User(
                email=email,
                name=google_data.get('name'),
                google_id=google_data.get('sub'),
                profile_picture=google_data.get('picture')
            )
            # Set a random password for Google users
            import secrets
            random_password = secrets.token_hex(16)
            user.set_password(random_password)
            
            db.session.add(user)
            db.session.commit()
        
        # Log in user and generate token
        login_user(user)
        token = generate_token(user.id)
        
        return jsonify({
            'user': user.to_dict(),
            'token': token
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Google authentication error: {str(e)}'}), 500

@auth_bp.route('/logout', methods=['POST'])
def logout():
    logout_user()
    return jsonify({'message': 'Logged out successfully'}), 200

@auth_bp.route('/status', methods=['GET'])
def auth_status():
    # Check if token is in header
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith('Bearer '):
        return jsonify({'error': 'Unauthorized'}), 401
    
    token = auth_header.split(' ')[1]
    
    try:
        # Verify token
        from flask import current_app
        payload = jwt.decode(token, current_app.config['SECRET_KEY'], algorithms=['HS256'])
        user_id = payload['sub']
        
        # Get user from database
        user = User.query.get(user_id)
        if not user:
            return jsonify({'error': 'User not found'}), 401
        
        return jsonify({'user': user.to_dict()}), 200
    except jwt.ExpiredSignatureError:
        return jsonify({'error': 'Token has expired'}), 401
    except jwt.InvalidTokenError:
        return jsonify({'error': 'Invalid token'}), 401

def generate_token(user_id):
    from flask import current_app
    
    payload = {
        'sub': user_id,
        'iat': datetime.datetime.utcnow(),
        'exp': datetime.datetime.utcnow() + datetime.timedelta(days=1)
    }
    
    return jwt.encode(payload, current_app.config['SECRET_KEY'], algorithm='HS256')
