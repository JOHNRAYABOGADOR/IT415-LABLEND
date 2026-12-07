export function formatDate(value, emptyLabel = "Not set") {
  if (!value) return emptyLabel;
  return new Date(`${value}T00:00:00`).toLocaleDateString();
}
