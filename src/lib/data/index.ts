import "server-only";

import { getDataSource } from "@/lib/db/oracle";
import { mockRepository } from "@/lib/data/mock/repository";
import { oracleRepository } from "@/lib/data/oracle/repository";
import type { AppRepository } from "@/lib/domain/types";

export function getRepository(): AppRepository {
  return getDataSource() === "oracle" ? oracleRepository : mockRepository;
}

export function getRepositoryMode(): "mock" | "oracle" {
  return getDataSource();
}
