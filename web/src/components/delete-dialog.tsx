import { toast } from "sonner"

import { FormError } from "@/components/states"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { useApiMutation } from "@/lib/queries"

type Props = {
  title: string
  description: string
  buttonLabel: string
  successMessage: string
  deleteItem: () => Promise<void>
  onDeleted?: () => void
  onClose: () => void
}

// Asks before deleting. Used for both branches and repositories.
export function DeleteDialog(props: Props) {
  const remove = useApiMutation<void, void>(props.deleteItem)

  function handleDelete() {
    remove.mutate(undefined, {
      onSuccess: () => {
        toast.success(props.successMessage)
        props.onDeleted?.()
        props.onClose()
      },
    })
  }

  return (
    <AlertDialog open onOpenChange={props.onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-all">
            {props.title}
          </AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {props.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <FormError error={remove.error} />
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={handleDelete}
          >
            {props.buttonLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
