import { Document, Schema, Types, model } from 'mongoose'

export type NotificationCategory = 'system' | 'private' | 'comments'

export interface INotificationAction {
  id: string
  label: string
  primary?: boolean
}

export interface INotification extends Document {
  receiver: Types.ObjectId
  sender?: Types.ObjectId | null
  type: 'like' | 'comment' | 'follow' | 'reply' | 'system'
  category: NotificationCategory
  code: string
  title: string
  content: string
  actions: INotificationAction[]
  target?: Types.ObjectId | null
  targetType?: 'post' | 'comment' | null
  isRead: boolean
  createdAt: Date
  updatedAt: Date
}

const NotificationActionSchema = new Schema<INotificationAction>(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    primary: { type: Boolean, default: false },
  },
  { _id: false }
)

const NotificationSchema = new Schema<INotification>(
  {
    receiver: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    type: {
      type: String,
      enum: ['like', 'comment', 'follow', 'reply', 'system'],
      required: true,
    },
    category: {
      type: String,
      enum: ['system', 'private', 'comments'],
      default: 'system',
      index: true,
    },
    code: { type: String, default: 'SYSTEM' },
    title: { type: String, default: '' },
    content: { type: String, default: '' },
    actions: { type: [NotificationActionSchema], default: [] },
    target: { type: Schema.Types.ObjectId, default: null },
    targetType: { type: String, enum: ['post', 'comment', null], default: null },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
)

export const Notification = model<INotification>('Notification', NotificationSchema)
