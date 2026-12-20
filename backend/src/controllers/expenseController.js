import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  listExpensesForUser,
  updateExpense,
} from '../services/expenseService.js';

export const list = asyncHandler(async (req, res) => {
  const expenses = await listExpensesForUser({
    userId: req.user._id,
    groupId: req.query.groupId,
    category: req.query.category,
    splitType: req.query.splitType,
    search: req.query.search,
    limit: req.query.limit,
  });
  res.json({ success: true, expenses });
});

export const getOne = asyncHandler(async (req, res) => {
  const expense = await getExpenseById(req.params.expenseId, req.user._id);
  res.json({ success: true, expense });
});

export const create = asyncHandler(async (req, res) => {
  const expense = await createExpense({ actor: req.user, payload: req.body });
  res.status(201).json({ success: true, expense });
});

export const update = asyncHandler(async (req, res) => {
  const expense = await updateExpense({
    expenseId: req.params.expenseId,
    actor: req.user,
    updates: req.body,
  });
  res.json({ success: true, expense });
});

export const remove = asyncHandler(async (req, res) => {
  await deleteExpense({ expenseId: req.params.expenseId, actor: req.user });
  res.json({ success: true, message: 'Expense deleted successfully.' });
});
