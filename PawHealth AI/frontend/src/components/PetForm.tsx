import { useState } from "react";
import type { FormEvent } from "react";
import type { PetInput } from "../types/pet";

interface PetFormProps {
  initialValues?: PetInput;
  submitLabel: string;
  onSubmit: (values: PetInput) => void;
  onCancel: () => void;
}

const emptyValues: PetInput = { name: "", species: "Dog", breed: "", gender: "Female", dateOfBirth: "", age: 0, weight: 0, color: "", notes: "", photo: "🐾" };

function PetForm({ initialValues = emptyValues, submitLabel, onSubmit, onCancel }: PetFormProps) {
  const [values, setValues] = useState<PetInput>(initialValues);

  function updateField(field: keyof PetInput, value: string | number) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(values);
  }

  return (
    <form className="pet-form" onSubmit={handleSubmit}>
      <div className="photo-upload-field"><span className="form-photo-preview">{values.photo || "🐾"}</span><div><strong>Pet photo</strong><p>Choose a friendly emoji for this mock profile.</p><div className="photo-options">{["🐶", "🐱", "🐰", "🐾"].map((photo) => <button type="button" className={values.photo === photo ? "selected" : ""} key={photo} onClick={() => updateField("photo", photo)}>{photo}</button>)}</div></div></div>
      <div className="pet-form-grid">
        <label>Pet name<input required value={values.name} onChange={(event) => updateField("name", event.target.value)} placeholder="e.g. Buddy" /></label>
        <label>Species<select value={values.species} onChange={(event) => updateField("species", event.target.value)}><option>Dog</option><option>Cat</option><option>Rabbit</option><option>Other</option></select></label>
        <label>Breed<input required value={values.breed} onChange={(event) => updateField("breed", event.target.value)} placeholder="e.g. Golden Retriever" /></label>
        <label>Gender<select value={values.gender} onChange={(event) => updateField("gender", event.target.value as PetInput["gender"])}><option>Female</option><option>Male</option></select></label>
        <label>Date of birth<input type="date" value={values.dateOfBirth} onChange={(event) => updateField("dateOfBirth", event.target.value)} /></label>
        <label>Age (years)<input type="number" min="0" step="1" value={values.age || ""} onChange={(event) => updateField("age", Number(event.target.value))} placeholder="e.g. 4" /></label>
        <label>Weight (kg)<input type="number" min="0" step="0.1" value={values.weight || ""} onChange={(event) => updateField("weight", Number(event.target.value))} placeholder="e.g. 12.5" /></label>
        <label>Color<input value={values.color} onChange={(event) => updateField("color", event.target.value)} placeholder="e.g. Golden" /></label>
      </div>
      <label>Notes<textarea rows={4} value={values.notes} onChange={(event) => updateField("notes", event.target.value)} placeholder="Add any helpful details about your pet" /></label>
      <div className="pet-form-actions"><button type="button" className="quiet-button" onClick={onCancel}>Cancel</button><button type="submit" className="green-button">{submitLabel}</button></div>
    </form>
  );
}

export default PetForm;