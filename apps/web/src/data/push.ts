import { supabase } from './supabase';
import type { PushKeys } from '../platform/push';

/** 알림 받을 주소를 서버에 적는다(누구인지는 저장하지 않는다) */
export async function savePushSubscription(k: PushKeys): Promise<void> {
  const { error } = await supabase.rpc('push_subscribe', { p_endpoint: k.endpoint, p_p256dh: k.p256dh, p_auth: k.auth });
  if (error) throw error;
}

/** 알림을 끄면 서버에서도 지운다 */
export async function deletePushSubscription(endpoint: string): Promise<void> {
  const { error } = await supabase.rpc('push_unsubscribe', { p_endpoint: endpoint });
  if (error) throw error;
}
