import mongoose, { type Document, Schema, Types } from 'mongoose';

export type CallType = 'audio' | 'video';
export type CallStatus = 'completed' | 'missed' | 'rejected' | 'cancelled';

export interface ICallLog extends Document {
  conversationId: Types.ObjectId;
  callerId: Types.ObjectId;
  type: CallType;
  status: CallStatus;
  durationSeconds: number;
  createdAt: Date;
}

const callLogSchema = new Schema<ICallLog>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
    },
    callerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['audio', 'video'],
      required: true,
    },
    status: {
      type: String,
      enum: ['completed', 'missed', 'rejected', 'cancelled'],
      default: 'missed',
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

callLogSchema.index({ conversationId: 1, createdAt: -1 });

export const CallLog = mongoose.model<ICallLog>('CallLog', callLogSchema);
