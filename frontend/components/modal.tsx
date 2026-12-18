import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "./ui/button";
export function Modal({
  trigger,
  title,
  description,
  children,
}: {
  trigger: React.ReactElement;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 bg-black/50" />
        <Dialog.Content className="fixed z-30 top-1/2 left-1/2 w-[92%] max-w-md -translate-1/2 bg-paper rounded-feature shadow-float p-7 max-h-[90dvh] overflow-auto">
          <Dialog.Close asChild>
            <Button
              variant="ghost"
              className="absolute right-3 top-3"
              aria-label="Close"
            >
              <X />
            </Button>
          </Dialog.Close>
          <Dialog.Title className="font-bold text-3xl tracking-tight mr-8">
            {title}
          </Dialog.Title>
          <Dialog.Description className="my-4 text-muted">
            {description}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
