import { useState } from "react";
import type { FormEvent } from "react";
import type { Pet } from "../types/pet";
import type { Vaccination, VaccinationInput } from "../types/vaccination";

interface VaccinationFormProps {
  pets: Pet[];
  initialValues?: Vaccination;
  submitLabel: string;
  onSubmit: (values: VaccinationInput) => void;
  onCancel: () => void;
}

function VaccinationForm({ pets, initialValues, submitLabel, onSubmit, onCancel }: VaccinationFormProps) {
  const [petId, setPetId] = useState(initialValues?.petId ?? pets[0]?.id ?? "");
  const [vaccineName, setVaccineName] = useState(initialValues?.vaccineName ?? "Rabies");
  const [vaccinationDate, setVaccinationDate] = useState(initialValues?.vaccinationDate ?? "2026-09-25");
  const [nextDueDate, setNextDueDate] = useState(initialValues?.nextDueDate ?? "2027-09-25");
  const [status, setStatus] = useState<Vaccination["status"]>(initialValues?.status ?? "Upcoming");
  const [clinic, setClinic] = useState(initialValues?.clinic ?? "Greenfield Veterinary Clinic");
  const [notes, setNotes] = useState(initialValues?.notes ?? "");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({ petId, petName: pets.find((pet) => pet.id === petId)?.name, vaccineName, vaccinationDate, nextDueDate, status, clinic, notes, reminder: status === "Completed" ? `Next reminder ${nextDueDate}` : status === "Overdue" ? "Reminder overdue" : `Reminder set for ${nextDueDate}` });
  }

  return <form className="vaccination-form" onSubmit={handleSubmit}><div className="vaccination-form-heading"><div><p className="section-kicker">VACCINE RECORD</p><h2>{submitLabel}</h2></div><span>Stored locally for this demo</span></div><div className="vaccination-form-grid"><label>Select Pet<select required aria-label="Select Pet" value={petId} onChange={(event) => setPetId(event.target.value)}>{pets.map((pet) => <option value={pet.id} key={pet.id}>{pet.name} · {pet.species}</option>)}</select></label><label>Vaccine name<input required aria-label="Vaccine name" value={vaccineName} onChange={(event) => setVaccineName(event.target.value)} placeholder="e.g. Rabies" /></label><label>Vaccination date<input required aria-label="Vaccination date" type="date" value={vaccinationDate} onChange={(event) => setVaccinationDate(event.target.value)} /></label><label>Next due date<input required aria-label="Next due date" type="date" value={nextDueDate} onChange={(event) => setNextDueDate(event.target.value)} /></label><label>Status<select aria-label="Vaccination status" value={status} onChange={(event) => setStatus(event.target.value as Vaccination["status"])}><option>Upcoming</option><option>Completed</option><option>Overdue</option></select></label><label>Vet / clinic<input required aria-label="Vet or clinic" value={clinic} onChange={(event) => setClinic(event.target.value)} /></label></div><label className="vaccination-notes">Notes<textarea aria-label="Vaccination notes" rows={4} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add a note about this vaccination" /></label><div className="vaccination-form-actions"><button type="button" className="quiet-button" onClick={onCancel}>Cancel</button><button type="submit" className="green-button">{submitLabel}</button></div></form>;
}

export default VaccinationForm;