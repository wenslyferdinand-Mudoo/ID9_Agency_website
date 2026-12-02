export function selectWonClients(records, query = "") {
  if (!Array.isArray(records)) return [];
  const needle = String(query || "").trim().toLocaleLowerCase();
  return records.filter((record) => {
    if (!record || record.lead_status !== "won") return false;
    if (!needle) return true;
    return [record.name, record.email, record.service].some((value) =>
      String(value || "").toLocaleLowerCase().includes(needle)
    );
  });
}
