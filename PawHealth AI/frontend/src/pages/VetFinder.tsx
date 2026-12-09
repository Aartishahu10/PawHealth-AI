import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { getVets } from "../services/vetService";
import type { VetClinic } from "../types/vet";
import "../App.css";

function VetFinder() {
  const [clinics, setClinics] = useState<VetClinic[]>([]);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("Portland, OR");
  const [distance, setDistance] = useState("Any distance");
  const [rating, setRating] = useState("Any rating");
  const [service, setService] = useState("All services");
  const [locationMessage, setLocationMessage] = useState("");

  useEffect(() => {
    getVets().then(setClinics);
  }, []);

  const filteredClinics = useMemo(
    () =>
      clinics.filter((clinic) => {
        const query = search.toLowerCase();
        const matchesSearch = `${clinic.name} ${clinic.vetName} ${clinic.specialization ?? ""}`
          .toLowerCase()
          .includes(query);
        const matchesDistance =
          distance === "Any distance" || clinic.distance <= Number(distance);
        const matchesRating = rating === "Any rating" || clinic.rating >= Number(rating);
        const matchesService =
          service === "All services" || clinic.services.includes(service);
        return matchesSearch && matchesDistance && matchesRating && matchesService;
      }),
    [clinics, distance, rating, search, service],
  );

  return (
    <PetPageLayout>
      <section className="pet-page-heading vet-heading">
        <div>
          <p className="dashboard-eyebrow">LOCAL CARE NETWORK</p>
          <h1>Find a Veterinarian</h1>
          <p>Browse verified veterinary doctors, specializations, and clinic availability.</p>
        </div>
        <span className="vet-result-count">
          <strong>{filteredClinics.length}</strong> clinics nearby
        </span>
      </section>
      <section className="vet-search-panel">
        <div className="vet-search-row">
          <label className="vet-search-field">
            <span>⌕</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search clinic, doctor, or specialization"
              aria-label="Search clinic or veterinarian"
            />
          </label>
          <label className="location-field">
            <span>⌖</span>
            <input
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="City or ZIP code"
              aria-label="Location"
            />
          </label>
          <button
            type="button"
            className="location-button"
            onClick={() => setLocationMessage(`Showing verified clinics near ${location}.`)}
          >
            ◎ Use My Location
          </button>
        </div>
        {locationMessage && <p className="location-message">{locationMessage}</p>}
        <div className="vet-filter-row">
          <select
            aria-label="Filter by distance"
            value={distance}
            onChange={(event) => setDistance(event.target.value)}
          >
            <option>Any distance</option>
            <option value="2">Within 2 miles</option>
            <option value="5">Within 5 miles</option>
          </select>
          <select
            aria-label="Filter by rating"
            value={rating}
            onChange={(event) => setRating(event.target.value)}
          >
            <option>Any rating</option>
            <option value="4.8">4.8+ stars</option>
            <option value="4.5">4.5+ stars</option>
          </select>
          <select
            aria-label="Filter by service"
            value={service}
            onChange={(event) => setService(event.target.value)}
          >
            <option>All services</option>
            <option>Wellness exams</option>
            <option>Dermatology</option>
            <option>Emergency care</option>
            <option>Vaccinations</option>
            <option>Dental care</option>
            <option>Surgery</option>
          </select>
        </div>
      </section>
      <section className="vet-map-layout">
        <div className="vet-map-placeholder">
          <div className="map-grid-lines" />
          <span className="map-road road-one" />
          <span className="map-road road-two" />
          <span className="map-road road-three" />
          {filteredClinics.map((clinic, index) => (
            <span className={`map-pin pin-${(index % 3) + 1}`} key={clinic.id}>
              ⌖
            </span>
          ))}
          <div className="map-label">
            <span>⌖</span>
            <div>
              <strong>{location}</strong>
              <small>Showing registered veterinary clinics</small>
            </div>
          </div>
        </div>
        <div className="vet-list-panel">
          <div className="vet-list-heading">
            <div>
              <p className="section-kicker">NEARBY CLINICS</p>
              <h2>{filteredClinics.length ? "Recommended for you" : "No clinics found"}</h2>
            </div>
            <span>Sort: Recommended</span>
          </div>
          {filteredClinics.length ? (
            filteredClinics.map((clinic) => (
              <article className="vet-card" key={clinic.id}>
                <div className="vet-card-image">{clinic.image}</div>
                <div className="vet-card-content">
                  <div className="vet-card-top">
                    <div>
                      <h3>{clinic.name}</h3>
                      <p>
                        {clinic.vetName}
                        {clinic.specialization ? ` · ${clinic.specialization}` : ""}
                      </p>
                    </div>
                    <span className={clinic.isOpen ? "open-status" : "closed-status"}>
                      <i /> {clinic.isOpen ? "Open" : "Closed"}
                    </span>
                  </div>
                  <p className="vet-address">⌖ {clinic.address}</p>
                  <div className="vet-meta">
                    <span>
                      ★ <strong>{clinic.rating}</strong>
                    </span>
                    <span>◉ {clinic.distance} mi away</span>
                    <a href={`tel:${clinic.phone}`}>☎ {clinic.phone}</a>
                  </div>
                  <div className="service-tags">
                    {clinic.services.slice(0, 3).map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                  <div className="vet-card-actions">
                    <Link to={`/vets/${clinic.id}`} className="outline-button">
                      View Profile
                    </Link>
                    <Link
                      to="/appointments/book"
                      state={{ vetId: clinic.id }}
                      className="green-button"
                    >
                      Book Appointment
                    </Link>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="vet-empty">Try broadening your search or changing a filter.</div>
          )}
        </div>
      </section>
    </PetPageLayout>
  );
}

export default VetFinder;
