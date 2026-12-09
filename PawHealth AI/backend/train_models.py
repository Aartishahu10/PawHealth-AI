from app.ml.symptom_predictor import MODEL_PATH, train_and_save_model

if __name__ == "__main__":
    model = train_and_save_model()
    print(f"Trained symptom disease classifier with {len(model.classes_)} classes -> {MODEL_PATH}")
