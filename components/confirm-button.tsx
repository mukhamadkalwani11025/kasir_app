"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";

export default function ConfirmButton({
  message,
  children,
  ...props
}: ComponentProps<typeof Button> & { message: string }) {
  return (
    <Button
      {...props}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}