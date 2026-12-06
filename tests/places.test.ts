import { describe, expect, it } from "vitest";
import { DEFAULT_CATS, DIRECTORY_FIELDS, directionsUrl, directoryWhere, fitZoom, formatHours, haversineKm, project, rankPlaces, toPlace, type Place } from "@/lib/places/places";

const record = {
  id: "88df876f",
  nom: "Préfecture - Nord",
  pivot: '[{"type_service_local": "prefecture", "code_insee_commune": ["59350"]}]',
  adresse: JSON.stringify([
    { type_adresse: "Adresse postale", numero_voie: "BP 1", code_postal: "59039", nom_commune: "Lille Cedex" },
    { type_adresse: "Adresse", numero_voie: "12 rue Jean-sans-Peur", code_postal: "59000", nom_commune: "Lille", longitude: "3.06113", latitude: "50.6312" },
  ]),
  telephone: '[{"valeur": "03 20 30 59 59", "description": ""}]',
  site_internet: '[{"libelle": "", "valeur": "javascript:alert(1)"}]',
  plage_ouverture: JSON.stringify([
    { nom_jour_debut: "Lundi", nom_jour_fin: "Jeudi", valeur_heure_debut_1: "08:30:00", valeur_heure_fin_1: "11:30:00", valeur_heure_debut_2: "13:30:00", valeur_heure_fin_2: "16:00:00", commentaire: "" },
  ]),
  commentaire_plage_ouverture: "Uniquement sur rendez-vous",
  url_service_public: "https://lannuaire.service-public.gouv.fr/hauts-de-france/nord/88df876f",
  date_modification_datetime: "2026-11-09T10:10:28+00:00",
  affectation_personne: '[{"personne": {"nom": "EXEMPLE", "prenom": "Camille"}}]',
};

describe("official offices from the public directory", () => {
  it("never asks the directory for named officials", () => {
    expect(DIRECTORY_FIELDS).not.toContain("affectation_personne");
  });
  it("keeps the street address, hours, update date and source, and nothing about people", () => {
    const p = toPlace(record, "prefecture")!;
    expect(p).toMatchObject({ name: "Préfecture - Nord", address: "12 rue Jean-sans-Peur", postcode: "59000", city: "Lille", phone: "03 20 30 59 59", updatedOn: "2026-11-09" });
    expect(p.lat).toBeCloseTo(50.6312);
    expect(p.hours[0]).toEqual({ from: "Lundi", to: "Jeudi", slots: [["08:30", "11:30"], ["13:30", "16:00"]], note: undefined });
    expect(p.hoursNote).toBe("Uniquement sur rendez-vous");
    expect(JSON.stringify(p)).not.toMatch(/EXEMPLE|Camille/);
  });
  it("drops a website that is not a web address", () => {
    expect(toPlace(record, "prefecture")!.website).toBeUndefined();
  });
  it("queries by department, or by town for town halls", () => {
    expect(directoryWhere("prefecture", "59")).toBe('(pivot like "\\"prefecture\\"" or pivot like "\\"sous_pref\\"") and startswith(code_insee_commune,"59")');
    expect(directoryWhere("mairie", "59", "59512")).toBe('(pivot like "\\"mairie\\"") and code_insee_commune="59512"');
  });
  it("sorts by distance and keeps a few per category", () => {
    const mk = (id: string, lat: number): Place => ({ id, cat: "france_services", name: id, address: "", postcode: "", city: "", lat, lon: 3, hours: [] });
    const out = rankPlaces([mk("far", 51), mk("near", 50.69), mk("mid", 50.8), mk("a", 50.9), mk("b", 50.95), mk("c", 50.97)], { lat: 50.688, lon: 3 }, 5);
    expect(out[0].id).toBe("near");
    expect(out).toHaveLength(5);
    expect(out.map((p) => p.id)).not.toContain("far");
  });
  it("measures distance as the crow flies", () => {
    expect(haversineKm({ lat: 50.688454, lon: 3.183662 }, { lat: 50.6312, lon: 3.06113 })).toBeCloseTo(10.5, 0);
  });
  it("writes hours in the person's language", () => {
    const h = { from: "Lundi", to: "Jeudi", slots: [["08:30", "11:30"]] as [string, string][] };
    expect(formatHours(h, "en")).toBe("Monday–Thursday 08:30–11:30");
    expect(formatHours({ ...h, to: "Lundi" }, "fr")).toBe("Lundi 08:30–11:30");
  });
  it("fits the pins on the map and links to directions without loading anything", () => {
    const z = fitZoom([{ lat: 50.688, lon: 3.183 }, { lat: 50.631, lon: 3.061 }], 640, 340);
    expect(z).toBeGreaterThanOrEqual(10);
    expect(project(0, 0, 0)).toEqual({ x: 128, y: 128 });
    expect(directionsUrl({ lat: 50.6312, lon: 3.06113 }, { lat: 50.688, lon: 3.183 })).toMatch(/^https:\/\/www\.openstreetmap\.org\/directions\?route=/);
  });
  it("suggests offices for every kind of person, starting with the préfecture", () => {
    for (const cats of Object.values(DEFAULT_CATS)) expect(cats[0]).toBe("prefecture");
  });
});
