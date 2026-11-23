"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { setPreviewRoleAction } from "@/app/actions/preview";
import { ROLE_OPTIONS } from "@/lib/domain/roles";
import type { RolPreview } from "@/lib/domain/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function RoleSelector({ role, className }: { role: RolPreview; className?: string }) {
  const [value, setValue] = useState<RolPreview>(role);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleChange(next: string | null) {
    if (!next || next === value) return;
    const nextRole = next as RolPreview;
    setValue(nextRole);
    startTransition(async () => {
      const result = await setPreviewRoleAction(nextRole);
      if (!result.ok) {
        setValue(value);
        toast.error(result.message);
        return;
      }
      toast.success(`Vista como ${ROLE_OPTIONS.find((item) => item.value === nextRole)?.label}`);
      router.refresh();
    });
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span className="hidden items-center gap-1.5 text-xs font-medium text-muted-foreground xl:flex">
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Eye className="size-3.5" />}
        Vista como
      </span>
      <Select value={value} onValueChange={handleChange}>
        <SelectTrigger size="sm" className="w-[168px] bg-card">
          <SelectValue placeholder="Selecciona un rol" />
        </SelectTrigger>
        <SelectContent align="end">
          {ROLE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
