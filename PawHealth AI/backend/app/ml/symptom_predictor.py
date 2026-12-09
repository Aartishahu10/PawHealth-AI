from __future__ import annotations

from pathlib import Path
import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier

MODEL_DIR = Path(__file__).resolve().parent / "models"
MODEL_PATH = MODEL_DIR / "symptom_model.joblib"

SEVERITY_MAP = {
    "no": 0,
    "none": 0,
    "mild": 1,
    "moderate": 2,
    "severe": 3,
}

SYMPTOM_FEATURES = [
    "appetite",
    "vomiting",
    "diarrhea",
    "lethargy",
    "fever",
    "breathing",
    "skin",
    "coughing",
    "urination",
    "species_code",  # 0=Dog, 1=Cat, 2=Other
]

DISEASE_PROFILES = {
    "Healthy / Mild Observation": {
        "urgency": "Low",
        "explanation": "Symptoms appear minimal or absent. Continue normal monitoring of appetite, hydration, and activity.",
        "recommendation": "Offer fresh water, maintain regular meals, and contact your vet if new symptoms appear.",
    },
    "Gastroenteritis / Dietary Upset": {
        "urgency": "Medium",
        "explanation": "Combination of vomiting, diarrhea, or appetite loss commonly indicates gastrointestinal irritation or infection.",
        "recommendation": "Keep your pet hydrated with small amounts of water and schedule a veterinary consultation if vomiting or diarrhea persists over 24 hours.",
    },
    "Respiratory Infection (Kennel Cough / URI)": {
        "urgency": "Medium",
        "explanation": "Coughing, mild fever, or nasal/breathing irritation points toward an upper respiratory infection.",
        "recommendation": "Keep your pet resting away from other animals and book a veterinary checkup for safe respiratory care.",
    },
    "Allergic Dermatitis / Skin Inflammation": {
        "urgency": "Low",
        "explanation": "Primary skin redness, itching, or irritation with minimal systemic signs suggests an allergic or dermatologic reaction.",
        "recommendation": "Prevent scratching, avoid unprescribed human creams, and use AI Skin Analysis or consult a veterinarian.",
    },
    "Tick-Borne Fever / Systemic Infection": {
        "urgency": "High",
        "explanation": "Significant fever paired with lethargy and appetite loss can indicate a systemic infection or vector-borne illness.",
        "recommendation": "Contact your veterinarian promptly today for bloodwork and temperature evaluation.",
    },
    "Urinary Tract Infection / Blockage Risk": {
        "urgency": "High",
        "explanation": "Straining or urinary discomfort alongside lethargy or appetite changes requires prompt veterinary evaluation.",
        "recommendation": "Arrange a same-day veterinary exam, especially if your pet is unable to pass urine normally.",
    },
    "Acute Respiratory Distress": {
        "urgency": "Emergency",
        "explanation": "Moderate to severe breathing difficulty can escalate rapidly and requires immediate veterinary stabilization.",
        "recommendation": "Contact an emergency veterinary clinic immediately. Keep your pet calm, cool, and avoid exertion.",
    },
    "Severe Parvoviral / Acute Systemic Illness": {
        "urgency": "Emergency",
        "explanation": "Severe vomiting, diarrhea, fever, and lethargy together pose a high risk of rapid dehydration and shock.",
        "recommendation": "Seek emergency veterinary care right away for IV fluids and diagnostic testing.",
    },
}


def _generate_training_data(seed: int = 42) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    X_rows: list[list[int]] = []
    y_rows: list[str] = []

    # Prototypes: [appetite, vomiting, diarrhea, lethargy, fever, breathing, skin, coughing, urination, species]
    prototypes: dict[str, list[list[int]]] = {
        "Healthy / Mild Observation": [
            [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
        ],
        "Gastroenteritis / Dietary Upset": [
            [2, 2, 2, 1, 0, 0, 0, 0, 0, 0],
            [1, 2, 1, 1, 1, 0, 0, 0, 0, 1],
            [2, 1, 2, 2, 0, 0, 0, 0, 0, 0],
        ],
        "Respiratory Infection (Kennel Cough / URI)": [
            [1, 0, 0, 1, 1, 1, 0, 3, 0, 0],
            [1, 0, 0, 1, 1, 1, 0, 2, 0, 1],
            [0, 0, 0, 1, 0, 1, 0, 2, 0, 0],
        ],
        "Allergic Dermatitis / Skin Inflammation": [
            [0, 0, 0, 0, 0, 0, 3, 0, 0, 0],
            [0, 0, 0, 1, 0, 0, 2, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 2, 0, 0, 0],
        ],
        "Tick-Borne Fever / Systemic Infection": [
            [2, 0, 0, 3, 3, 0, 0, 0, 0, 0],
            [2, 1, 0, 2, 3, 0, 0, 0, 0, 0],
            [3, 0, 1, 2, 2, 0, 0, 0, 0, 1],
        ],
        "Urinary Tract Infection / Blockage Risk": [
            [1, 0, 0, 2, 1, 0, 0, 0, 3, 1],
            [2, 1, 0, 2, 1, 0, 0, 0, 2, 0],
            [1, 0, 0, 1, 0, 0, 0, 0, 3, 0],
        ],
        "Acute Respiratory Distress": [
            [2, 0, 0, 2, 1, 3, 0, 2, 0, 0],
            [1, 0, 0, 3, 0, 3, 0, 1, 0, 1],
            [2, 0, 0, 2, 2, 2, 0, 3, 0, 0],
        ],
        "Severe Parvoviral / Acute Systemic Illness": [
            [3, 3, 3, 3, 2, 0, 0, 0, 0, 0],
            [3, 3, 2, 3, 3, 0, 0, 0, 0, 0],
            [2, 3, 3, 2, 2, 0, 0, 0, 0, 1],
        ],
    }

    for label, bases in prototypes.items():
        for _ in range(45):
            base = list(bases[rng.integers(0, len(bases))])
            noisy = []
            for idx, val in enumerate(base):
                if idx == 9:
                    noisy.append(int(rng.integers(0, 2)))
                else:
                    delta = int(rng.choice([-1, 0, 0, 0, 1]))
                    noisy.append(int(np.clip(val + delta, 0, 3)))
            # Keep critical red-flag features stable for emergency classes
            if label == "Acute Respiratory Distress":
                noisy[5] = max(noisy[5], 2)
            if label == "Severe Parvoviral / Acute Systemic Illness":
                noisy[1] = max(noisy[1], 2)
                noisy[2] = max(noisy[2], 2)
            if label == "Allergic Dermatitis / Skin Inflammation":
                noisy[6] = max(noisy[6], 2)
                noisy[5] = 0
            if label == "Urinary Tract Infection / Blockage Risk":
                noisy[8] = max(noisy[8], 2)
            X_rows.append(noisy)
            y_rows.append(label)

    return np.array(X_rows, dtype=np.int32), np.array(y_rows)


def train_and_save_model() -> RandomForestClassifier:
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    X, y = _generate_training_data()
    clf = RandomForestClassifier(n_estimators=160, max_depth=10, random_state=42)
    clf.fit(X, y)
    joblib.dump(clf, MODEL_PATH)
    return clf


def load_symptom_model() -> RandomForestClassifier:
    if MODEL_PATH.exists():
        return joblib.load(MODEL_PATH)
    return train_and_save_model()


def _encode_level(val: str | int | None) -> int:
    if isinstance(val, int):
        return int(np.clip(val, 0, 3))
    if isinstance(val, str):
        return SEVERITY_MAP.get(val.strip().lower(), 0)
    return 0


def _species_code(species: str) -> int:
    s = (species or "").strip().lower()
    if "cat" in s:
        return 1
    if "dog" in s:
        return 0
    return 2


def predict_from_symptoms(symptoms: dict[str, str | int], species: str = "Dog") -> dict:
    model = load_symptom_model()
    vec = [
        _encode_level(symptoms.get("appetite")),
        _encode_level(symptoms.get("vomiting")),
        _encode_level(symptoms.get("diarrhea")),
        _encode_level(symptoms.get("lethargy")),
        _encode_level(symptoms.get("fever")),
        _encode_level(symptoms.get("breathing")),
        _encode_level(symptoms.get("skin")),
        _encode_level(symptoms.get("coughing")),
        _encode_level(symptoms.get("urination")),
        _species_code(species),
    ]
    X_in = np.array([vec], dtype=np.int32)
    probs = model.predict_proba(X_in)[0]
    classes = model.classes_

    ranked = sorted(
        zip(classes, probs),
        key=lambda item: float(item[1]),
        reverse=True,
    )
    top_diseases = [
        {"name": str(name), "confidence": max(1, int(round(float(prob) * 100)))}
        for name, prob in ranked[:3]
    ]
    predicted_disease = top_diseases[0]["name"]
    confidence = top_diseases[0]["confidence"]

    profile = DISEASE_PROFILES.get(
        predicted_disease,
        DISEASE_PROFILES["Healthy / Mild Observation"],
    )
    urgency = profile["urgency"]

    # Clinical safety override: severe breathing or multiple severe systemic flags escalate urgency
    severe_count = sum(1 for v in vec[:9] if v == 3)
    moderate_count = sum(1 for v in vec[:9] if v == 2)
    if vec[5] == 3 or (vec[5] == 2 and severe_count >= 1):
        urgency = "Emergency"
        if predicted_disease == "Healthy / Mild Observation":
            predicted_disease = "Acute Respiratory Distress"
    elif severe_count >= 2 or (severe_count == 1 and moderate_count >= 2):
        if urgency in ("Low", "Medium"):
            urgency = "High"
    elif severe_count == 1 or moderate_count >= 2:
        if urgency == "Low":
            urgency = "Medium"

    return {
        "predictedDisease": predicted_disease,
        "confidence": confidence,
        "level": urgency,
        "urgency": urgency,
        "topDiseases": top_diseases,
        "explanation": profile["explanation"],
        "action": profile["recommendation"],
        "recommendation": profile["recommendation"],
        "modelType": "RandomForestClassifier (scikit-learn)",
    }
