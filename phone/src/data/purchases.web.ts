// 웹(시안 캡처)에는 스토어가 없다. 가격은 화면이 정가로 대신한다.
import type { Plan, PlusStatus } from '@/domain/plus';
import type { BuyResult, Prices } from './purchases';

export type { BuyResult, PlanPrice, Prices } from './purchases';
export const loadPrices = async (): Promise<Prices> => ({ plans: {}, krw: true });
export const buy = async (_plan: Plan): Promise<BuyResult> => ({ error: '웹에서는 결제할 수 없어요' });
export const checkPlus = async (): Promise<PlusStatus | null> => null;
export const restore = async (): Promise<PlusStatus | null> => null;
export const manageSubscription = () => {};
