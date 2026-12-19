"use client";
import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "./ui/button";
export function Modal({
  trigger,
  title,
  description,
  children,
  onCloseFocus,
}: {
  trigger: React.ReactElement;
  title: string;
  description: string;
  children: React.ReactNode;
  onCloseFocus?: React.ComponentProps<
    typeof Dialog.Content
  >["onCloseAutoFocus"];
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 bg-black/50" />
        <Dialog.Content
          onCloseAutoFocus={onCloseFocus}
          className="fixed z-30 top-1/2 left-1/2 w-[92%] max-w-md -translate-1/2 bg-paper rounded-feature shadow-float p-7 max-h-[90dvh] overflow-auto"
        >
          <Dialog.Close asChild>
            <Button
              variant="ghost"
              className="absolute right-3 top-3"
              aria-label="Close"
            >
              <X />
            </Button>
          </Dialog.Close>
          <Dialog.Title className="font-bold text-3xl tracking-tight mr-8 break-words">
            {title}
          </Dialog.Title>
          <Dialog.Description className="my-4 text-muted break-words">
            {description}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Confirmation({
  trigger,
  title,
  description,
  action,
  onConfirm,
  returnFocus,
}: {
  trigger: React.ReactElement;
  title: string;
  description: string;
  action: string;
  onConfirm: () => void;
  returnFocus?: () => void;
}) {
  const confirmed = React.useRef(false);
  return (
    <Modal
      trigger={trigger}
      title={title}
      description={description}
      onCloseFocus={(event) => {
        if (confirmed.current && returnFocus) {
          event.preventDefault();
          returnFocus();
        }
        confirmed.current = false;
      }}
    >
      <div className="flex flex-wrap gap-3 justify-end">
        <Dialog.Close asChild>
          <Button variant="outline">Cancel</Button>
        </Dialog.Close>
        <Dialog.Close asChild>
          <Button
            className="py-2 bg-danger"
            onClick={() => {
              confirmed.current = true;
              onConfirm();
            }}
          >
            {action}
          </Button>
        </Dialog.Close>
      </div>
    </Modal>
  );
}
