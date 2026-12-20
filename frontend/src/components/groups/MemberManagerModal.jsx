import React, { useState } from 'react';
import { UserPlus, Trash2, Shield } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { formatPaise } from '../../utils/money';

export function MemberManagerModal({
  open,
  onClose,
  group,
  balances = [],
  currentUserId,
  isAdmin,
  onAddMember,
  onRemoveMember,
  adding = false,
  removingId = null,
}) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const balanceMap = Object.fromEntries(
    balances.map((b) => [String(b.user?._id || b.user), b.netPaise])
  );

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError('');
    try {
      await onAddMember(email.trim());
      setEmail('');
    } catch (err) {
      setError(err.message || 'Could not add member.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Manage members"
      subtitle={`Add or remove registered SmartSplit users in ${group?.name || 'this group'}.`}
      size="md"
    >
      <div className="space-y-5">
        <form onSubmit={handleAdd} className="space-y-2">
          <div className="flex gap-2">
            <div className="flex-1">
              <Input
                type="email"
                placeholder="Enter member's registered email…"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                required
              />
            </div>
            <Button type="submit" loading={adding}>
              <UserPlus className="w-4 h-4" />
              Add
            </Button>
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
        </form>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Members ({group?.members?.length || 0})
          </p>
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
            {(group?.members || []).map((m) => {
              const memberUser = m.user || {};
              const memberId = String(memberUser._id || '');
              const isSelf = memberId === String(currentUserId);
              const net = balanceMap[memberId] ?? 0;
              const canRemove = (isAdmin && !isSelf) || (isSelf && group.members.length > 1);

              return (
                <div
                  key={memberId}
                  className="flex items-center justify-between gap-3 px-4 py-3 bg-white"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={memberUser.name} color={memberUser.avatarColor} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-navy-900 truncate">
                          {memberUser.name} {isSelf && <span className="text-slate-400">(You)</span>}
                        </p>
                        {m.role === 'admin' && (
                          <Badge tone="navy" className="text-[10px] py-0 px-1.5">
                            <Shield className="w-2.5 h-2.5" />
                            Admin
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">{memberUser.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        net > 0
                          ? 'text-emerald-600'
                          : net < 0
                          ? 'text-rose-600'
                          : 'text-slate-400'
                      }`}
                    >
                      {net === 0 ? 'Settled' : formatPaise(net, { showSign: true, compact: true })}
                    </span>

                    {canRemove && (
                      <button
                        type="button"
                        disabled={removingId === memberId}
                        onClick={() => onRemoveMember(memberUser)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                        title={net !== 0 ? 'Settle balance before removing' : 'Remove member'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
