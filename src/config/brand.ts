/** Rename the product here. Trademark and domain checks are NOT done. */
export const brand = {
  name: "Cachet",
  tagline: { en: "Your French paperwork, in your words.", fr: "Vos démarches, dans vos mots." },
  description: "A plan, plain words and a document check for newcomers to France.",
  /** Hex copies of src/styles/tokens.css, only for places CSS cannot reach (manifest, theme-color, error page). */
  colours: {
    ink: "#0C1445",
    encre: "#2B2FCC",
    paper: "#EEF0F7",
    sheet: "#FFFFFF",
    inkSoft: "#2A3158",
  },

} as const;
