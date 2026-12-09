import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { createAppointment } from "../services/appointmentService";
import { getPets } from "../services/petService";
import { getVets } from "../services/vetService";
import type { Appointment } from "../types/appointment";
import type { Pet } from "../types/pet";
import type { VetClinic } from "../types/vet";
import "../App.css";

function BookAppointment() {
  const location = useLocation();
  const navigate = useNavigate();
  const stateVetId = (location.state as { vetId?: string } | null)?.vetId ?? "";

  const [pets, setPets] = useState<Pet[]>([]);
  const [clinics, setClinics] = useState<VetClinic[]>([]);
  const [petId, setPetId] = useState("");
  const [vetId, setVetId] = useState(stateVetId);
  const [date, setDate] = useState("2026-12-20");
  const [time, setTime] = useState("10:30 AM");
  const [type, setType] = useState("Wellness exam");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmation, setConfirmation] = useState<Appointment | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getPets(), getVets()]).then(([petList, docList]) => {
      setPets(petList);
      setClinics(docList);
      if (petList[0]) setPetId(petList[0].id);
      if (!stateVetId && docList[0]) setVetId(docList[0].id);
    });
  }, [stateVetId]);

  const selectedClinic = clinics.find((c) => c.id === vetId);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!petId || !vetId) {
      setError("Please select both a pet and a veterinarian.");
      return;
    }
    try {
      const created = await createAppointment({
        petId,
        vetId,
        date,
        time,
        type,
        reason: reason || type,
        notes,
      });
      setConfirmation(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not book appointment");
    }
  }

  if (confirmation) {
    return (
      <PetPageLayout>
        <section className="booking-confirmation">
          <div className="confirmation-mark">✓</div>
          <p className="dashboard-eyebrow">BOOKING CONFIRMED</p>
          <h1>Your appointment is booked</h1>
          <p className="confirmation-lead">
            Confirmation sent and saved to your care schedule.
          </p>
          <div className="confirmation-details">
            <span>
              <small>Appointment ID</small>
              <strong>#{confirmation.id.replace("apt-", "")}</strong>
            </span>
            <span>
              <small>Pet</small>
              <strong>🐾 {confirmation.petName}</strong>
            </span>
            <span>
              <small>Veterinarian</small>
              <strong>{confirmation.vetName}</strong>
            </span>
            <span>
              <small>Clinic</small>
              <strong>{confirmation.clinicName}</strong>
            </span>
            <span>
              <small>Date & time</small>
              <strong>
                {confirmation.date} · {confirmation.time}
              </strong>
            </span>
            <span>
              <small>Status</small>
              <strong className="confirmation-status">{confirmation.status}</strong>
            </span>
          </div>
          <div className="confirmation-actions">
            <Link to="/appointments" className="green-button">
              Back to Appointments
            </Link>
            <Link to="/dashboard" className="quiet-button">
              Go to Dashboard
            </Link>
          </div>
        </section>
      </PetPageLayout>
    );
  }

  return (
    <PetPageLayout>
      <div className="pet-breadcrumb">
        <Link to="/appointments">My Appointments</Link>
        <span>/</span>
        <strong>Book Appointment</strong>
      </div>
      <section className="pet-page-heading appointment-heading compact-heading">
        <div>
          <p className="dashboard-eyebrow">NEW VISIT</p>
          <h1>Book an Appointment</h1>
          <p>Choose a convenient time for your pet's next visit.</p>
        </div>
      </section>
      <section className="booking-layout">
        <form className="booking-form-panel" onSubmit={handleSubmit}>
          <div className="booking-form-heading">
            <div>
              <p className="section-kicker">VISIT DETAILS</p>
              <h2>Tell us about the visit</h2>
            </div>
            <span>Notifications will be sent automatically</span>
          </div>
          <div className="booking-form-grid">
            <label>
              Select Pet
              <select
                required
                aria-label="Select Pet"
                value={petId}
                onChange={(event) => setPetId(event.target.value)}
              >
                {pets.map((pet) => (
                  <option value={pet.id} key={pet.id}>
                    {pet.name} · {pet.species}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Select Veterinarian / Clinic
              <select
                required
                aria-label="Select Veterinarian"
                value={vetId}
                onChange={(event) => setVetId(event.target.value)}
              >
                {clinics.map((clinic) => (
                  <option value={clinic.id} key={clinic.id}>
                    {clinic.vetName} · {clinic.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Appointment date
              <input
                required
                aria-label="Appointment date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>
            <label>
              Available time
              <select
                required
                aria-label="Available time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
              >
                {(
                  selectedClinic?.availabilitySlots ?? [
                    "9:00 AM",
                    "10:30 AM",
                    "1:00 PM",
                    "2:00 PM",
                    "4:30 PM",
                  ]
                ).map((slot) => (
                  <option key={slot}>{slot}</option>
                ))}
              </select>
            </label>
            <label>
              Appointment type
              <select
                aria-label="Appointment type"
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                <option>Wellness exam</option>
                <option>Vaccination</option>
                <option>Skin consultation</option>
                <option>Dental checkup</option>
                <option>Follow-up visit</option>
              </select>
            </label>
            <label>
              Reason for visit
              <input
                aria-label="Reason for visit"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="What would you like help with?"
              />
            </label>
          </div>
          <label className="booking-notes">
            Additional notes
            <textarea
              aria-label="Additional notes"
              rows={4}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Share anything the care team should know"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <div className="booking-actions">
            <button
              type="button"
              className="quiet-button"
              onClick={() => navigate("/appointments")}
            >
              Cancel
            </button>
            <button type="submit" className="green-button">
              Confirm Appointment
            </button>
          </div>
        </form>
        <aside className="booking-summary">
          <div className="booking-summary-icon">▣</div>
          <p className="section-kicker">YOUR VISIT</p>
          <h2>{selectedClinic?.name ?? "Select a clinic"}</h2>
          <p>{selectedClinic?.address}</p>
          <div className="booking-summary-row">
            <span>Pet</span>
            <strong>{pets.find((pet) => pet.id === petId)?.name ?? "-"}</strong>
          </div>
          <div className="booking-summary-row">
            <span>Date</span>
            <strong>{date}</strong>
          </div>
          <div className="booking-summary-row">
            <span>Time</span>
            <strong>{time}</strong>
          </div>
          {vetId && (
            <Link to={`/vets/${vetId}`} className="text-link">
              View clinic profile <span>→</span>
            </Link>
          )}
        </aside>
      </section>
    </PetPageLayout>
  );
}

export default BookAppointment;
