from __future__ import annotations

from io import BytesIO
from datetime import datetime, timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


PRIMARY_GREEN = colors.HexColor("#217553")
SOFT_MINT = colors.HexColor("#E7F6EC")
BORDER_GRAY = colors.HexColor("#D2E3DA")
TEXT_DARK = colors.HexColor("#1F3A2E")
TEXT_MUTED = colors.HexColor("#5E786C")


def _styled_table(rows: list[list[str]], col_widths: list[int]) -> Table:
    table = Table(rows, colWidths=col_widths, repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), PRIMARY_GREEN),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, 0), 9),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 7),
                ("TOPPADDING", (0, 0), (-1, 0), 7),
                ("BACKGROUND", (0, 1), (-1, -1), colors.white),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SOFT_MINT]),
                ("TEXTCOLOR", (0, 1), (-1, -1), TEXT_DARK),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 1), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER_GRAY),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 1), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 1), (-1, -1), 5),
            ]
        )
    )
    return table


def build_pet_health_report_pdf(
    pet: dict,
    owner_name: str,
    appointments: list[dict],
    medical_records: list[dict],
    vaccinations: list[dict],
    skin_predictions: list[dict],
    symptom_assessments: list[dict],
) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=40,
        rightMargin=40,
        topMargin=42,
        bottomMargin=42,
        title=f"PawHealth AI Report - {pet.get('name', 'Pet')}",
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "PawTitle",
        parent=styles["Heading1"],
        fontSize=19,
        textColor=PRIMARY_GREEN,
        spaceAfter=4,
    )
    sub_style = ParagraphStyle(
        "PawSub",
        parent=styles["Normal"],
        fontSize=9.5,
        textColor=TEXT_MUTED,
        spaceAfter=14,
    )
    section_style = ParagraphStyle(
        "PawSection",
        parent=styles["Heading2"],
        fontSize=12.5,
        textColor=PRIMARY_GREEN,
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "PawBody",
        parent=styles["Normal"],
        fontSize=9,
        textColor=TEXT_DARK,
        spaceAfter=6,
    )

    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    story = [
        Paragraph("PawHealth AI — Veterinary Health & Diagnostic Report", title_style),
        Paragraph(
            f"Generated on {generated_at} · Owner: {owner_name} · Pet: {pet.get('name', 'Pet')}",
            sub_style,
        ),
        Paragraph("1. Pet Profile", section_style),
    ]

    profile_rows = [
        ["Field", "Details", "Field", "Details"],
        [
            "Name",
            str(pet.get("name", "")),
            "Species / Breed",
            f"{pet.get('species', '')} · {pet.get('breed', '')}",
        ],
        [
            "Gender / Age",
            f"{pet.get('gender', '')} · {pet.get('age', '')} yrs",
            "Weight / Color",
            f"{pet.get('weight', '')} kg · {pet.get('color') or 'N/A'}",
        ],
        [
            "Health Status",
            str(pet.get("healthStatus", "Healthy")),
            "Date of Birth",
            str(pet.get("dateOfBirth") or "N/A"),
        ],
    ]
    story.append(_styled_table(profile_rows, [95, 170, 95, 170]))
    if pet.get("notes"):
        story.append(Spacer(1, 5))
        story.append(Paragraph(f"<b>Owner Notes:</b> {pet['notes']}", body_style))

    # Appointments
    story.append(Paragraph("2. Appointments", section_style))
    if appointments:
        apt_rows = [["Date & Time", "Veterinarian / Clinic", "Type & Reason", "Status"]]
        for apt in appointments:
            apt_rows.append(
                [
                    f"{apt.get('date', '')}\n{apt.get('time', '')}",
                    f"{apt.get('vetName', '')}\n{apt.get('clinicName', '')}",
                    f"{apt.get('type', '')}: {apt.get('reason', '')}",
                    str(apt.get("status", "")),
                ]
            )
        story.append(_styled_table(apt_rows, [95, 165, 195, 75]))
    else:
        story.append(Paragraph("No appointments recorded for this pet.", body_style))

    # Medical Records
    story.append(Paragraph("3. Medical History & Prescriptions", section_style))
    if medical_records:
        rec_rows = [["Date", "Type", "Diagnosis", "Prescription / Notes"]]
        for rec in medical_records:
            rec_rows.append(
                [
                    str(rec.get("date", "")),
                    str(rec.get("type", "")),
                    f"{rec.get('diagnosis', '')}\n({rec.get('clinic', '')})",
                    f"Rx: {rec.get('prescription') or 'None'}\n{rec.get('vetNotes') or ''}",
                ]
            )
        story.append(_styled_table(rec_rows, [75, 80, 175, 200]))
    else:
        story.append(Paragraph("No medical records recorded.", body_style))

    # Vaccinations
    story.append(Paragraph("4. Vaccination Records", section_style))
    if vaccinations:
        vax_rows = [["Vaccine", "Given Date", "Next Due", "Clinic", "Status"]]
        for vax in vaccinations:
            vax_rows.append(
                [
                    str(vax.get("vaccineName", "")),
                    str(vax.get("vaccinationDate", "")),
                    str(vax.get("nextDueDate", "")),
                    str(vax.get("clinic", "")),
                    str(vax.get("status", "")),
                ]
            )
        story.append(_styled_table(vax_rows, [110, 85, 85, 170, 80]))
    else:
        story.append(Paragraph("No vaccination records recorded.", body_style))

    # AI Skin Disease Predictions
    story.append(Paragraph("5. AI Skin Disease Analysis Results", section_style))
    if skin_predictions:
        skin_rows = [["Date", "Predicted Condition", "Confidence", "Urgency", "Recommendation"]]
        for pred in skin_predictions:
            skin_rows.append(
                [
                    f"{pred.get('date', '')}\n{pred.get('time', '')}",
                    str(pred.get("condition", "")),
                    f"{pred.get('confidence', 0)}%",
                    str(pred.get("urgency", "")),
                    str(pred.get("recommendation", "")),
                ]
            )
        story.append(_styled_table(skin_rows, [75, 130, 65, 65, 195]))
    else:
        story.append(Paragraph("No AI skin analysis predictions recorded.", body_style))

    # Symptom-Based ML Disease Predictions
    story.append(Paragraph("6. ML Symptom-Based Disease Predictions", section_style))
    if symptom_assessments:
        sym_rows = [["Predicted Condition", "Confidence", "Urgency", "Guidance"]]
        for sym in symptom_assessments:
            sym_rows.append(
                [
                    str(sym.get("predictedDisease", "")),
                    f"{sym.get('confidence', 0)}%",
                    str(sym.get("urgency", "")),
                    str(sym.get("recommendation", "")),
                ]
            )
        story.append(_styled_table(sym_rows, [160, 65, 70, 235]))
    else:
        story.append(Paragraph("No symptom-based disease assessments recorded.", body_style))

    story.append(Spacer(1, 14))
    story.append(
        Paragraph(
            "<i>Disclaimer: AI predictions and symptom triage results in this report are for decision-support "
            "and record-keeping only. Always rely on a licensed veterinarian for clinical diagnosis and treatment.</i>",
            sub_style,
        )
    )

    doc.build(story)
    return buffer.getvalue()
