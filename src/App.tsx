import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";
import { TrailingSlashRedirect } from "@/components/TrailingSlashRedirect";
import Index from "./pages/Index";
import Loesungen from "./pages/Loesungen";
import SolutionPage from "./pages/SolutionPage";
import Technologien from "./pages/Technologien";
import Finanzierung from "./pages/Finanzierung";
import Projekte from "./pages/Projekte";
import ProjectPage from "./pages/ProjectPage";
import UeberUns from "./pages/UeberUns";
import Kontakt from "./pages/Kontakt";
import Projektanfrage from "./pages/Projektanfrage";
import Impressum from "./pages/Impressum";
import Datenschutz from "./pages/Datenschutz";
import AGB from "./pages/AGB";
import News from "./pages/News";
import NewsArticle from "./pages/NewsArticle";
import NewsOutdoorLed from "./pages/NewsOutdoorLed";
import NotFound from "./pages/NotFound";
import Karriere from "./pages/Karriere";
import JobPage from "./pages/JobPage";
import LocalSEOPage from "./pages/LocalSEOPage";
import Ratgeber from "./pages/Ratgeber";
import RatgeberArticle from "./pages/RatgeberArticle";
import KonferenzraumAusstattung from "./pages/KonferenzraumAusstattung";
import Konferenzraumplaner from "./pages/Konferenzraumplaner";
import KonferenzraumplanerPruefliste from "./pages/KonferenzraumplanerPruefliste";
import ManagedServices from "./pages/ManagedServices";
import DigitalSignage from "./pages/DigitalSignage";
import Videokonferenzanlage from "./pages/Videokonferenzanlage";
import PartnerPage from "./pages/PartnerPage";
import RatgeberKiReadiness from "./pages/RatgeberKiReadiness";
import RatgeberRaumbuchung from "./pages/RatgeberRaumbuchung";
import { getLocalSEORoutes } from "./data/localSEO";

const queryClient = new QueryClient();

const BlogRedirect = () => {
  const { slug } = useParams<{ slug: string }>();
  return <Navigate to={`/ratgeber/${slug ?? ""}`} replace />;
};

const localRoutes = getLocalSEORoutes();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <TrailingSlashRedirect />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/leistungen" element={<Navigate to="/loesungen" replace />} />
          <Route path="/loesungen" element={<Loesungen />} />
          <Route path="/loesungen/:slug" element={<SolutionPage />} />
          <Route path="/technologien" element={<Technologien />} />
          <Route path="/finanzierung" element={<Finanzierung />} />
          <Route path="/projekte" element={<Projekte />} />
          <Route path="/projekte/:slug" element={<ProjectPage />} />
          <Route path="/ueber-uns" element={<UeberUns />} />
          <Route path="/kontakt" element={<Kontakt />} />
          <Route path="/projektanfrage" element={<Projektanfrage />} />
          <Route path="/karriere" element={<Karriere />} />
          <Route path="/karriere/:slug" element={<JobPage />} />
          <Route path="/news" element={<News />} />
          <Route path="/news/outdoor-led-wartung-servicekonzept" element={<NewsOutdoorLed />} />
          <Route path="/news/:slug" element={<NewsArticle />} />
          <Route path="/ratgeber" element={<Ratgeber />} />
          <Route path="/ratgeber/ki-readiness-av-medientechnik-2026" element={<RatgeberKiReadiness />} />
          <Route path="/ratgeber/raumbuchungssystem-konferenzraeume" element={<RatgeberRaumbuchung />} />
          <Route path="/ratgeber/:slug" element={<RatgeberArticle />} />
          {/* Alt-URLs aus dem kurzzeitigen /blog-Bereich */}
          <Route path="/blog" element={<Navigate to="/ratgeber" replace />} />
          <Route path="/blog/:slug" element={<BlogRedirect />} />
          <Route path="/konferenzraum-ausstattung" element={<KonferenzraumAusstattung />} />
          <Route path="/konferenzraumplaner" element={<Konferenzraumplaner />} />
          <Route path="/konferenzraumplaner/pruefliste" element={<KonferenzraumplanerPruefliste />} />
          <Route path="/service-wartung" element={<Navigate to="/managed-services" replace />} />
          <Route path="/managed-services" element={<ManagedServices />} />
          <Route path="/digital-signage" element={<DigitalSignage />} />
          <Route path="/videokonferenzanlage" element={<Videokonferenzanlage />} />
          <Route path="/partner/:slug" element={<PartnerPage />} />
          <Route path="/impressum" element={<Impressum />} />
          <Route path="/datenschutz" element={<Datenschutz />} />
          <Route path="/agb" element={<AGB />} />
          {localRoutes.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={<LocalSEOPage topicKey={route.topic} cityKey={route.city} />}
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
