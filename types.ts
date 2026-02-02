
export enum Side {
  LONG = 'LONG',
  SHORT = 'SHORT'
}

export enum OrderType {
  MARKET = 'MARKET',
  LIMIT = 'LIMIT',
  STOP_MARKET = 'STOP_MARKET',
  STOP_LIMIT = 'STOP_LIMIT'
}

export interface Trade {
  id: string;
  symbol: string;
  side: Side;
  orderType: OrderType;
  entryPrice: number;
  exitPrice: number;
  quantity: number;
  pnl: number;
  fee: number;
  feeType: 'MAKER' | 'TAKER';
  openTime: number;
  closeTime: number;
  notes: string;
}

export interface AnalyticsSummary {
  totalPnL: number;
  winRate: number;
  totalTrades: number;
  totalVolume: number;
  totalFees: number;
  avgTradeDuration: number;
  longShortRatio: number;
  largestGain: number;
  largestLoss: number;
  avgWin: number;
  avgLoss: number;
  profitFactor: number;
  makerFees: number;
  takerFees: number;
}

export interface TimeFrameStats {
  timestamp: number;
  pnl: number;
  cumulativePnL: number;
  drawdown: number;
}

export interface HourlyPerformance {
  hour: number;
  pnl: number;
  count: number;
}

export interface SessionPerformance {
  session: 'ASIA' | 'LONDON' | 'NEW YORK' | 'OTHER';
  pnl: number;
  winRate: number;
}
