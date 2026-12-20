import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      enum: [
        'group_created',
        'group_updated',
        'member_added',
        'member_removed',
        'expense_created',
        'expense_updated',
        'expense_deleted',
        'settlement_created',
        'settlement_deleted',
      ],
      required: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

activitySchema.index({ group: 1, createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema);
