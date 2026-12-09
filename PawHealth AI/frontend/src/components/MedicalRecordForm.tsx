import { useState } from "react";
import type { FormEvent } from "react";
import type { Pet } from "../types/pet";
import type { MedicalRecord, MedicalRecordInput, MedicalRecordType } from "../types/medicalRecord";

interface MedicalRecordFormProps { pets: Pet[]; initialValues?: MedicalRecord; submitLabel: string; onSubmit: (values: MedicalRecordInput) => void; onCancel: () => void; }

function MedicalRecordForm({ pets, initialValues, submitLabel, onSubmit, onCancel }: MedicalRecordFormProps) {
  const [petId, setPetId] = useState(initialValues?.petId ?? pets[0]?.id ?? "");
  const [date, setDate] = useState(initialValues?.date ?? "2026-09-25");
  const [type, setType] = useState<MedicalRecordType>(initialValues?.type ?? "Examination");
  const [diagnosis, setDiagnosis] = useState(initialValues?.diagnosis ?? "");
  const [clinic, setClinic] = useState(initialValues?.clinic ?? "Greenfield Veterinary Clinic");
  const [prescription, setPrescription] = useState(initialValues?.prescription ?? "");
  const [vetNotes, setVetNotes] = useState(initialValues?.vetNotes ?? "");
  const [documentName, setDocumentName] = useState(initialValues?.documentName ?? "");

  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); onSubmit({ petId, petName: pets.find((pet) => pet.id === petId)?.name, date, type, diagnosis, clinic, prescription, vetNotes, documentName }); }

  return <form className="record-form" onSubmit={submit}><div className="record-form-heading"><div><p className="section-kicker">CARE DOCUMENT</p><h2>{submitLabel}</h2></div><span>Stored locally for this demo</span></div><div className="record-form-grid"><label>Select Pet<select required aria-label="Select Pet" value={petId} onChange={(event) => setPetId(event.target.value)}>{pets.map((pet) => <option key={pet.id} value={pet.id}>{pet.name} · {pet.species}</option>)}</select></label><label>Date<input required aria-label="Record date" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><label>Record Type<select aria-label="Record type" value={type} onChange={(event) => setType(event.target.value as MedicalRecordType)}><option>Examination</option><option>Diagnosis</option><option>Prescription</option><option>Lab Report</option><option>Surgery</option></select></label><label>Vet / Clinic<input required aria-label="Vet or clinic" value={clinic} onChange={(event) => setClinic(event.target.value)} /></label><label>Diagnosis<input required aria-label="Diagnosis" value={diagnosis} onChange={(event) => setDiagnosis(event.target.value)} placeholder="e.g. Routine wellness examination" /></label><label>Prescription<input aria-label="Prescription" value={prescription} onChange={(event) => setPrescription(event.target.value)} placeholder="Medication or none" /></label></div><label>Vet Notes<textarea aria-label="Vet notes" rows={4} value={vetNotes} onChange={(event) => setVetNotes(event.target.value)} placeholder="Add notes from the veterinary visit" /></label><div className="document-upload"><span>▧</span><div><strong>Upload document or report</strong><p>{documentName || "Attach a PDF, image, or report for this record."}</p></div><label className="document-button">Choose file<input type="file" onChange={(event) => setDocumentName(event.target.files?.[0]?.name ?? "")} /></label></div><div className="record-form-actions"><button type="button" className="quiet-button" onClick={onCancel}>Cancel</button><button type="submit" className="green-button">{submitLabel}</button></div></form>;
}

export default MedicalRecordForm;