const statusStyles = {
  green: "status-badge status-green",
  red: "status-badge status-red",
  orange: "status-badge status-orange"
};

export const StatusBadge = ({ health, summary }) => {
  if (!health) {
    return null;
  }
  return (
    <span className={statusStyles[health] || statusStyles.green}>
      {summary}
    </span>
  );
};
