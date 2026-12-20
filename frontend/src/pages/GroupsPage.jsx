import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Users, ArrowRight, Home, Plane, Utensils, Zap, PartyPopper, Folder } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/Skeleton';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { Avatar } from '../components/ui/Avatar';
import { GroupModal } from '../components/groups/GroupModal';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { groupService } from '../services/groupService';
import { formatPaise } from '../utils/money';
import { extractErrorMessage } from '../utils/error';

const GROUP_ICONS = {
  home: Home,
  trip: Plane,
  food: Utensils,
  utilities: Zap,
  event: PartyPopper,
  other: Folder,
};

export function GroupsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => groupService.list(), []);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const groups = data?.groups || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q)
    );
  }, [groups, search]);

  const handleCreate = async (payload) => {
    setSaving(true);
    try {
      await groupService.create(payload);
      toast.success('Group created successfully!');
      setModalOpen(false);
      reload();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Groups"
      subtitle="Manage your shared trips, flatmates, and expense circles."
    >
      <div className="space-y-6">
        <ErrorBanner message={error} onRetry={reload} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:w-80">
            <Input
              icon={Search}
              placeholder="Search groups…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Create group
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : !filtered.length ? (
          <Card>
            <EmptyState
              icon={Users}
              title={search ? 'No matching groups' : 'No groups yet'}
              description={
                search
                  ? 'Try a different search term.'
                  : 'Create your first group to start tracking shared expenses and simplifying debts.'
              }
              action={
                !search && (
                  <Button onClick={() => setModalOpen(true)}>
                    <Plus className="w-4 h-4" />
                    Create your first group
                  </Button>
                )
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((g) => {
              const Icon = GROUP_ICONS[g.category] || Folder;
              const net = g.userNetBalancePaise || 0;
              return (
                <Link key={g._id} to={`/groups/${g._id}`} className="group block">
                  <Card hover className="h-full flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="w-11 h-11 rounded-xl bg-navy-900 text-emerald-400 flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <Badge
                          tone={net > 0 ? 'emerald' : net < 0 ? 'rose' : 'slate'}
                          dot
                          className="tabular-nums"
                        >
                          {net === 0
                            ? 'Settled up'
                            : net > 0
                            ? `Owed ${formatPaise(net, { compact: true })}`
                            : `Owe ${formatPaise(Math.abs(net), { compact: true })}`}
                        </Badge>
                      </div>

                      <h3 className="text-lg font-bold text-navy-900 group-hover:text-emerald-700 transition-colors truncate">
                        {g.name}
                      </h3>
                      <p className="text-sm text-slate-500 mt-1 line-clamp-2 min-h-[2.5rem]">
                        {g.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div className="flex items-center -space-x-2">
                        {(g.members || []).slice(0, 4).map((m) => (
                          <Avatar
                            key={m.user?._id}
                            name={m.user?.name}
                            color={m.user?.avatarColor}
                            size="xs"
                          />
                        ))}
                        {(g.members?.length || 0) > 4 && (
                          <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                            +{g.members.length - 4}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-navy-900 tabular-nums">
                          {formatPaise(g.totalSpendPaise || 0, { compact: true })}
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-emerald-600 transition-all" />
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <GroupModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
        loading={saving}
      />
    </AppShell>
  );
}
