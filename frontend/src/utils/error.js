export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  const data = err.response?.data;
  if (data?.message) return data.message;
  if (data?.error?.message) return data.error.message;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(', ');
  }
  if (err.message === 'Network Error') {
    return 'Cannot reach the SmartSplit API server. Ensure the backend is running.';
  }
  return err.message || fallback;
}
