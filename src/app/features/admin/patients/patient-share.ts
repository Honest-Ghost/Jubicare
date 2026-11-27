/** WhatsApp share text for AD-03 (wa.me link only — no WhatsApp API, 02 §1). */
import { VITAL_KEYS, VITAL_LABELS, type PatientDetail } from '@contracts';
import { formatDate } from '@core/util/date';

export function patientSummaryText(p: PatientDetail): string {
  const c = p.latestCase;
  const lines = [
    `Patient: ${p.name} (${p.displayId})`,
    `Village: ${p.villageName}, ${p.districtName}`,
  ];
  if (c) {
    lines.push(
      `Visit: ${formatDate(c.appointmentDate, 'PROFILE')}`,
      `Doctor: ${c.doctorName ?? 'NA'}`,
    );
    lines.push(`Disease: ${c.diseases.map((d) => d.name).join(', ') || 'NA'}`);
    lines.push(
      `Medicine: ${c.medicines.map((m) => `${m.name} x${m.quantity}`).join(', ') || 'NA'}`,
    );
    const vitals = VITAL_KEYS.filter((k) => c.vitals[k] != null).map(
      (k) => `${VITAL_LABELS[k].label}: ${c.vitals[k]} ${VITAL_LABELS[k].unit}`,
    );
    if (vitals.length) lines.push(vitals.join('; '));
  }
  return lines.join('\n');
}

export function whatsAppLink(p: PatientDetail): string {
  const phone = p.contactNo ? `91${p.contactNo}` : '';
  return `https://wa.me/${phone}?text=${encodeURIComponent(patientSummaryText(p))}`;
}
