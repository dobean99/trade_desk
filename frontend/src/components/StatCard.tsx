type Props = {
  label: string;
  value: string;
  tone?: "default" | "profit" | "loss";
  helper?: string;
};

export function StatCard({ label, value, tone = "default", helper }: Props) {
  return (
    <div className={`stat-card stat-card-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {helper ? <small>{helper}</small> : null}
    </div>
  );
}
