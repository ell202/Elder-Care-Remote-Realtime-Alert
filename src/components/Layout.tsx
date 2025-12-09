
import React, { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-sky-50 to-blue-100 p-4">
      <header className="w-full text-center py-8">
        <h1 className="text-3xl font-bold text-sky-800">Health Monitor</h1>
        <p className="text-gray-600 mt-2">Track, analyze, and export your health data</p>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center gap-6 max-w-md mx-auto w-full">
        {children}
      </main>
      
      <footer className="mt-8 text-center text-gray-600 text-sm">
        <p>Health Monitor &copy; 2025</p>
        <p className="mt-1">Data is stored locally on your device</p>
      </footer>
    </div>
  );
};

export default Layout;
