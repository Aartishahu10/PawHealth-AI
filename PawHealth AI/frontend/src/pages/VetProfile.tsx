import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { getVet } from "../services/vetService";
import type { VetClinic } from "../types/vet";
import "../App.css";

function VetProfile() {
  const { id = "" } = useParams();
  const [clinic, setClinic] = useState<VetClinic | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getVet(id)
      .then(setClinic)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <PetPageLayout>
        <p>Loading clinic profile...</p>
      </PetPageLayout>
    );
  }

  if (!clinic) {
    return (
      <PetPageLayout>
        <div className="empty-pet-state">
          <span>⌖</span>
          <h1>Clinic not found</h1>
          <p>This clinic profile may no longer be available.</p>
          <Link to="/vets" className="green-button">
            Back to Vet Finder
          </Link>
        </div>
      </PetPageLayout>
    );
  }

  return (
    <PetPageLayout>
      <div className="pet-breadcrumb">
        <Link to="/vets">Vet Finder</Link>
        <span>/</span>
        <strong>{clinic.name}</strong>
      </div>
      <section className="vet-profile-hero">
        <div className="vet-profile-image">{clinic.image}</div>
        <div>
          <p className="dashboard-eyebrow">VETERINARY CARE</p>
          <h1>{clinic.name}</h1>
          <p>
            {clinic.vetName} · {clinic.specialization || "Veterinary Medicine"}
          </p>
          <div className="vet-profile-rating">
            <strong>★ {clinic.rating}</strong>
            <span>Verified veterinary doctor</span>
          </div>
        </div>
        <Link to="/appointments/book" state={{ vetId: clinic.id }} className="green-button">
          Book Appointment <span>→</span>
        </Link>
      </section>
      <section className="vet-profile-grid">
        <div className="vet-profile-card">
          <p className="section-kicker">CLINIC DETAILS</p>
          <h2>About the clinic</h2>
          <p className="vet-about">{clinic.about}</p>
          <div className="vet-contact-list">
            <a href={`tel:${clinic.phone}`}>
              <span>☎</span>
              <div>
                <small>Phone</small>
                <strong>{clinic.phone}</strong>
              </div>
            </a>
            <div>
              <span>⌖</span>
              <div>
                <small>Address</small>
                <strong>{clinic.address}</strong>
              </div>
            </div>
            <div>
              <span>◎</span>
              <div>
                <small>Status</small>
                <strong className={clinic.isOpen ? "profile-open" : "profile-closed"}>
                  {clinic.isOpen ? "Open now" : "Currently closed"}
                </strong>
              </div>
            </div>
          </div>
        </div>
        <div className="vet-profile-card">
          <p className="section-kicker">SERVICES</p>
          <h2>How we can help</h2>
          <div className="profile-service-list">
            {clinic.services.map((item) => (
              <span key={item}>
                <i>✓</i>
                {item}
              </span>
            ))}
          </div>
          <Link to="/appointments/book" state={{ vetId: clinic.id }} className="text-link vet-profile-link">
            Book a visit <span>→</span>
          </Link>
        </div>
      </section>
      <section className="vet-profile-grid vet-profile-lower">
        <div className="vet-profile-card">
          <div className="section-header">
            <div>
              <p className="section-kicker">OPENING HOURS</p>
              <h2>When we're here</h2>
            </div>
            <span className={clinic.isOpen ? "open-status" : "closed-status"}>
              <i /> {clinic.isOpen ? "Open today" : "Closed today"}
            </span>
          </div>
          <div className="opening-hours">
            {clinic.openingHours.map((hours) => (
              <p key={hours}>{hours}</p>
            ))}
          </div>
        </div>
        <div className="vet-profile-card availability-card">
          <p className="section-kicker">NEXT AVAILABLE</p>
          <h2>Find a time that works</h2>
          <div className="next-available">
            <span>▣</span>
            <div>
              <strong>{clinic.nextAvailable}</strong>
              <p>Appointments available for new and returning patients.</p>
            </div>
          </div>
          <Link to="/appointments/book" state={{ vetId: clinic.id }} className="green-button">
            Book Appointment
          </Link>
        </div>
      </section>
    </PetPageLayout>
  );
}

export default VetProfile;
