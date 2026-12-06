import servicesJson from "@content/services.json";
import { ServicesFile, type Listing } from "./listings";

/** Every listing in content/services.json, checked against the schema at load. */
export const listings: Listing[] = ServicesFile.parse(servicesJson).listings;

export const listingById = (id: string): Listing | undefined => listings.find((l) => l.id === id);
