import mongoose from 'mongoose';
import { EXPENSE_CATEGORIES, SPLIT_TYPES } from '../utils/constants.js';

const participantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sharePaise: {
      type: Number,
      required: true,
      validate: {
        validator: (v) => Number.isInteger(v) && v >= 0,
        message: 'sharePaise must be a non-negative integer',
      },
    },
    percentageBps: {
      type: Number,
      default: null,
      validate: {
        validator: (v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 10000),
        message: 'percentageBps must be an integer between 0 and 10000',
      },
    },
    weight: {
      type: Number,
      default: null,
      min: 0,
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    amountPaise: {
      type: Number,
      required: true,
      validate: {
        validator: (v) => Number.isInteger(v) && v > 0,
        message: 'amountPaise must be a positive integer',
      },
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: 'other',
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    payer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    splitType: {
      type: String,
      enum: SPLIT_TYPES,
      required: true,
    },
    participants: {
      type: [participantSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Expense must have at least one participant',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    aiAssisted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

expenseSchema.pre('validate', function enforceInvariants(next) {
  const seen = new Set();
  let sum = 0;
  for (const p of this.participants || []) {
    const uid = String(p.user);
    if (seen.has(uid)) {
      return next(new Error('Duplicate participant detected in expense'));
    }
    seen.add(uid);
    sum += p.sharePaise || 0;
  }
  if (sum !== this.amountPaise) {
    return next(
      new Error(`Participant shares (${sum} paise) must exactly equal amountPaise (${this.amountPaise} paise)`)
    );
  }
  return next();
});

expenseSchema.index({ group: 1, date: -1 });
expenseSchema.index({ 'participants.user': 1, date: -1 });
expenseSchema.index({ payer: 1, date: -1 });
expenseSchema.index({ category: 1, date: -1 });

export const Expense = mongoose.model('Expense', expenseSchema);
