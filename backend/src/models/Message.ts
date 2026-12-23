import mongoose, { type Document, Schema, Types } from 'mongoose';

export type MessageType = 'text' | 'image' | 'file' | 'system';
export type DeliveryStatus = 'sent' | 'delivered' | 'read';

export interface IMessageReaction {
  emoji: string;
  userId: Types.ObjectId;
}

export interface IMessage extends Document {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  content: string;
  type: MessageType;
  status: DeliveryStatus;
  readBy: Types.ObjectId[];
  clientMessageId?: string;
  originalName?: string;
  mimeType?: string;
  replyTo?: Types.ObjectId;
  editedAt?: Date;
  deletedFor: Types.ObjectId[];
  deletedForEveryone?: boolean;
  forwardedFrom?: Types.ObjectId;
  reactions: IMessageReaction[];
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    type: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text',
    },
    status: {
      type: String,
      enum: ['sent', 'delivered', 'read'],
      default: 'sent',
    },
    readBy: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    clientMessageId: {
      type: String,
      trim: true,
      maxlength: 128,
    },
    originalName: {
      type: String,
      trim: true,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      trim: true,
      maxlength: 128,
    },
    replyTo: {
      type: Schema.Types.ObjectId,
      ref: 'Message',
    },
    editedAt: {
      type: Date,
    },
    deletedFor: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    deletedForEveryone: {
      type: Boolean,
      default: false,
    },
    forwardedFrom: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
    },
    reactions: {
      type: [
        {
          _id: false,
          emoji: { type: String, required: true, trim: true, maxlength: 16 },
          userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

// Fast reverse-chronological message pagination per conversation
messageSchema.index({ conversationId: 1, createdAt: -1 });

// Prevent duplicate message submissions from the same sender in a conversation
messageSchema.index(
  { conversationId: 1, senderId: 1, clientMessageId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientMessageId: { $type: 'string' } },
  },
);

export const Message = mongoose.model<IMessage>('Message', messageSchema);
