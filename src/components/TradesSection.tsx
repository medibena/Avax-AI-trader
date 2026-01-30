import { Trade } from '../hooks/useContract';
import { TradeCard } from './TradeCard';
import { Activity } from 'lucide-react';

interface TradesSectionProps {
  trades: Trade[];
  openTrades: Trade[];
  currentPrice: bigint;
  loading: boolean;
}

export function TradesSection({ trades, openTrades, currentPrice, loading }: TradesSectionProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white dark:bg-dark-card border border-avax-gray-200 dark:border-dark-border rounded-xl p-6 animate-pulse shadow-sm">
            <div className="h-40" />
          </div>
        ))}
      </div>
    );
  }

  if (trades.length === 0) {
    return (
      <div className="bg-white dark:bg-dark-card border border-avax-gray-200 dark:border-dark-border rounded-xl p-12 text-center shadow-sm">
        <Activity className="mx-auto mb-4 text-avax-gray-400 dark:text-dark-text-muted" size={48} />
        <h3 className="text-xl font-semibold text-avax-gray-700 dark:text-dark-text mb-2">No Trades Yet</h3>
        <p className="text-avax-gray-500 dark:text-dark-text-secondary">Waiting for the AI bot to make its first trade...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {openTrades.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold text-avax-gray-900 dark:text-dark-text mb-4 flex items-center gap-2">
            <div className="w-2 h-2 bg-avax-red rounded-full animate-pulse" />
            Open Positions
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {openTrades.map((trade) => (
              <TradeCard key={trade.id.toString()} trade={trade} currentPrice={currentPrice} />
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-2xl font-bold text-avax-gray-900 dark:text-dark-text mb-4">Recent Trades</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...trades].reverse().map((trade) => (
            <TradeCard key={trade.id.toString()} trade={trade} />
          ))}
        </div>
      </div>
    </div>
  );
}
