import mongoose from 'mongoose';
import { SETTLEMENT_METHODS } from '../utils/constants.js';

const settlementSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    toUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      validate: {
        validator: (v) => Number.isInteger(v) && v > 0,
        message: 'amountPaise must be a positive integer',
      },
    },
    method: {
      type: String,
      enum: SETTLEMENT_METHODS,
      default: 'upi',
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    settledAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

settlementSchema.pre('validate', function checkDistinctUsers(next) {
  if (String(this.fromUser) === String(this.toUser)) {
    return next(new Error('fromUser and toUser must be distinct users'));
  }
  return next();
});

settlementSchema.index({ group: 1, settledAt: -1 });
settlementSchema.index({ fromUser: 1 });
settlementSchema.index({ toUser: 1 });

export const Settlement = mongoose.model('Settlement', settlementSchema);
