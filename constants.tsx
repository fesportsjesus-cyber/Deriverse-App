
import { Trade, Side, OrderType } from './types';

export const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'ARBUSDT', 'OPUSDT', 'LINKUSDT'];

export const generateMockTrades = (count: number = 50): Trade[] => {
  const trades: Trade[] = [];
  let currentTime = Date.now() - (30 * 24 * 60 * 60 * 1000); // 30 days ago

  for (let i = 0; i < count; i++) {
    const symbol = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
    const side = Math.random() > 0.5 ? Side.LONG : Side.SHORT;
    const orderType = Math.random() > 0.7 ? OrderType.LIMIT : OrderType.MARKET;
    const entryPrice = 20000 + Math.random() * 40000;
    const pnlPercent = (Math.random() - 0.45) * 0.1; // Slightly bias towards profit
    const exitPrice = side === Side.LONG ? entryPrice * (1 + pnlPercent) : entryPrice * (1 - pnlPercent);
    const quantity = 0.1 + Math.random() * 2;
    const pnl = (exitPrice - entryPrice) * quantity * (side === Side.LONG ? 1 : -1);
    const feeType = Math.random() > 0.5 ? 'MAKER' : 'TAKER';
    const fee = (entryPrice * quantity * 0.0005) + (exitPrice * quantity * (feeType === 'MAKER' ? 0.0002 : 0.0005));
    
    const duration = (Math.random() * 12 + 1) * 3600000; // 1-13 hours
    const openTime = currentTime;
    const closeTime = openTime + duration;
    
    trades.push({
      id: `trade-${i}`,
      symbol,
      side,
      orderType,
      entryPrice,
      exitPrice,
      quantity,
      pnl,
      fee,
      feeType,
      openTime,
      closeTime,
      notes: ''
    });

    currentTime += (Math.random() * 18 + 6) * 3600000; // Next trade 6-24 hours later
  }

  return trades.sort((a, b) => b.closeTime - a.closeTime);
};
