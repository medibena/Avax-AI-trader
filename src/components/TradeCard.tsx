import { useState } from 'react';
import { ArrowUp, ArrowDown, Brain, Calendar, DollarSign, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { Trade } from '../hooks/useContract';
import { formatPrice, formatAvax, formatPnL, formatTimestamp, formatTradeType } from '../utils/format';

interface TradeCardProps {
  trade: Trade;
  currentPrice?: bigint;
}

export function TradeCard({ trade, currentPrice }: TradeCardProps) {
  const [expanded, setExpanded] = useState(false);
  const isLong = Number(trade.tradeType) === 0;

  // Calculate unrealized PnL for open positions
  let displayPnL = trade.profitLoss;
  if (trade.isOpen && currentPrice && currentPrice > 0n) {
    const entryPrice = Number(trade.entryPrice) / 1e8;
    const currPrice = Number(currentPrice) / 1e8;
    const positionUsd = Number(trade.usdAmount) / 1e8;
    const priceChangePercent = (currPrice - entryPrice) / entryPrice;
    const unrealizedPnL = isLong
      ? priceChangePercent * positionUsd
      : -priceChangePercent * positionUsd;
    displayPnL = BigInt(Math.floor(unrealizedPnL * 1e8));
  }

  const isProfitable = displayPnL > 0n;

  // Truncate reasoning to ~50 characters
  const reasoning = trade.aiReasoning || '';
  const truncatedReasoning = reasoning.length > 80
    ? reasoning.slice(0, 80).trim() + '...'
    : reasoning;
  const needsTruncation = reasoning.length > 80;

  return (
    <div className="bg-white dark:bg-dark-card border border-avax-gray-200 dark:border-dark-border rounded-xl p-6 hover:shadow-lg dark:hover:bg-dark-card-hover transition-all shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 ${isLong ? 'bg-green-500/10 dark:bg-green-500/20' : 'bg-red-500/10 dark:bg-red-500/20'} rounded-lg`}>
            {isLong ? (
              <ArrowUp className="text-green-500" size={20} />
            ) : (
              <ArrowDown className="text-red-500" size={20} />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-avax-gray-900 dark:text-dark-text">
                {formatTradeType(trade.tradeType)}
              </h3>
              {trade.isOpen && (
                <span className="px-2 py-0.5 bg-avax-red text-white text-xs font-medium rounded">
                  OPEN
                </span>
              )}
            </div>
            <p className="text-sm text-avax-gray-500 dark:text-dark-text-secondary">Trade #{trade.id.toString()}</p>
          </div>
        </div>
        <div className={`px-3 py-1.5 rounded-lg ${isProfitable ? 'bg-green-500/10 dark:bg-green-500/20 text-green-500' : 'bg-red-500/10 dark:bg-red-500/20 text-red-500'}`}>
          <div className="text-right">
            <span className="text-sm font-semibold">{formatPnL(displayPnL)}</span>
            {trade.isOpen && (
              <div className="text-xs opacity-75">Unrealized</div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-avax-gray-500 dark:text-dark-text-secondary flex items-center gap-2">
            <DollarSign size={16} />
            Entry Price
          </span>
          <span className="font-mono text-avax-gray-900 dark:text-dark-text font-medium">{formatPrice(trade.entryPrice)}</span>
        </div>
        {!trade.isOpen && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-avax-gray-500 dark:text-dark-text-secondary flex items-center gap-2">
              <DollarSign size={16} />
              Exit Price
            </span>
            <span className="font-mono text-avax-gray-900 dark:text-dark-text font-medium">{formatPrice(trade.exitPrice)}</span>
          </div>
        )}
        <div className="flex items-center justify-between text-sm">
          <span className="text-avax-gray-500 dark:text-dark-text-secondary">Position Size</span>
          <span className="font-mono text-avax-gray-900 dark:text-dark-text font-medium">{formatAvax(trade.positionSize)}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-avax-gray-500 dark:text-dark-text-secondary flex items-center gap-2">
            <Calendar size={16} />
            Entry Time
          </span>
          <span className="text-avax-gray-700 dark:text-dark-text-secondary">{formatTimestamp(trade.entryTimestamp)}</span>
        </div>
      </div>

      <div className="pt-3 pb-4 border-t border-avax-gray-200 dark:border-dark-border">
        <a
          href={`https://snowtrace.io/address/${import.meta.env.VITE_CONTRACT_ADDRESS}#events`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-sm text-avax-red hover:text-avax-red-light transition-colors font-medium"
        >
          <ExternalLink size={14} />
          <span>View on Snowtrace</span>
        </a>
      </div>

      <div className="pt-4 border-t border-avax-gray-200 dark:border-dark-border">
        <div className="flex items-start gap-2 mb-2">
          <Brain className="text-avax-red mt-0.5" size={16} />
          <span className="text-sm font-medium text-avax-red">AI Reasoning</span>
        </div>
        <p className="text-sm text-avax-gray-600 dark:text-dark-text-secondary leading-relaxed">
          {expanded ? reasoning : truncatedReasoning}
        </p>
        {needsTruncation && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 mt-2 text-xs text-avax-red hover:text-avax-red-light transition-colors font-medium"
          >
            {expanded ? (
              <>
                <ChevronUp size={14} />
                Show less
              </>
            ) : (
              <>
                <ChevronDown size={14} />
                Read more
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
