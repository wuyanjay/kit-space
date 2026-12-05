import { http } from '../instance'

import type { ApiResponse } from '../instance'

import type {
  NotificationActionItem,
  NotificationCategoryType,
  NotificationItem,
  NotificationListData,
  NotificationMutationData,
  NotificationQuery,
  NotificationSender,
  UnreadCountData,
} from './type'

export function getNotificationsAction(
  params: NotificationQuery = {},
): Promise<ApiResponse<NotificationListData>> {
  return http.get<
    ApiResponse<NotificationListData>,
    ApiResponse<NotificationListData>
  >('/notifications', { params })
}

export function markNotificationReadAction(
  notificationId: string,
): Promise<ApiResponse<NotificationMutationData>> {
  return http.patch<
    ApiResponse<NotificationMutationData>,
    ApiResponse<NotificationMutationData>
  >(`/notifications/${notificationId}/read`)
}

export function markAllNotificationsReadAction(
  category?: NotificationCategoryType,
): Promise<ApiResponse<NotificationMutationData>> {
  return http.post<
    ApiResponse<NotificationMutationData>,
    ApiResponse<NotificationMutationData>,
    { category?: NotificationCategoryType }
  >('/notifications/read-all', category ? { category } : {})
}

export function deleteNotificationAction(
  notificationId: string,
): Promise<ApiResponse<NotificationMutationData>> {
  return http.delete<
    ApiResponse<NotificationMutationData>,
    ApiResponse<NotificationMutationData>
  >(`/notifications/${notificationId}`)
}

export function getUnreadNotificationCountAction(): Promise<
  ApiResponse<UnreadCountData>
> {
  return http.get<
    ApiResponse<UnreadCountData>,
    ApiResponse<UnreadCountData>
  >('/notifications/unread-count')
}

export type {
  NotificationActionItem,
  NotificationCategoryType,
  NotificationItem,
  NotificationListData,
  NotificationMutationData,
  NotificationQuery,
  NotificationSender,
  UnreadCountData,
}
