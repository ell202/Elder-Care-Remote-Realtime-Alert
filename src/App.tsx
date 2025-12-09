
import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Export from "./pages/Export";
import Devices from "./pages/Devices";
import NotFound from "./pages/NotFound";
import Predictions from "./pages/Predictions";
import PatientMonitoring from "./pages/PatientMonitoring";
import AlertsTest from "./pages/AlertsTest";
import AlertMonitor from "./components/AlertMonitor";

// Create a client
const queryClient = new QueryClient();

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <TooltipProvider>
          <React.StrictMode>
            <Toaster />
            <Sonner />
            <AlertMonitor />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/history" element={<History />} />
              <Route path="/export" element={<Export />} />
              <Route path="/devices" element={<Devices />} />
              <Route path="/predictions" element={<Predictions />} />
              <Route path="/patients" element={<PatientMonitoring />} />
              <Route path="/alerts-test" element={<AlertsTest />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </React.StrictMode>
        </TooltipProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
