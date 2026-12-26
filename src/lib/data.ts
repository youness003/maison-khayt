import "server-only";

import { cache } from "react";

import { getDb } from "@/db";

import { getCatalogue } from "./catalogue";

/** Une seule lecture par requête, même si la mise en page et la page la demandent. */
export const loadCatalogue = cache(() => getCatalogue(getDb()));
