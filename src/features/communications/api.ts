import { api } from '@/core/api/client';

export interface Announcement {
  readonly id: string;
  readonly reference: string | null;
  readonly title: { readonly am?: string; readonly en?: string } | string;
  readonly content: string;
  readonly priority: 'normal' | 'important' | 'urgent' | 'critical';
  readonly status: 'draft' | 'pending_approval' | 'approved' | 'published' | 'withdrawn' | 'archived';
  readonly requires_acknowledgement: boolean;
  readonly created_at: string;
  readonly published_at?: string | null;
}

interface AnnouncementList {
  readonly items: readonly Announcement[];
  readonly pagination: { readonly page: number; readonly per_page: number; readonly total: number };
}

export function listAnnouncements(): Promise<AnnouncementList> {
  return api.get<AnnouncementList>('/api/announcements');
}

export function createAnnouncement(input: {
  title: { am?: string; en?: string };
  content: string;
  content_locale: 'am' | 'en';
  priority: Announcement['priority'];
  requires_acknowledgement: boolean;
  recipient_ids: number[];
}): Promise<{ id: string; status: string }> {
  return api.post<{ id: string; status: string }>('/api/announcements', input);
}

export function submitAnnouncement(id: string): Promise<unknown> {
  return api.post(`/api/announcements/${encodeURIComponent(id)}/submit`);
}

export function approveAnnouncement(id: string): Promise<unknown> {
  return api.post(`/api/announcements/${encodeURIComponent(id)}/approve`);
}

export function publishAnnouncement(id: string): Promise<unknown> {
  return api.post(`/api/announcements/${encodeURIComponent(id)}/publish`);
}


export interface CommunicationNotification {
  readonly id: string;
  readonly title: string | { readonly am?: string; readonly en?: string };
  readonly body: string | { readonly am?: string; readonly en?: string } | null;
  readonly category: string;
  readonly priority: string;
  readonly is_read: boolean;
  readonly created_at: string;
}

export interface NotificationInbox {
  readonly items: readonly CommunicationNotification[];
  readonly pagination: { readonly page: number; readonly per_page: number; readonly total: number };
  readonly unread_count: number;
}

export function listNotifications(): Promise<NotificationInbox> {
  return api.get<NotificationInbox>('/api/notifications');
}

export function markNotificationRead(id: string): Promise<{ id: string; is_read: boolean; unread_count: number }> {
  return api.post<{ id: string; is_read: boolean; unread_count: number }>(`/api/notifications/${encodeURIComponent(id)}/read`);
}

export function markAllNotificationsRead(): Promise<{ updated: number; unread_count: number }> {
  return api.post<{ updated: number; unread_count: number }>('/api/notifications/read-all');
}

export interface ConversationParticipant {
  readonly id: number;
  readonly first_name_am: string | null;
  readonly first_name_en: string | null;
}

export interface ConversationMessage {
  readonly id: string;
  readonly sender_id: number;
  readonly first_name_am?: string | null;
  readonly first_name_en?: string | null;
  readonly body: string;
  readonly created_at: string;
}

export interface ConversationSummary {
  readonly id: string;
  readonly kind: 'direct' | 'group';
  readonly title: string | null;
  readonly participants: readonly ConversationParticipant[];
  readonly last_message: ConversationMessage | null;
  readonly unread_count: number;
  readonly last_message_at: string | null;
}

export interface ConversationInbox {
  readonly can_create_conversation: boolean;
  readonly items: readonly ConversationSummary[];
  readonly pagination: { readonly page: number; readonly per_page: number; readonly total: number };
}

export interface ConversationDetail {
  readonly can_send_messages: boolean;
  readonly can_manage_participants: boolean;
  readonly conversation: { readonly id: string; readonly kind: 'direct' | 'group'; readonly title: string | null };
  readonly participants: readonly ConversationParticipant[];
  readonly messages: readonly ConversationMessage[];
  readonly pagination: { readonly page: number; readonly per_page: number; readonly total: number };
}

export function listConversations(): Promise<ConversationInbox> {
  return api.get<ConversationInbox>('/api/conversations');
}

export function getConversation(id: string): Promise<ConversationDetail> {
  return api.get<ConversationDetail>(`/api/conversations/${encodeURIComponent(id)}`);
}

export function createConversation(input: {
  kind: 'direct' | 'group';
  title?: string;
  participant_ids: number[];
}): Promise<{ id: string; kind: 'direct' | 'group' }> {
  return api.post<{ id: string; kind: 'direct' | 'group' }>('/api/conversations', input);
}

export function sendConversationMessage(id: string, body: string): Promise<ConversationMessage> {
  return api.post<ConversationMessage>(`/api/conversations/${encodeURIComponent(id)}/messages`, { body });
}

export function markConversationRead(id: string): Promise<{ read: boolean }> {
  return api.post<{ read: boolean }>(`/api/conversations/${encodeURIComponent(id)}/read`);
}

export function addConversationParticipants(id: string, participantIds: number[]): Promise<{ added: number }> {
  return api.post<{ added: number }>(`/api/conversations/${encodeURIComponent(id)}/participants`, { participant_ids: participantIds });
}

export function leaveConversation(id: string): Promise<{ left: boolean }> {
  return api.post<{ left: boolean }>(`/api/conversations/${encodeURIComponent(id)}/leave`);
}
