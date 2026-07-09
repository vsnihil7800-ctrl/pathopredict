import os
import json
import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

# Define paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
MODEL_DIR = os.path.join(DATA_DIR, "models")
METRICS_FILE = os.path.join(DATA_DIR, "model_metrics.json")
MAPPING_FILE = os.path.join(DATA_DIR, "symptom_disease_map.json")

app = FastAPI(title="AI Disease Prediction Advanced ML Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables for models and metadata
loaded_models = {}
features = []
clinical_features = []
classes = []
metrics_metadata = {}

def load_all_resources():
    global loaded_models, features, clinical_features, classes, metrics_metadata
    if not os.path.exists(METRICS_FILE):
        print(f"WARNING: Metrics metadata not found at {METRICS_FILE}. Run train.py first.")
        return
        
    try:
        with open(METRICS_FILE, "r") as f:
            metadata = json.load(f)
        features = metadata["features"]
        clinical_features = metadata["clinical_features"]
        classes = metadata["classes"]
        metrics_metadata = metadata["metrics"]
        
        # Load all joblib models
        for model_name in ["Random Forest", "Decision Tree", "Naive Bayes", "SVM"]:
            filename = f"{model_name.lower().replace(' ', '_')}.joblib"
            model_path = os.path.join(MODEL_DIR, filename)
            if os.path.exists(model_path):
                loaded_models[model_name] = joblib.load(model_path)
                print(f"Loaded model: {model_name}")
            else:
                print(f"Model file not found: {model_path}")
    except Exception as e:
        print(f"Error loading ML resources: {e}")

@app.on_event("startup")
def startup_event():
    load_all_resources()

class PredictRequest(BaseModel):
    symptoms: List[str]
    age: int = Field(..., ge=1, le=120)
    gender: str = Field(..., pattern="^(MALE|FEMALE|OTHER)$")
    severity: int = Field(..., ge=1, le=10)
    duration: int = Field(..., ge=1, le=365)
    model_name: Optional[str] = "Random Forest"

class PredictionResultItem(BaseModel):
    disease: str
    probability: float

class XaiItem(BaseModel):
    symptom: str
    contribution: float

class PredictResponse(BaseModel):
    results: List[PredictionResultItem]
    explanation: List[XaiItem]
    model_used: str

class RetrainRequest(BaseModel):
    mapping: Dict[str, List[str]]
    details: Dict[str, Any]

def construct_vector(symptom_list: List[str], age: int, gender: str, severity: int, duration: int) -> List[Any]:
    input_symptoms_lower = {s.strip().lower() for s in symptom_list}
    
    vec = [
        age,
        1 if gender == "MALE" else 0,
        1 if gender == "FEMALE" else 0,
        1 if gender == "OTHER" else 0,
        severity,
        duration
    ]
    
    for f in features:
        val = 1 if f.lower() in input_symptoms_lower else 0
        vec.append(val)
        
    return vec

@app.post("/predict", response_model=PredictResponse)
def predict(request: PredictRequest):
    global loaded_models, features, classes
    
    selected_model_name = request.model_name
    if selected_model_name not in loaded_models:
        if loaded_models:
            selected_model_name = list(loaded_models.keys())[0]
        else:
            raise HTTPException(status_code=503, detail="No models loaded. Retrain models.")
            
    clf = loaded_models[selected_model_name]
    
    input_vector = construct_vector(request.symptoms, request.age, request.gender, request.severity, request.duration)
    probabilities = clf.predict_proba([input_vector])[0]
    
    prediction_pairs = list(zip(clf.classes_, probabilities))
    prediction_pairs.sort(key=lambda x: x[1], reverse=True)
    
    top_results = [
        PredictionResultItem(disease=d, probability=float(round(p, 4)))
        for d, p in prediction_pairs[:5]
    ]
    
    top_disease = top_results[0].disease
    top_probability = top_results[0].probability
    
    explanation = []
    active_symptoms = [s for s in request.symptoms if s.strip().lower() in [f.lower() for f in features]]
    
    if active_symptoms and len(top_results) > 0 and top_probability > 0.05:
        contributions = {}
        for sym in active_symptoms:
            perturbed_symptoms = [s for s in request.symptoms if s.lower() != sym.lower()]
            perturbed_vector = construct_vector(perturbed_symptoms, request.age, request.gender, request.severity, request.duration)
            perturbed_probs = clf.predict_proba([perturbed_vector])[0]
            
            top_disease_idx = list(clf.classes_).index(top_disease)
            perturbed_prob_top_disease = perturbed_probs[top_disease_idx]
            
            drop = max(0.0, top_probability - perturbed_prob_top_disease)
            if drop > 0.001:
                contributions[sym] = drop
                
        total_drop = sum(contributions.values())
        if total_drop > 0:
            for sym, drop in contributions.items():
                weight = round((drop / total_drop) * 100, 1)
                explanation.append(XaiItem(symptom=sym, contribution=weight))
            explanation.sort(key=lambda x: x.contribution, reverse=True)
            
    if not explanation and active_symptoms:
        eq_weight = round(100 / len(active_symptoms), 1)
        explanation = [XaiItem(symptom=s, contribution=eq_weight) for s in active_symptoms]

    return PredictResponse(
        results=top_results,
        explanation=explanation,
        model_used=selected_model_name
    )

@app.get("/metrics")
def get_metrics():
    global metrics_metadata
    if not metrics_metadata:
        raise HTTPException(status_code=404, detail="No model metrics available. Please train models.")
    return metrics_metadata

@app.post("/retrain")
def retrain_models(request: RetrainRequest):
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        
        # Write fresh database configurations to local JSON files
        with open(MAPPING_FILE, "w") as f:
            json.dump(request.mapping, f, indent=2)
            
        details_file = os.path.join(DATA_DIR, "disease_details.json")
        with open(details_file, "w") as f:
            json.dump(request.details, f, indent=2)

        # Import and execute model retraining synchronously
        from train import train_all_models
        train_all_models()
        
        # Reload models into active service memory
        load_all_resources()
        
        # Read new metrics to return
        with open(METRICS_FILE, "r") as f:
            metadata = json.load(f)
            
        return {
            "message": "All models successfully retrained and reloaded.",
            "metrics": metadata["metrics"]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Retraining pipeline failed: {str(e)}")

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "loaded_models": list(loaded_models.keys()),
        "features_count": len(features)
    }
