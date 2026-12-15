import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import AuthGate from "./auth/AuthGate";
import EmptyState from "./components/EmptyState";
import Rail from "./components/Rail";
import TopBar from "./components/TopBar";
import Dashboard from "./pages/Dashboard";
import ContactDetail from "./pages/ContactDetail";
import Contacts from "./pages/Contacts";
import DealDetail from "./pages/DealDetail";
import Deals from "./pages/Deals";
import Pipeline from "./pages/Pipeline";
import OrganizationDetail from "./pages/OrganizationDetail";
import Organizations from "./pages/Organizations";
import "./styles/app.css";

const newQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });

export default function App() {
  const [queryClient] = useState(newQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthGate>
          <div className="app">
            <Rail />
            <div className="shell">
              <TopBar />
              <main>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/organizations" element={<Organizations />} />
                  <Route
                    path="/organizations/:id"
                    element={<OrganizationDetail />}
                  />
                  <Route path="/contacts" element={<Contacts />} />
                  <Route path="/contacts/:id" element={<ContactDetail />} />
                  <Route path="/deals" element={<Deals />} />
                  <Route path="/deals/:id" element={<DealDetail />} />
                  <Route path="/pipeline" element={<Pipeline />} />
                  <Route
                    path="*"
                    element={<EmptyState>Page not found.</EmptyState>}
                  />
                </Routes>
              </main>
            </div>
          </div>
        </AuthGate>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
