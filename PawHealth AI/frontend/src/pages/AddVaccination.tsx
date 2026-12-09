import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import VaccinationForm from "../components/VaccinationForm";
import { getPets } from "../services/petService";
import {
  createVaccination,
  getVaccination,
  updateVaccination,
} from "../services/vaccinationService";
import type { Pet } from "../types/pet";
import type { Vaccination, VaccinationInput } from "../types/vaccination";
import "../App.css";

function AddVaccination() {
  const navigate = useNavigate();
  const { id = "" } = useParams();
  const editing = Boolean(id);
  const [pets, setPets] = useState<Pet[]>([]);
  const [existing, setExisting] = useState<Vaccination | undefined>(undefined);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([getPets(), id ? getVaccination(id) : Promise.resolve(undefined)])
      .then(([petList, vax]) => {
        setPets(petList);
        setExisting(vax);
      })
      .finally(() => setLoaded(true));
  }, [id]);

  async function save(values: VaccinationInput) {
    if (editing && existing) {
      await updateVaccination(existing.id, values);
    } else {
      await createVaccination(values);
    }
    navigate("/vaccinations");
  }

  return (
    <PetPageLayout>
      <div className="pet-breadcrumb">
        <span>Vaccinations</span>
        <span>/</span>
        <strong>{editing ? "Edit record" : "Add vaccination"}</strong>
      </div>
      <section className="pet-page-heading vaccination-heading compact-heading">
        <div>
          <p className="dashboard-eyebrow">VACCINATION RECORD</p>
          <h1>{editing ? "Edit Vaccination" : "Add Vaccination"}</h1>
          <p>
            {editing
              ? "Update this preventative care record."
              : "Add a vaccine so reminders stay on track."}
          </p>
        </div>
      </section>
      <section className="form-panel vaccination-form-panel">
        {loaded && pets.length > 0 ? (
          <VaccinationForm
            pets={pets}
            initialValues={existing}
            submitLabel={editing ? "Save Changes" : "Save Vaccination"}
            onSubmit={(vals) => void save(vals)}
            onCancel={() => navigate("/vaccinations")}
          />
        ) : (
          <p>{loaded ? "Please add a pet profile first." : "Loading form..."}</p>
        )}
      </section>
    </PetPageLayout>
  );
}

export default AddVaccination;
