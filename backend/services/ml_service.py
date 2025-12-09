
import joblib
import os
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from flask import current_app
import pandas as pd
from datetime import datetime, timedelta

class MLService:
    model = None
    
    @classmethod
    def initialize_model(cls):
        """Initialize or train the ML model."""
        model_path = current_app.config['ML_MODEL_PATH']
        
        # Check if model exists
        if os.path.exists(model_path):
            cls.model = joblib.load(model_path)
        else:
            # Train a simple model if one doesn't exist
            cls._train_model(model_path)
    
    @classmethod
    def _train_model(cls, model_path):
        """Train a model for health risk prediction with specific risk factors."""
        # Ensure directory exists
        os.makedirs(os.path.dirname(model_path), exist_ok=True)
        
        # Create a model with more specific risks
        model = RandomForestClassifier(n_estimators=100, random_state=42)
        
        # Generate synthetic training data
        X = []
        y = []
        
        # Generate data for low risk (0)
        for _ in range(100):
            heart_rate = np.random.normal(75, 10)  # Normal heart rate
            temperature = np.random.normal(36.6, 0.3)  # Normal temperature
            steps = np.random.randint(5000, 15000)  # Normal steps
            X.append([heart_rate, temperature, steps])
            y.append(0)  # Low risk
        
        # Generate data for moderate risk (1)
        for _ in range(50):
            heart_rate = np.random.normal(100, 10)  # Elevated heart rate
            temperature = np.random.normal(37.5, 0.3)  # Slightly elevated temperature
            steps = np.random.randint(1000, 5000)  # Low steps
            X.append([heart_rate, temperature, steps])
            y.append(1)  # Moderate risk
        
        # Generate data for high risk (2)
        for _ in range(50):
            heart_rate = np.random.normal(120, 10)  # High heart rate
            temperature = np.random.normal(38.5, 0.3)  # Fever
            steps = np.random.randint(0, 1000)  # Very low steps
            X.append([heart_rate, temperature, steps])
            y.append(2)  # High risk
        
        # Train the model
        model.fit(X, y)
        
        # Save the trained model
        joblib.dump(model, model_path)
        cls.model = model
        
        # Also train specific risk models
        cls._train_specific_risk_models(model_path)
    
    @classmethod
    def _train_specific_risk_models(cls, base_model_path):
        """Train models for specific health risks"""
        # Directory for specific models
        model_dir = os.path.dirname(base_model_path)
        
        # 1. Arrhythmia Risk Model (based primarily on heart rate)
        arrhythmia_model = RandomForestClassifier(n_estimators=50, random_state=42)
        X_arr = []
        y_arr = []
        
        # Normal heart rate patterns
        for _ in range(100):
            # Features: average HR, HR variability, max HR, min HR
            avg_hr = np.random.normal(75, 8)
            hr_var = np.random.normal(5, 2)
            max_hr = avg_hr + hr_var * np.random.uniform(1, 2)
            min_hr = avg_hr - hr_var * np.random.uniform(1, 2)
            X_arr.append([avg_hr, hr_var, max_hr, min_hr])
            y_arr.append(0)  # Normal
            
        # Potential arrhythmia patterns
        for _ in range(50):
            # Higher variability and abnormal patterns
            avg_hr = np.random.normal(85, 15)
            hr_var = np.random.normal(15, 5)
            max_hr = avg_hr + hr_var * np.random.uniform(2, 4)
            min_hr = avg_hr - hr_var * np.random.uniform(0.5, 2)  # Asymmetric pattern
            X_arr.append([avg_hr, hr_var, max_hr, min_hr])
            y_arr.append(1)  # Potential arrhythmia
            
        arrhythmia_model.fit(X_arr, y_arr)
        joblib.dump(arrhythmia_model, os.path.join(model_dir, 'arrhythmia_risk_model.joblib'))
        
        # 2. Fever Risk Model
        fever_model = RandomForestClassifier(n_estimators=30, random_state=42)
        X_fever = []
        y_fever = []
        
        # Normal temperature patterns
        for _ in range(100):
            base_temp = np.random.normal(36.6, 0.3)
            temp_var = np.random.normal(0.2, 0.1)
            max_temp = base_temp + temp_var
            X_fever.append([base_temp, max_temp, temp_var])
            y_fever.append(0)  # Normal
            
        # Elevated temperature patterns (potential fever)
        for _ in range(50):
            base_temp = np.random.normal(37.8, 0.5)
            temp_var = np.random.normal(0.4, 0.2)
            max_temp = base_temp + temp_var
            X_fever.append([base_temp, max_temp, temp_var])
            y_fever.append(1)  # Potential fever
            
        fever_model.fit(X_fever, y_fever)
        joblib.dump(fever_model, os.path.join(model_dir, 'fever_risk_model.joblib'))
        
        # 3. Inactivity Risk Model
        inactivity_model = RandomForestClassifier(n_estimators=40, random_state=42)
        X_inact = []
        y_inact = []
        
        # Normal activity patterns
        for _ in range(100):
            daily_steps = np.random.normal(8000, 2000)
            days_active = np.random.randint(5, 8)  # days active per week
            max_inactive_hours = np.random.normal(3, 1)
            X_inact.append([daily_steps, days_active, max_inactive_hours])
            y_inact.append(0)  # Normal
            
        # Low activity patterns
        for _ in range(50):
            daily_steps = np.random.normal(2000, 1000)
            days_active = np.random.randint(0, 3)  # days active per week
            max_inactive_hours = np.random.normal(8, 2)
            X_inact.append([daily_steps, days_active, max_inactive_hours])
            y_inact.append(1)  # Potential inactivity risk
            
        inactivity_model.fit(X_inact, y_inact)
        joblib.dump(inactivity_model, os.path.join(model_dir, 'inactivity_risk_model.joblib'))
    
    @classmethod
    def _load_specific_risk_models(cls):
        """Load the specific risk models"""
        model_dir = os.path.dirname(current_app.config['ML_MODEL_PATH'])
        
        models = {
            'arrhythmia': None,
            'fever': None,
            'inactivity': None
        }
        
        try:
            models['arrhythmia'] = joblib.load(os.path.join(model_dir, 'arrhythmia_risk_model.joblib'))
        except:
            pass
            
        try:
            models['fever'] = joblib.load(os.path.join(model_dir, 'fever_risk_model.joblib'))
        except:
            pass
            
        try:
            models['inactivity'] = joblib.load(os.path.join(model_dir, 'inactivity_risk_model.joblib'))
        except:
            pass
            
        return models
    
    @classmethod
    def predict_risk(cls, heart_rate, temperature, steps):
        """
        Predict health risk based on vital signs.
        
        Returns:
        - risk_level: 'low', 'moderate', or 'high'
        - message: A message explaining the risk
        - specific_risks: Dictionary of specific risk assessments
        """
        if cls.model is None:
            cls.initialize_model()
        
        # Make prediction for overall risk
        features = np.array([[heart_rate, temperature, steps]])
        prediction = cls.model.predict(features)[0]
        
        # Calculate specific risk factors
        specific_risks = cls._calculate_specific_risks(heart_rate, temperature, steps)
        
        # Map prediction to risk level and message
        if prediction == 0:
            risk_level = 'low'
            message = 'Your vital signs are within normal ranges.'
        elif prediction == 1:
            risk_level = 'moderate'
            message = 'Some of your vital signs are outside normal ranges.'
            
            # Add specific messages based on which metrics are abnormal
            if heart_rate > 100:
                message += ' Your heart rate is elevated.'
            if temperature > 37.5:
                message += ' You have a slight fever.'
            if steps < 5000:
                message += ' Your activity level is lower than recommended.'
        else:  # prediction == 2
            risk_level = 'high'
            message = 'Several vital signs are significantly outside normal ranges.'
            
            if heart_rate > 120:
                message += ' Your heart rate is very high.'
            if temperature > 38:
                message += ' You have a fever.'
            if steps < 1000:
                message += ' Your activity level is very low.'
            
            message += ' Please consider consulting a healthcare professional.'
        
        # Add specific risk information to message if significant
        for risk_type, risk_value in specific_risks.items():
            if risk_value > 0.7:  # High risk threshold
                if risk_type == 'arrhythmia':
                    message += f' Elevated risk of irregular heart rhythm detected.'
                elif risk_type == 'fever':
                    message += f' Temperature pattern indicates possible infection.'
                elif risk_type == 'inactivity':
                    message += f' Prolonged inactivity may be affecting your health.'
        
        return risk_level, message, specific_risks
    
    @classmethod
    def _calculate_specific_risks(cls, heart_rate, temperature, steps):
        """Calculate specific health risks"""
        # Try to load specific risk models
        models = cls._load_specific_risk_models()
        
        specific_risks = {
            'arrhythmia': 0.0,
            'fever': 0.0,
            'inactivity': 0.0
        }
        
        # Arrhythmia risk assessment
        if models['arrhythmia'] is not None:
            # Simple simulation of heart rate variability for demo
            hr_var = abs(np.random.normal(5, 2) if heart_rate < 90 else np.random.normal(10, 5))
            max_hr = heart_rate + hr_var * np.random.uniform(1, 2)
            min_hr = heart_rate - hr_var * np.random.uniform(1, 2)
            
            features = np.array([[heart_rate, hr_var, max_hr, min_hr]])
            arrhythmia_prediction = models['arrhythmia'].predict_proba(features)[0][1]  # Probability of class 1
            specific_risks['arrhythmia'] = float(arrhythmia_prediction)
        else:
            # Simplified logic if model isn't available
            specific_risks['arrhythmia'] = 0.1 if heart_rate < 60 else (0.7 if heart_rate > 100 else 0.2)
        
        # Fever risk assessment
        if models['fever'] is not None:
            # Simple simulation for demo
            temp_var = abs(np.random.normal(0.2, 0.1) if temperature < 37.5 else np.random.normal(0.4, 0.2))
            max_temp = temperature + temp_var
            
            features = np.array([[temperature, max_temp, temp_var]])
            fever_prediction = models['fever'].predict_proba(features)[0][1]
            specific_risks['fever'] = float(fever_prediction)
        else:
            # Simplified logic if model isn't available
            specific_risks['fever'] = 0.1 if temperature < 37 else (0.5 if temperature < 38 else 0.9)
        
        # Inactivity risk assessment
        if models['inactivity'] is not None:
            # Simple simulation for demo
            days_active = 5 if steps > 7000 else (3 if steps > 3000 else 1)
            max_inactive_hours = 4 if steps > 7000 else (8 if steps > 3000 else 12)
            
            features = np.array([[steps, days_active, max_inactive_hours]])
            inactivity_prediction = models['inactivity'].predict_proba(features)[0][1]
            specific_risks['inactivity'] = float(inactivity_prediction)
        else:
            # Simplified logic if model isn't available
            specific_risks['inactivity'] = 0.1 if steps > 7000 else (0.5 if steps > 3000 else 0.9)
        
        return specific_risks
    
    @classmethod
    def evaluate_model_performance(cls, test_data=None):
        """
        Evaluate model performance on test data or synthetic data.
        
        Returns:
        - metrics: Dictionary of performance metrics
        """
        if cls.model is None:
            cls.initialize_model()
            
        if test_data is None:
            # Generate synthetic test data
            X_test = []
            y_test = []
            
            # Generate balanced test data
            for _ in range(50):  # Low risk
                heart_rate = np.random.normal(75, 10)
                temperature = np.random.normal(36.6, 0.3)
                steps = np.random.randint(5000, 15000)
                X_test.append([heart_rate, temperature, steps])
                y_test.append(0)
                
            for _ in range(50):  # Moderate risk
                heart_rate = np.random.normal(100, 10)
                temperature = np.random.normal(37.5, 0.3)
                steps = np.random.randint(1000, 5000)
                X_test.append([heart_rate, temperature, steps])
                y_test.append(1)
                
            for _ in range(50):  # High risk
                heart_rate = np.random.normal(120, 10)
                temperature = np.random.normal(38.5, 0.3)
                steps = np.random.randint(0, 1000)
                X_test.append([heart_rate, temperature, steps])
                y_test.append(2)
                
            X_test = np.array(X_test)
            y_test = np.array(y_test)
        else:
            # Use provided test data
            X_test = test_data['X']
            y_test = test_data['y']
        
        # Make predictions
        y_pred = cls.model.predict(X_test)
        
        # Calculate metrics
        from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
        
        metrics = {
            'accuracy': float(accuracy_score(y_test, y_pred)),
            'precision': float(precision_score(y_test, y_pred, average='weighted')),
            'recall': float(recall_score(y_test, y_pred, average='weighted')),
            'f1_score': float(f1_score(y_test, y_pred, average='weighted')),
            'confusion_matrix': confusion_matrix(y_test, y_pred).tolist()
        }
        
        return metrics
