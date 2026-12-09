import { useNavigate } from "react-router-dom";
import PetForm from "../components/PetForm";
import PetPageLayout from "../components/PetPageLayout";
import { createPet } from "../services/petService";
import type { PetInput } from "../types/pet";
import "../App.css";

function AddPet() {
  const navigate = useNavigate();

  async function handleSubmit(values: PetInput) {
    const pet = await createPet(values);
    navigate(`/pets/${pet.id}`);
  }

  return (
    <PetPageLayout>
      <section className="pet-page-heading">
        <div>
          <p className="dashboard-eyebrow">NEW PROFILE</p>
          <h1>Add a Pet</h1>
          <p>Tell us a little about the companion you care for.</p>
        </div>
      </section>
      <section className="form-panel">
        <PetForm
          submitLabel="Save Pet"
          onSubmit={(vals) => void handleSubmit(vals)}
          onCancel={() => navigate("/pets")}
        />
      </section>
    </PetPageLayout>
  );
}

export default AddPet;
