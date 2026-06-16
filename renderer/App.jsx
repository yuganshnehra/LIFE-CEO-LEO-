import React, { useEffect } from 'react';
import useStore from './store/useStore';
import Sidebar from './components/Sidebar';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import CEO from './pages/CEO';
import History from './pages/History';
import Settings from './pages/Settings';
import CEOMessage from './components/CEOMessage';
import CheckInModal from './components/CheckInModal';

export default function App() {
  const {
    currentPage,
    isLoading,
    isFirstRun,
    showCheckInModal,
    showCEOMessage,
    ceoMessage,
    ceoMessageType,
    isGenerating,
    initApp,
    closeCEOMessage,
    setPage,
  } = useStore();

  useEffect(() => {
    initApp();

    // Listen for navigation events from main process
    if (window.api) {
      window.api.onNavigate((route) => {
        const pageMap = {
          '/dashboard': 'dashboard',
          '/ceo': 'ceo',
          '/history': 'history',
          '/settings': 'settings',
        };
        const page = pageMap[route] || 'dashboard';
        setPage(page);
      });

      window.api.onMorningBrief(() => {
        useStore.getState().loadTodayTasks();
      });
    }
  }, []);

  // Loading screen
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-bg-primary">
        <div className="text-center animate-fade-in">
          <h1 className="font-display text-4xl text-accent-gold mb-3">LIFE CEO</h1>
          <p className="font-mono text-sm text-text-secondary">Initializing your accountability system...</p>
          <div className="mt-6 w-48 h-1 bg-bg-elevated rounded-full mx-auto overflow-hidden">
            <div className="h-full bg-accent-gold rounded-full animate-pulse" style={{ width: '60%' }}></div>
          </div>
        </div>
      </div>
    );
  }

  // Onboarding — has its own loading/error states now
  if (isFirstRun || currentPage === 'onboarding') {
    return <Onboarding />;
  }

  // Render page content
  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard />;
      case 'ceo': return <CEO />;
      case 'history': return <History />;
      case 'settings': return <Settings />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-content">
        {renderPage()}
      </main>

      {/* Check-in Modal */}
      {showCheckInModal && <CheckInModal />}

      {/* CEO generating overlay — only shown OUTSIDE onboarding */}
      {isGenerating && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="text-center animate-fade-in">
            <h2 className="font-display text-2xl text-accent-gold mb-3">Your CEO is thinking...</h2>
            <p className="font-mono text-sm text-text-secondary">Analyzing your data and crafting a response</p>
            <div className="mt-6 flex justify-center gap-2">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="w-2.5 h-2.5 rounded-full bg-accent-gold"
                  style={{
                    animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CEO Message Overlay */}
      {showCEOMessage && (
        <CEOMessage
          message={ceoMessage}
          type={ceoMessageType}
          onClose={closeCEOMessage}
        />
      )}
    </div>
  );
}
