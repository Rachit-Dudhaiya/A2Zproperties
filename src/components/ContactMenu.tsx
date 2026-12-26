import React from "react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { MAIN_PHONE } from "@/lib/data";
import { buildWhatsAppUrl, formatTelHref } from "@/lib/whatsapp";

export default function ContactMenu({
  phone,
  children,
  className,
}: {
  phone?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const targetPhone = phone || MAIN_PHONE;
  const handleCall = () => {
    const href = formatTelHref(targetPhone);
    if (href) window.location.href = href;
  };
  const handleWhatsApp = () => {
    const wa = buildWhatsAppUrl(undefined, targetPhone);
    if (wa) window.open(wa, "_blank", "noopener,noreferrer");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <div className={className}>{children}</div>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onSelect={handleCall}>Call</DropdownMenuItem>
        <DropdownMenuItem onSelect={handleWhatsApp}>WhatsApp</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
