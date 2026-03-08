import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Discover from "./pages/Discover";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import MyEvents from "./pages/MyEvents";
import CreateEvent from "./pages/CreateEvent";
import EditEvent from "./pages/EditEvent";
import Colleges from "./pages/Colleges";
import CollegeDetail from "./pages/CollegeDetail";
import TeamDetail from "./pages/TeamDetail";
import EditTeam from "./pages/EditTeam";
import Profile from "./pages/Profile";
import TeamMembers from "./pages/TeamMembers";
import CreateTeam from "./pages/CreateTeam";
import RequestCollege from "./pages/RequestCollege";
import NotFound from "./pages/NotFound";

const App = () => (
  <TooltipProvider>
    <Toaster />
    <Sonner />
    <Routes>
      <Route path="/" element={<Discover />} />
      <Route path="/event/:id" element={<Index />} />
      <Route path="/event/:id/edit" element={<EditEvent />} />
      <Route path="/my-events" element={<MyEvents />} />
      <Route path="/create-event" element={<CreateEvent />} />
      <Route path="/colleges" element={<Colleges />} />
      <Route path="/colleges/:id" element={<CollegeDetail />} />
      <Route path="/teams/:id" element={<TeamDetail />} />
      <Route path="/teams/:id/edit" element={<EditTeam />} />
      <Route path="/teams/:id/members" element={<TeamMembers />} />
      <Route path="/create-team" element={<CreateTeam />} />
      <Route path="/request-college" element={<RequestCollege />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/admin" element={<Admin />} />
      {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  </TooltipProvider>
);

export default App;
