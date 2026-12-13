import { useImpact, useRemove } from "../api/hooks";
import ConfirmDelete, { type Kind } from "./ConfirmDelete";

export interface DeleteTarget {
  id: number;
  name: string;
}

interface Props {
  resource: string;
  kind: Kind;
  target: DeleteTarget | null;
  onClose: () => void;
  onDeleted?: () => void;
}

/** Fetches the impact counts for a record, asks, and deletes on confirmation. */
export default function DeleteFlow({
  resource,
  kind,
  target,
  onClose,
  onDeleted,
}: Props) {
  const impact = useImpact(resource, target?.id ?? null);
  const remove = useRemove(resource);
  if (!target) return null;
  return (
    <ConfirmDelete
      kind={kind}
      name={target.name}
      impact={impact.data}
      onCancel={onClose}
      onConfirm={async () => {
        await remove.mutateAsync(target.id);
        onClose();
        onDeleted?.();
      }}
    />
  );
}
