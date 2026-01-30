// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title AITradingRecorder
 * @notice Records AI trading decisions on Avalanche C-Chain with virtual balance
 * @dev Paper trading system - tracks $10k virtual balance, no real token transfers
 */
contract AITradingRecorder {
    enum TradeType { LONG, SHORT }

    struct Trade {
        uint256 id;
        uint256 entryPrice;      // Entry price in USD (scaled by 1e8)
        uint256 exitPrice;       // Exit price in USD (scaled by 1e8)
        uint256 positionSize;    // Position size in AVAX (scaled by 1e18)
        uint256 usdAmount;       // USD spent on this trade (scaled by 1e8)
        uint256 entryTimestamp;
        uint256 exitTimestamp;
        int256 profitLoss;       // P&L in USD (scaled by 1e8)
        TradeType tradeType;
        string aiReasoning;      // Why the AI made this trade
        bool isOpen;
    }

    // State variables
    address public botAddress;
    address public owner;
    Trade[] public trades;
    uint256 public totalProfit;
    uint256 public totalLoss;
    uint256 public winCount;
    uint256 public lossCount;
    uint256 public virtualBalance;                           // Current virtual balance (1e8 scaled)
    uint256 public constant STARTING_BALANCE = 1000000000000; // $10,000 (1e8 scale)

    // Events
    event TradeOpened(
        uint256 indexed tradeId,
        uint256 entryPrice,
        uint256 positionSize,
        uint256 usdAmount,
        TradeType tradeType,
        string aiReasoning,
        uint256 timestamp
    );

    event TradeClosed(
        uint256 indexed tradeId,
        uint256 exitPrice,
        int256 profitLoss,
        uint256 timestamp
    );

    event BalanceUpdated(
        uint256 newBalance,
        int256 change,
        uint256 timestamp
    );

    event BotAddressUpdated(address indexed oldBot, address indexed newBot);

    // Modifiers
    modifier onlyBot() {
        require(msg.sender == botAddress, "Only bot can call this");
        _;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    constructor(address _botAddress) {
        owner = msg.sender;
        botAddress = _botAddress;
        virtualBalance = STARTING_BALANCE; // Initialize with $10,000
    }

    /**
     * @notice Opens a new trade with virtual balance
     * @param _entryPrice Entry price in USD (scaled by 1e8)
     * @param _usdAmount USD amount to spend on this trade (scaled by 1e8)
     * @param _tradeType LONG or SHORT
     * @param _aiReasoning AI's reasoning for this trade
     */
    function openTrade(
        uint256 _entryPrice,
        uint256 _usdAmount,
        TradeType _tradeType,
        string memory _aiReasoning
    ) external onlyBot returns (uint256) {
        require(_usdAmount <= virtualBalance, "Insufficient virtual balance");
        require(_usdAmount > 0, "USD amount must be greater than 0");

        uint256 tradeId = trades.length;

        // Calculate AVAX position size from USD amount
        // positionSize (1e18) = (usdAmount (1e8) * 1e18) / entryPrice (1e8)
        uint256 positionSize = (_usdAmount * 1e18) / _entryPrice;

        // Deduct USD from virtual balance
        virtualBalance -= _usdAmount;

        Trade memory newTrade = Trade({
            id: tradeId,
            entryPrice: _entryPrice,
            exitPrice: 0,
            positionSize: positionSize,
            usdAmount: _usdAmount,
            entryTimestamp: block.timestamp,
            exitTimestamp: 0,
            profitLoss: 0,
            tradeType: _tradeType,
            aiReasoning: _aiReasoning,
            isOpen: true
        });

        trades.push(newTrade);

        emit TradeOpened(
            tradeId,
            _entryPrice,
            positionSize,
            _usdAmount,
            _tradeType,
            _aiReasoning,
            block.timestamp
        );

        emit BalanceUpdated(
            virtualBalance,
            -int256(_usdAmount),
            block.timestamp
        );

        return tradeId;
    }

    /**
     * @notice Closes an existing trade and updates virtual balance
     * @param _tradeId ID of the trade to close
     * @param _exitPrice Exit price in USD (scaled by 1e8)
     */
    function closeTrade(uint256 _tradeId, uint256 _exitPrice) external onlyBot {
        require(_tradeId < trades.length, "Trade does not exist");
        Trade storage trade = trades[_tradeId];
        require(trade.isOpen, "Trade already closed");

        trade.exitPrice = _exitPrice;
        trade.exitTimestamp = block.timestamp;
        trade.isOpen = false;

        // Calculate P&L
        int256 priceDiff;
        if (trade.tradeType == TradeType.LONG) {
            priceDiff = int256(_exitPrice) - int256(trade.entryPrice);
        } else {
            priceDiff = int256(trade.entryPrice) - int256(_exitPrice);
        }

        // P&L = (price change % * USD amount)
        // Using usdAmount instead of positionSize to avoid decimal mismatches
        trade.profitLoss = (priceDiff * int256(trade.usdAmount)) / int256(trade.entryPrice);

        // Update virtual balance: return original USD + P&L
        int256 balanceChange = int256(trade.usdAmount) + trade.profitLoss;

        // Handle negative balance change safely
        if (balanceChange >= 0) {
            virtualBalance += uint256(balanceChange);
        } else {
            uint256 absChange = uint256(-balanceChange);
            if (absChange <= virtualBalance) {
                virtualBalance -= absChange;
            } else {
                virtualBalance = 0; // Prevent underflow
            }
        }

        // Update statistics
        if (trade.profitLoss > 0) {
            totalProfit += uint256(trade.profitLoss);
            winCount++;
        } else if (trade.profitLoss < 0) {
            totalLoss += uint256(-trade.profitLoss);
            lossCount++;
        }

        emit TradeClosed(_tradeId, _exitPrice, trade.profitLoss, block.timestamp);
        emit BalanceUpdated(virtualBalance, balanceChange, block.timestamp);
    }

    /**
     * @notice Gets current virtual balance
     */
    function getBalance() external view returns (uint256) {
        return virtualBalance;
    }

    /**
     * @notice Updates the bot address
     * @param _newBotAddress New bot address
     */
    function updateBotAddress(address _newBotAddress) external onlyOwner {
        address oldBot = botAddress;
        botAddress = _newBotAddress;
        emit BotAddressUpdated(oldBot, _newBotAddress);
    }

    /**
     * @notice Gets total number of trades
     */
    function getTotalTrades() external view returns (uint256) {
        return trades.length;
    }

    /**
     * @notice Gets trade details by ID
     */
    function getTrade(uint256 _tradeId) external view returns (Trade memory) {
        require(_tradeId < trades.length, "Trade does not exist");
        return trades[_tradeId];
    }

    /**
     * @notice Gets all open trades
     */
    function getOpenTrades() external view returns (Trade[] memory) {
        uint256 openCount = 0;
        for (uint256 i = 0; i < trades.length; i++) {
            if (trades[i].isOpen) {
                openCount++;
            }
        }

        Trade[] memory openTrades = new Trade[](openCount);
        uint256 index = 0;
        for (uint256 i = 0; i < trades.length; i++) {
            if (trades[i].isOpen) {
                openTrades[index] = trades[i];
                index++;
            }
        }

        return openTrades;
    }

    /**
     * @notice Gets recent trades (last N trades)
     */
    function getRecentTrades(uint256 _count) external view returns (Trade[] memory) {
        uint256 count = _count;
        if (count > trades.length) {
            count = trades.length;
        }

        Trade[] memory recentTrades = new Trade[](count);
        uint256 startIndex = trades.length - count;

        for (uint256 i = 0; i < count; i++) {
            recentTrades[i] = trades[startIndex + i];
        }

        return recentTrades;
    }

    /**
     * @notice Gets trading statistics including virtual balance
     */
    function getStats() external view returns (
        uint256 total,
        uint256 wins,
        uint256 losses,
        uint256 profit,
        uint256 loss,
        uint256 openPositions,
        uint256 balance
    ) {
        uint256 openCount = 0;
        for (uint256 i = 0; i < trades.length; i++) {
            if (trades[i].isOpen) {
                openCount++;
            }
        }

        return (
            trades.length,
            winCount,
            lossCount,
            totalProfit,
            totalLoss,
            openCount,
            virtualBalance
        );
    }
}
