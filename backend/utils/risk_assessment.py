
# Utility functions for risk assessment

def calculate_heart_rate_risk(heart_rate):
    """
    Calculate heart rate risk level.
    
    Returns:
    - risk_level: 0 (low), 1 (moderate), or 2 (high)
    - message: A message explaining the risk
    """
    if heart_rate < 60:
        return 1, "Your heart rate is below normal range (bradycardia)"
    elif heart_rate <= 100:
        return 0, "Your heart rate is within normal range"
    elif heart_rate <= 120:
        return 1, "Your heart rate is elevated"
    else:
        return 2, "Your heart rate is very high (tachycardia)"

def calculate_temperature_risk(temperature):
    """
    Calculate body temperature risk level.
    
    Returns:
    - risk_level: 0 (low), 1 (moderate), or 2 (high)
    - message: A message explaining the risk
    """
    if temperature < 36:
        return 1, "Your body temperature is below normal (hypothermia)"
    elif temperature <= 37.5:
        return 0, "Your body temperature is within normal range"
    elif temperature <= 38:
        return 1, "You have a slight fever"
    else:
        return 2, "You have a high fever"

def calculate_steps_risk(steps):
    """
    Calculate activity level risk based on steps.
    
    Returns:
    - risk_level: 0 (low), 1 (moderate), or 2 (high)
    - message: A message explaining the risk
    """
    if steps < 1000:
        return 2, "Your activity level is very low"
    elif steps < 5000:
        return 1, "Your activity level is lower than recommended"
    elif steps < 10000:
        return 0, "Your activity level is adequate"
    else:
        return 0, "Your activity level is excellent"
