import os
import json
import random
import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.naive_bayes import GaussianNB
from sklearn.svm import SVC
from sklearn.metrics import roc_curve
from sklearn.preprocessing import label_binarize

# Define paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
MAPPING_FILE = os.path.join(DATA_DIR, "symptom_disease_map.json")
MODEL_DIR = os.path.join(DATA_DIR, "models")
METRICS_FILE = os.path.join(DATA_DIR, "model_metrics.json")

FALLBACK_MAPPING = {
  'Common Cold': ['Runny nose', 'Congestion', 'Cough', 'Sore throat', 'Sneezing', 'Fatigue', 'Body aches'],
  'Influenza (Flu)': ['Fever', 'Cough', 'Sore throat', 'Muscle aches', 'Fatigue', 'Chills', 'Body aches', 'Sweating', 'Headache'],
  'Pneumonia': ['Fever', 'Cough', 'Shortness of breath', 'Fatigue', 'Chest tightness', 'Chills'],
  'Covid-19': ['Fever', 'Cough', 'Shortness of breath', 'Loss of taste or smell', 'Fatigue', 'Muscle aches', 'Sore throat', 'Headache'],
  'Strep Throat': ['Sore throat', 'Fever', 'Headache', 'Nausea', 'Vomiting'],
  'Migraine': ['Headache', 'Nausea', 'Vomiting', 'Blurry vision', 'Dizziness'],
  'Tension Headache': ['Headache', 'Muscle aches', 'Fatigue'],
  'Food Poisoning': ['Nausea', 'Vomiting', 'Diarrhea', 'Abdominal pain', 'Loss of appetite', 'Fever'],
  'Gastroenteritis (Stomach Flu)': ['Nausea', 'Vomiting', 'Diarrhea', 'Abdominal pain', 'Fever', 'Headache', 'Muscle aches'],
  'Urinary Tract Infection (UTI)': ['Dysuria (painful urination)', 'Urinary frequency', 'Abdominal pain', 'Fever'],
  'Asthma': ['Cough', 'Shortness of breath', 'Wheezing', 'Chest tightness'],
  'Allergic Rhinitis (Allergies)': ['Runny nose', 'Congestion', 'Sneezing', 'Itchy eyes', 'Sore throat'],
  'Diabetes (Type 2)': ['Increased thirst', 'Frequent urination (polyuria)', 'Fatigue', 'Blurry vision', 'Dizziness'],
  'Hypertension (High Blood Pressure)': ['Headache', 'Blurry vision', 'Dizziness', 'High blood pressure'],
  'Appendicitis': ['Abdominal pain', 'Nausea', 'Vomiting', 'Fever', 'Loss of appetite'],
  'Malaria': ['Fever', 'Chills', 'Sweating', 'Headache', 'Muscle aches', 'Fatigue'],
  'Dengue Fever': ['Fever', 'Joint pain', 'Headache', 'Muscle aches', 'Rash', 'Fatigue'],
  'Anemia': ['Fatigue', 'Dizziness', 'Headache', 'Shortness of breath']
}

def train_all_models():
    print("Starting ML Model training pipeline for multiple classifiers...")
    # Lock random seeds for 100% training reproducibility
    random.seed(42)
    np.random.seed(42)
    
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs(MODEL_DIR, exist_ok=True)
    
    if os.path.exists(MAPPING_FILE):
        print(f"Loading disease symptom mapping from: {MAPPING_FILE}")
        with open(MAPPING_FILE, "r") as f:
            disease_symptom_map = json.load(f)
    else:
        print("symptom_disease_map.json not found. Using built-in fallback mapping.")
        disease_symptom_map = FALLBACK_MAPPING
        with open(MAPPING_FILE, "w") as f:
            json.dump(disease_symptom_map, f, indent=2)
        
    all_symptoms = set()
    for symptoms in disease_symptom_map.values():
        all_symptoms.update(symptoms)
        
    features = sorted(list(all_symptoms))
    diseases = list(disease_symptom_map.keys())
    
    print(f"Features (Symptoms): {len(features)}")
    print(f"Targets (Diseases): {len(diseases)}")
    
    # 2. Generate Synthetic Patient Records
    num_samples = 4000
    records = []
    
    for _ in range(num_samples):
        target_disease = random.choice(diseases)
        typical_symptoms = set(disease_symptom_map[target_disease])
        
        age = random.randint(1, 90)
        gender = random.choice(["MALE", "FEMALE", "OTHER"])
        severity = random.randint(1, 10)
        duration = random.randint(1, 21)
        
        row = {
            "age": age,
            "gender_MALE": 1 if gender == "MALE" else 0,
            "gender_FEMALE": 1 if gender == "FEMALE" else 0,
            "gender_OTHER": 1 if gender == "OTHER" else 0,
            "severity": severity,
            "duration": duration
        }
        
        for symptom in features:
            if symptom in typical_symptoms:
                row[symptom] = 1 if random.random() < 0.85 else 0
            else:
                row[symptom] = 1 if random.random() < 0.05 else 0
                
        row["target_disease"] = target_disease
        records.append(row)
        
    df = pd.DataFrame(records)
    
    clinical_cols = ["age", "gender_MALE", "gender_FEMALE", "gender_OTHER", "severity", "duration"]
    feature_cols = clinical_cols + features
    
    shuffled_df = df.sample(frac=1, random_state=42).reset_index(drop=True)
    split_idx = int(len(shuffled_df) * 0.8)
    
    train_df = shuffled_df.iloc[:split_idx]
    test_df = shuffled_df.iloc[split_idx:]
    
    X_train = train_df[feature_cols]
    y_train = train_df["target_disease"]
    X_test = test_df[feature_cols]
    y_test = test_df["target_disease"]
    
    models = {
        "Random Forest": RandomForestClassifier(n_estimators=100, max_depth=12, random_state=42),
        "Decision Tree": DecisionTreeClassifier(max_depth=10, random_state=42),
        "Naive Bayes": GaussianNB(),
        "SVM": SVC(probability=True, kernel='linear', random_state=42)
    }
    
    metrics = {}
    
    for name, model in models.items():
        print(f"Training {name}...")
        model.fit(X_train, y_train)
        
        model_path = os.path.join(MODEL_DIR, f"{name.lower().replace(' ', '_')}.joblib")
        joblib.dump(model, model_path)
        
        y_pred = model.predict(X_test)
        
        # Calculate metric counts
        classes = sorted(list(set(y_test)))
        class_precisions = []
        class_recalls = []
        class_f1s = []
        
        for c in classes:
            tp = np.sum((y_test == c) & (y_pred == c))
            fp = np.sum((y_test != c) & (y_pred == c))
            fn = np.sum((y_test == c) & (y_pred != c))
            
            prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
            rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
            f1 = 2 * prec * rec / (prec + rec) if (prec + rec) > 0 else 0.0
            
            class_precisions.append(prec)
            class_recalls.append(rec)
            class_f1s.append(f1)
            
        accuracy = float(np.mean(y_test == y_pred))
        precision = float(np.mean(class_precisions))
        recall = float(np.mean(class_recalls))
        f1Score = float(np.mean(class_f1s))
        
        # Confusion Matrix
        confusion_matrix = []
        for actual_c in classes:
            row = []
            for pred_c in classes:
                count = int(np.sum((y_test == actual_c) & (y_pred == pred_c)))
                row.append(count)
            confusion_matrix.append(row)
            
        # ROC Curve (Micro-averaged FPR and TPR coordinates)
        try:
            # Binarize labels in multi-class setting
            y_test_bin = label_binarize(y_test, classes=classes)
            y_score = model.predict_proba(X_test)
            
            # Compute micro-averaged ROC curve
            fpr, tpr, _ = roc_curve(y_test_bin.ravel(), y_score.ravel())
            
            # Downsample to ~25 points for transport efficiency
            step = max(1, len(fpr) // 25)
            roc_points = []
            for i in range(0, len(fpr), step):
                roc_points.append({
                    "fpr": float(round(fpr[i], 4)),
                    "tpr": float(round(tpr[i], 4))
                })
            
            # Ensure boundaries are included
            if roc_points[0]["fpr"] != 0.0:
                roc_points.insert(0, {"fpr": 0.0, "tpr": 0.0})
            if roc_points[-1]["fpr"] != 1.0:
                roc_points.append({"fpr": 1.0, "tpr": 1.0})
        except Exception as e:
            print(f"ROC curve computation failed for {name}: {e}")
            # Mock linear ROC fallback coordinates
            roc_points = [{"fpr": 0.0, "tpr": 0.0}, {"fpr": 0.5, "tpr": 0.5}, {"fpr": 1.0, "tpr": 1.0}]
            
        metrics[name] = {
            "accuracy": round(accuracy, 4),
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1Score": round(f1Score, 4),
            "confusionMatrix": {
                "classes": classes,
                "matrix": confusion_matrix
            },
            "rocCurve": roc_points
        }
        print(f"{name} metrics - Accuracy: {accuracy:.4f}, F1-Score: {f1Score:.4f}")
        
    metadata = {
        "features": features,
        "clinical_features": clinical_cols,
        "classes": diseases,
        "metrics": metrics
    }
    
    with open(METRICS_FILE, "w") as f:
        json.dump(metadata, f, indent=2)
        
    print(f"All models trained and saved. Metrics written to {METRICS_FILE}")

if __name__ == "__main__":
    train_all_models()
