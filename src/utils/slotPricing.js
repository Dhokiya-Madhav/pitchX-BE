/** Match FE: duration in hours between time strings (HH:MM or HH:MM:SS); if end <= start, spans midnight. */

function parseTimeToMinutes(t) {
  const s = String(t);
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return 0;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function slotDurationHours(startTime, endTime) {
  const start = parseTimeToMinutes(startTime);
  let end = parseTimeToMinutes(endTime);
  if (end <= start) end += 24 * 60;
  return (end - start) / 60;
}

exports.slotSubtotalRupees = (startTime, endTime, pricePerHour) => {
  const hours = slotDurationHours(startTime, endTime);
  const rate = Number(pricePerHour);
  if (!Number.isFinite(hours) || !Number.isFinite(rate)) return 0;
  return hours * rate;
};

exports.formatTimeShort = (t) => {
  const s = String(t);
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (m) return `${m[1].padStart(2, "0")}:${m[2]}`;
  return s.slice(0, 5);
};
