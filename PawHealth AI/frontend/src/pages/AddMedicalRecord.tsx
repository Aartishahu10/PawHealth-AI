import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import MedicalRecordForm from "../components/MedicalRecordForm";
import PetPageLayout from "../components/PetPageLayout";
import {
  createMedicalRecord,
  getMedicalRecord,
  updateMedicalRecord,
} from "../services/medicalRecordService";
import { getPets } from "../services/petService";
import type { MedicalRecord, MedicalRecordInput } from "../types/medicalRecord";
import type { Pet } from "../types/pet";
import "../App.css";

function AddMedicalRecord() {
  const navigate = useNavigate();
  const { id = "" } = useParams();
  const editing = Boolean(id);
  const [pets, setPets] = useState<Pet[]>([]);
  const [existing, setExisting] = useState<MedicalRecord | undefined>(undefined);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([getPets(), id ? getMedicalRecord(id) : Promise.resolve(undefined)])
      .then(([petList, rec]) => {
        setPets(petList);
        setExisting(rec);
      })
      .finally(() => setLoaded(true));
  }, [id]);

  async function save(values: MedicalRecordInput) {
    if (editing && existing) {
      await updateMedicalRecord(existing.id, values);
    } else {
      await createMedicalRecord(values);
    }
    navigate("/medical-records");
  }

  return (
    <PetPageLayout>
      <div className="pet-breadcrumb">
        <Link to="/medical-records">Medical Records</Link>
        <span>/</span>
        <strong>{editing ? "Edit record" : "Add record"}</strong>
      </div>
      <section className="pet-page-heading record-heading compact-heading">
        <div>
          <p className="dashboard-eyebrow">CARE DOCUMENT</p>
          <h1>{editing ? "Edit Medical Record" : "Add Medical Record"}</h1>
          <p>
            {editing
              ? "Update this record with the latest details."
              : "Save the details from a veterinary visit."}
          </p>
        </div>
      </section>
      <section className="form-panel medical-record-form-panel">
        {loaded && pets.length > 0 ? (
          <MedicalRecordForm
            pets={pets}
            initialValues={existing}
            submitLabel={editing ? "Save Changes" : "Save Record"}
            onSubmit={(vals) => void save(vals)}
            onCancel={() => navigate("/medical-records")}
          />
        ) : (
          <p>{loaded ? "Please add a pet profile first." : "Loading form..."}</p>
        )}
      </section>
    </PetPageLayout>
  );
}

export default AddMedicalRecord;
