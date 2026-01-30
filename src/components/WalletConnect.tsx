import { Wallet, AlertCircle } from 'lucide-react';
import { useWeb3 } from '../contexts/Web3Context';
import { shortenAddress } from '../utils/format';

export function WalletConnect() {
  const { account, isConnected, isCorrectNetwork, connect, disconnect, switchToAvalanche } = useWeb3();

  if (!isConnected) {
    return (
      <button
        onClick={connect}
        className="flex items-center gap-2 px-6 py-2.5 bg-avax-red hover:bg-avax-red-dark text-white rounded-lg font-medium transition-colors shadow-md"
      >
        <Wallet size={20} />
        Connect Wallet
      </button>
    );
  }

  if (!isCorrectNetwork) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/30 rounded-lg text-amber-500">
          <AlertCircle size={18} />
          <span className="text-sm font-medium">Wrong Network</span>
        </div>
        <button
          onClick={switchToAvalanche}
          className="px-6 py-2.5 bg-avax-red hover:bg-avax-red-dark text-white rounded-lg font-medium transition-colors shadow-md"
        >
          Switch to Avalanche
        </button>
        <button
          onClick={disconnect}
          className="px-4 py-2.5 bg-avax-gray-200 dark:bg-dark-card hover:bg-avax-gray-300 dark:hover:bg-dark-card-hover text-avax-gray-700 dark:text-dark-text border border-avax-gray-300 dark:border-dark-border rounded-lg font-medium transition-colors"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="px-4 py-2 bg-white dark:bg-dark-card border border-avax-gray-200 dark:border-dark-border rounded-lg shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span className="text-sm font-mono text-avax-gray-700 dark:text-dark-text font-medium">{shortenAddress(account)}</span>
        </div>
      </div>
      <button
        onClick={disconnect}
        className="px-4 py-2.5 bg-avax-gray-200 dark:bg-dark-card hover:bg-avax-gray-300 dark:hover:bg-dark-card-hover text-avax-gray-700 dark:text-dark-text border border-avax-gray-300 dark:border-dark-border rounded-lg font-medium transition-colors"
      >
        Disconnect
      </button>
    </div>
  );
}
