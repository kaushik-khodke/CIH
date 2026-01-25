import re
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier

# --- 1. MOCK TRAINING DATA ( The "Knowledge Base" ) ---
# In a real app, you would fetch thousands of records. 
# For the hackathon, we train on this logic so the model learns patterns.
# [Systolic BP, Diastolic BP, Sugar Level, Heart Rate, Age]
X_train = [
    [120, 80, 90, 72, 25],   # Healthy
    [110, 70, 85, 68, 30],   # Healthy
    [150, 95, 200, 85, 50],  # Critical (High BP + High Sugar)
    [160, 100, 180, 90, 60], # Critical (Very High BP)
    [130, 85, 140, 75, 45],  # Warning (Slightly High)
    [140, 90, 250, 80, 55],  # Critical (Diabetes Risk)
    [90, 60, 80, 65, 22]     # Low BP (Warning)
]

# 0 = Healthy, 1 = Warning, 2 = Critical
y_train = [0, 0, 2, 2, 1, 2, 1]

# Initialize and Train immediately (Lightweight for Hackathon)
rf_model = RandomForestClassifier(n_estimators=100, random_state=42)
rf_model.fit(X_train, y_train)

def parse_medical_text(text_data):
    """
    Extracts numerical vitals from unstructured text using Regex.
    Example Input: "Patient BP is 150/90 and sugar is 200mg/dl"
    """
    data = {
        'systolic': 120,  # Defaults
        'diastolic': 80,
        'sugar': 100,
        'heart_rate': 72,
        'age': 30
    }
    
    # Extract BP (e.g., "150/90" or "140 / 90")
    bp_match = re.search(r'(\d{2,3})\s*/\s*(\d{2,3})', text_data)
    if bp_match:
        data['systolic'] = int(bp_match.group(1))
        data['diastolic'] = int(bp_match.group(2))

    # Extract Sugar (e.g., "sugar 200" or "glucose level 180")
    sugar_match = re.search(r'(sugar|glucose).*?(\d{2,3})', text_data, re.IGNORECASE)
    if sugar_match:
        data['sugar'] = int(sugar_match.group(2))

    # Extract Heart Rate (e.g., "HR 80" or "pulse 100")
    hr_match = re.search(r'(hr|pulse|rate).*?(\d{2,3})', text_data, re.IGNORECASE)
    if hr_match:
        data['heart_rate'] = int(hr_match.group(2))

    # Extract Age (if mentioned)
    age_match = re.search(r'(\d{1,2})\s*years?\s*old', text_data, re.IGNORECASE)
    if age_match:
        data['age'] = int(age_match.group(1))

    return [
        data['systolic'], 
        data['diastolic'], 
        data['sugar'], 
        data['heart_rate'], 
        data['age']
    ]

def analyze_risk(text_records):
    """
    Main function called by API. 
    1. Parses text -> numbers.
    2. Predicts using Random Forest.
    """
    # Combine all records into one string for analysis
    full_text = " ".join(text_records)
    
    # 1. Parse
    features = parse_medical_text(full_text)
    
    # 2. Predict
    # Reshape because model expects a list of rows, we give it 1 row
    prediction_index = rf_model.predict([features])[0]
    
    # Map back to human readable
    status_map = {0: "Healthy", 1: "Warning", 2: "Critical"}
    risk_status = status_map[prediction_index]
    
    return {
        "risk_level": risk_status,
        "vitals_detected": {
            "bp": f"{features[0]}/{features[1]}",
            "sugar": features[2],
            "heart_rate": features[3]
        }
    }