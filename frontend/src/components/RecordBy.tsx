interface Props {
  record: { created_by: string; updated_by: string };
}

export default function RecordBy({ record }: Props) {
  return (
    <p className="record-by muted">
      Added by {record.created_by}
      {" · "}
      Last changed by {record.updated_by}
    </p>
  );
}
