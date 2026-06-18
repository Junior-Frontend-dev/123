export type UserProfile = 'trong' | 'lam';

export type GameChoice = 'valorant' | 'freefire';

export interface UserStats {
  icon: string;         // 'gamepad', 'sword', 'target', 'skull', 'crown', 'zap' etc.
  valoHours: number;    // hours played
  ffHours: number;      // hours played
  totalMatches: number; // sessions matched
  statusText: string;   // short cute bio/status
}

export interface GameToggles {
  trong: boolean;
  lam: boolean;
  trongGame?: GameChoice;
  lamGame?: GameChoice;
  trongUpdatedAt?: string;
  lamUpdatedAt?: string;
}

export interface ChatMessage {
  id: string;
  sender: UserProfile | 'system';
  text: string;
  timestamp: string;
  type: 'chat' | 'system';
  gameChoice?: GameChoice; // optional game attached to system or user message
}

export interface AppState {
  gameToggles: GameToggles;
  messages: ChatMessage[];
  stats: Record<UserProfile, UserStats>;
}

