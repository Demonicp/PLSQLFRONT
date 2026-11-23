import "server-only";

import { cookies } from "next/headers";
import type { RolPreview } from "@/lib/domain/types";
import {
  DEFAULT_PREVIEW_ROLE,
  PREVIEW_ROLE_COOKIE,
  isRolPreview,
} from "@/lib/domain/roles";

export async function getPreviewRole(): Promise<RolPreview> {
  const store = await cookies();
  const value = store.get(PREVIEW_ROLE_COOKIE)?.value;
  return isRolPreview(value) ? value : DEFAULT_PREVIEW_ROLE;
}
