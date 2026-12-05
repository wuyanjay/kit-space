import { Context } from 'koa'
import { notificationService } from '../services/notification.service'
import { SUCCESS_CODES } from '../utils/successCodes'
import { success } from '../utils/response'

export const notificationController = {
  async getList(ctx: Context) {
    const { page, limit, category, timeFilter, readFilter, keyword } =
      ctx.query as Record<string, string | undefined>
    const data = await notificationService.getList(String(ctx.state.user?.id), {
      page: Number(page ?? 1),
      limit: Number(limit ?? 30),
      category,
      timeFilter,
      readFilter,
      keyword,
    })
    success(ctx, data)
  },

  async markRead(ctx: Context) {
    const data = await notificationService.markRead(
      ctx.params.id,
      String(ctx.state.user?.id)
    )
    success(ctx, data)
  },

  async markAllRead(ctx: Context) {
    const body = (ctx.request.body || {}) as { category?: string }
    const data = await notificationService.markAllRead(
      String(ctx.state.user?.id),
      body.category
    )
    success(ctx, data, SUCCESS_CODES.NOTIFICATIONS_READ_ALL)
  },

  async remove(ctx: Context) {
    const data = await notificationService.remove(
      ctx.params.id,
      String(ctx.state.user?.id)
    )
    success(ctx, data)
  },

  async getUnreadCount(ctx: Context) {
    const count = await notificationService.getUnreadCount(String(ctx.state.user?.id))
    success(ctx, { count })
  },
}
