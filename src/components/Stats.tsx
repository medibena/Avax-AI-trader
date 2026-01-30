import { TrendingUp, TrendingDown, Activity, Target, DollarSign } from 'lucide-react';
import { Stats as StatsType } from '../hooks/useContract';
import { formatPnL, calculateWinRate, formatPrice } from '../utils/format';

interface StatsProps {
  stats: StatsType | null;
  loading: boolean;
}

export function Stats({ stats, loading }: StatsProps) {
  if (loading || !stats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="bg-white dark:bg-dark-card border border-avax-gray-200 dark:border-dark-border rounded-xl p-6 animate-pulse shadow-sm">
            <div className="h-20" />
          </div>
        ))}
      </div>
    );
  }

  const totalPnL = Number(stats.profit) - Number(stats.loss);
  const winRate = calculateWinRate(stats.wins, stats.losses);

  const statCards = [
    {
      title: 'Virtual Balance',
      value: formatPrice(stats.balance),
      icon: DollarSign,
      color: 'text-avax-red',
      bgColor: 'bg-avax-red/10',
      highlight: true,
    },
    {
      title: 'Total P&L',
      value: formatPnL(BigInt(totalPnL)),
      icon: totalPnL >= 0 ? TrendingUp : TrendingDown,
      color: totalPnL >= 0 ? 'text-green-500' : 'text-red-500',
      bgColor: totalPnL >= 0 ? 'bg-green-500/10 dark:bg-green-500/20' : 'bg-red-500/10 dark:bg-red-500/20',
      highlight: false,
    },
    {
      title: 'Win Rate',
      value: winRate,
      icon: Target,
      color: 'text-avax-red',
      bgColor: 'bg-avax-red/10',
      highlight: false,
    },
    {
      title: 'Total Trades',
      value: stats.total.toString(),
      icon: Activity,
      color: 'text-avax-gray-700 dark:text-dark-text',
      bgColor: 'bg-avax-gray-100 dark:bg-dark-border',
      highlight: false,
    },
    {
      title: 'Open Positions',
      value: stats.openPositions.toString(),
      icon: Activity,
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10 dark:bg-amber-500/20',
      highlight: false,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      {statCards.map((stat, index) => (
        <div
          key={index}
          className={`bg-white dark:bg-dark-card border ${stat.highlight ? 'border-avax-red/30 ring-2 ring-avax-red/10' : 'border-avax-gray-200 dark:border-dark-border'} rounded-xl p-6 hover:shadow-md dark:hover:bg-dark-card-hover transition-all shadow-sm`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`p-2.5 ${stat.bgColor} rounded-lg`}>
              <stat.icon className={stat.color} size={20} />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-avax-gray-500 dark:text-dark-text-secondary text-sm">{stat.title}</p>
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
