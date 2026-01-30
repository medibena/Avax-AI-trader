import { RefreshCw, Mountain, Sun, Moon } from 'lucide-react';
import { Web3Provider } from './contexts/Web3Context';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { WalletConnect } from './components/WalletConnect';
import { Stats } from './components/Stats';
import { TradesSection } from './components/TradesSection';
import { useContract } from './hooks/useContract';

function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2.5 rounded-lg transition-colors bg-avax-gray-100 hover:bg-avax-gray-200 dark:bg-dark-card dark:hover:bg-dark-card-hover border border-avax-gray-200 dark:border-dark-border"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <Sun size={20} className="text-dark-text" />
      ) : (
        <Moon size={20} className="text-avax-gray-700" />
      )}
    </button>
  );
}

function Dashboard() {
  const { trades, openTrades, stats, currentPrice, loading, refreshData } = useContract();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-avax-gray-900 dark:text-dark-text mb-2">Trading Dashboard</h2>
          <p className="text-avax-gray-600 dark:text-dark-text-secondary">AI-powered trading on Avalanche C-Chain</p>
        </div>
        <button
          onClick={refreshData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-avax-red hover:bg-avax-red-dark disabled:bg-avax-gray-300 dark:disabled:bg-dark-border text-white rounded-lg transition-colors shadow-md"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <Stats stats={stats} loading={loading} />
      <TradesSection trades={trades} openTrades={openTrades} currentPrice={currentPrice} loading={loading} />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <Web3Provider>
        <div className="min-h-screen bg-avax-gray-50 dark:bg-dark-bg transition-colors">
          <header className="border-b border-avax-gray-200 dark:border-dark-border bg-white dark:bg-dark-card sticky top-0 z-50 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-avax-red rounded-lg shadow-lg shadow-avax-red/30">
                    <Mountain className="text-white" size={28} />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-avax-gray-900 dark:text-dark-text">AVAX AI Trader</h1>
                    <p className="text-sm text-avax-red font-medium">Avalanche C-Chain</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <ThemeToggle />
                  <WalletConnect />
                </div>
              </div>
            </div>
          </header>

          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Dashboard />
          </main>

          <footer className="border-t border-avax-gray-200 dark:border-dark-border bg-white dark:bg-dark-card mt-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6">
                <p className="text-avax-gray-500 dark:text-dark-text-secondary text-sm">
                  Powered by <span className="text-avax-red font-semibold">Avalanche</span> • Every trade recorded on-chain
                </p>
                <a
                  href="https://dappit.io"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-avax-red to-avax-red-dark text-white text-xs font-semibold rounded-full hover:shadow-lg hover:shadow-avax-red/30 transition-all"
                >
                  <span>Made with</span>
                  <span className="font-bold">dAppit.io</span>
                </a>
              </div>
            </div>
          </footer>
        </div>
      </Web3Provider>
    </ThemeProvider>
  );
}

export default App;
