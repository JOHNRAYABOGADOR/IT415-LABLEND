export default function FeedbackMessage({
  type = "error",
  message,
  className = "",
}) {
  if (!message) return null;

  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-green-200 bg-green-50 text-green-800",
    info: "border-blue-200 bg-blue-50 text-blue-800",
  };
  const messageType = styles[type] ? type : "info";

  return (
    <p
      aria-live={messageType === "error" ? "assertive" : "polite"}
      className={`break-words rounded-xl border px-4 py-3 text-sm shadow-sm ${styles[messageType]} ${className}`}
      role={messageType === "error" ? "alert" : "status"}
    >
      {message}
    </p>
  );
}
