import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MapPin, Navigation, Package, ShieldAlert, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { formatInr, formatWeight } from '../shared/pricing';
import type { OrderWithDetails } from '../shared/types';

export function RiderDashboardPage() {
  const { profile, realtimeTick, notify } = useApp();
  const [tasks, setTasks] = useState<OrderWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [proofNotes, setProofNotes] = useState<Record<string, string>>({});

  const loadTasks = useCallback(async () => {
    if (!profile || profile.role !== 'rider') {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<{ tasks: OrderWithDetails[] }>('/api/rider/tasks');
      setTasks(res.tasks);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks, realtimeTick]);

  const handleAction = async (
    orderId: string,
    action: 'picked_up' | 'out_for_delivery' | 'delivered',
  ) => {
    try {
      await apiFetch(`/api/rider/tasks/${orderId}/update`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          deliveryProofNote:
            proofNotes[orderId] || 'Handed chilled insulated pack directly to household member.',
        }),
      });
      notify(`Delivery status updated: ${action.replace(/_/g, ' ')}.`, 'success');
      await loadTasks();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  if (!profile || profile.role !== 'rider') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="rounded-2xl glass-panel p-10 space-y-4">
          <ShieldAlert className="w-12 h-12 text-amber-300 mx-auto" />
          <h1 className="font-display text-2xl font-extrabold text-white">
            Delivery Rider Account Required
          </h1>
          <p className="text-sm text-slate-300">
            Sign in with the Mangalore Rider demo account (Karthik Poojary) to manage chilled harbour pickups and doorstep deliveries.
          </p>
          <Link
            to="/auth"
            className="inline-block px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] font-bold text-sm"
          >
            Switch to Rider Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <div className="rounded-2xl glass-panel border-teal-400/20 p-6 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-teal-300 inline-flex items-center gap-1.5">
            <Truck className="w-4 h-4" /> Mangalore Chilled Fleet
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Rider Delivery Tasks
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Active Rider: <strong className="text-white">{profile.fullName}</strong> · {profile.phone}
          </p>
        </div>
        <div className="text-right">
          <div className="font-mono-tabular text-3xl font-extrabold text-teal-300">{tasks.length}</div>
          <div className="text-xs text-slate-400">Assigned Tasks</div>
        </div>
      </div>

      {loading ? (
        <div className="h-56 rounded-2xl glass-panel animate-pulse" />
      ) : tasks.length === 0 ? (
        <div className="rounded-2xl glass-panel p-10 text-center text-sm text-slate-400">
          No pickup or delivery tasks assigned right now. Orders appear here as soon as a fisherman marks packing proof ready!
        </div>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <article
              key={task.id}
              data-testid={`rider-task-${task.orderCode}`}
              className="rounded-2xl glass-panel p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sky-200/12">
                <div>
                  <span className="font-mono-tabular font-extrabold text-lg text-white">
                    {task.orderCode}
                  </span>
                  <span className="ml-2 text-xs font-bold uppercase px-2.5 py-1 rounded-md bg-teal-400/15 text-teal-300 border border-teal-400/30">
                    {task.orderStatus.replace(/_/g, ' ')}
                  </span>
                </div>
                <span className="font-mono-tabular text-sm font-bold text-teal-300">
                  {formatWeight(task.actualTotalGrams ?? task.estimatedTotalGrams)} · {formatInr(task.totalAmountInr)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#04111f]/75 border border-sky-200/12 p-3.5 space-y-1">
                  <div className="font-bold text-teal-300 uppercase inline-flex items-center gap-1">
                    <Package className="w-3.5 h-3.5" /> Seller Pickup
                  </div>
                  <div className="font-bold text-white text-sm">{task.sellerName}</div>
                  <div className="text-slate-400">{task.riderAssignment?.pickupAddress}</div>
                </div>
                <div className="rounded-xl bg-[#04111f]/75 border border-sky-200/12 p-3.5 space-y-1">
                  <div className="font-bold text-teal-300 uppercase inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> Buyer Delivery
                  </div>
                  <div className="font-bold text-white text-sm">
                    {task.buyerName} ({task.buyerPhone})
                  </div>
                  <div className="text-slate-400">
                    {task.deliveryAddress}, {task.deliveryArea}
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                {task.orderStatus === 'ready_for_pickup' && (
                  <button
                    type="button"
                    onClick={() => handleAction(task.id, 'picked_up')}
                    data-testid={`rider-pickup-${task.orderCode}`}
                    className="w-full py-3.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] font-extrabold text-sm cursor-pointer"
                  >
                    Confirm Insulated Pickup from Fisherman
                  </button>
                )}

                {task.orderStatus === 'picked_up' && (
                  <button
                    type="button"
                    onClick={() => handleAction(task.id, 'out_for_delivery')}
                    data-testid={`rider-out-${task.orderCode}`}
                    className="w-full py-3.5 rounded-xl bg-white/12 hover:bg-white/20 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Navigation className="w-4 h-4 text-teal-300" /> Start Out for Delivery
                  </button>
                )}

                {task.orderStatus === 'out_for_delivery' && (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={proofNotes[task.id] ?? ''}
                      onChange={(e) => setProofNotes((p) => ({ ...p, [task.id]: e.target.value }))}
                      placeholder="Delivery proof note (e.g. Handed chilled pack to buyer at gate)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleAction(task.id, 'delivered')}
                      data-testid={`rider-deliver-${task.orderCode}`}
                      className="w-full py-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#04111f] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Mark Delivered & Submit Proof
                    </button>
                  </div>
                )}

                {(task.orderStatus === 'delivered' ||
                  task.orderStatus === 'confirmed' ||
                  task.orderStatus === 'completed') && (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-4 py-3 text-xs font-bold text-emerald-300 inline-flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    Delivered · {task.riderAssignment?.deliveryProofNote || 'Proof recorded'}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
