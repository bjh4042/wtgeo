import { getMergedContentByCategory } from "@/data/dataManager";

export const heritages = getMergedContentByCategory("heritage").map((c) => c.id);
export const pastPresents = getMergedContentByCategory("pastpresent").map((c) => c.id);
