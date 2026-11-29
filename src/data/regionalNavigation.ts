import { cities, topics, getLocalSEORoutes } from "./localSEO";

/** Existing content hubs; no new route or editorial claim. */
export const regionalHubs: Record<string, string[]> = {
  "/loesungen": ["medientechnik"],
  "/konferenzraum-ausstattung": ["konferenztechnik"],
  "/videokonferenzanlage": ["videokonferenz"],
  "/digital-signage": ["digital-signage"],
  "/loesungen/it-infrastruktur-netzwerk": ["it-netzwerk"],
};

export function regionalNavigation(path: string) {
  const routes = getLocalSEORoutes();
  const current = routes.find(route => route.path === path);
  const hubTopics = regionalHubs[path];
  const related = current
    ? routes.filter(route => current.city === "nrw" ? route.topic === current.topic : route.city === current.city)
    : hubTopics ? routes.filter(route => hubTopics.includes(route.topic)) : [];
  return {
    heading: current && current.city !== "nrw" ? `Weitere Leistungen in ${cities[current.city].name}` : "Leistungen nach Standort",
    links: related.filter(route => route.path !== path).map(route => ({
      to: route.path,
      label: `${topics[route.topic].shortTitle} ${cities[route.city].name}`,
    })),
  };
}