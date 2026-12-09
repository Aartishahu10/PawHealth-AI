import { apiDownloadBlob } from "./api";

export async function downloadPetReportPdf(petId: string, petName: string): Promise<void> {
  const blob = await apiDownloadBlob(`/api/reports/pet/${petId}/pdf`);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const safe = petName.replace(/[^a-z0-9]+/gi, "_") || "Pet";
  anchor.href = url;
  anchor.download = `PawHealth_${safe}_Report.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
