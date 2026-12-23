import mongoose, { type Document, Schema, Types } from 'mongoose';

export type ConversationType = 'direct' | 'group';

export interface IConversation extends Document {
  type: ConversationType;
  name?: string;
  members: Types.ObjectId[];
  admins: Types.ObjectId[];
  /** Sorted "<idA>:<idB>" key used to enforce uniqueness for direct chats. */
  directKey?: string;
  lastMessage?: Types.ObjectId;
  lastMessageAt?: Date;
  pinnedBy: Types.ObjectId[];
  archivedBy: Types.ObjectId[];
  mutedBy: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    type: {
      type: String,
      enum: ['direct', 'group'],
      required: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    members: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
      validate: {
        validator: (members: Types.ObjectId[]) => members.length >= 2,
        message: 'A conversation must have at least 2 members.',
      },
    },
    admins: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    directKey: {
      type: String,
      trim: true,
    },
    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: 'Message',
    },
    lastMessageAt: {
      type: Date,
    },
    pinnedBy: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    archivedBy: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    mutedBy: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

conversationSchema.pre('validate', function normalizeDirectKey(next) {
  if (this.type === 'direct' && this.members.length === 2) {
    const sorted = this.members.map((id) => id.toString()).sort();
    this.directKey = `${sorted[0]}:${sorted[1]}`;
  } else if (this.type === 'group') {
    this.directKey = undefined;
  }
  next();
});

// Prevent duplicate direct conversations
conversationSchema.index(
  { directKey: 1 },
  {
    unique: true,
    partialFilterExpression: { type: 'direct', directKey: { $type: 'string' } },
  },
);

// Fast lookup of a user's conversations sorted by most recent activity
conversationSchema.index({ members: 1, lastMessageAt: -1, updatedAt: -1 });

export const Conversation = mongoose.model<IConversation>('Conversation', conversationSchema);
