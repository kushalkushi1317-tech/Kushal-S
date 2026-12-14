import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { formatInr } from '../shared/pricing';
import type {
  Complaint,
  ComplaintResolution,
  Listing,
  OrderWithDetails,
  Profile,
  Seller,
  SellerVerification,
  VerificationStatus,
} from '../shared/types';

interface AdminOverview {
  stats: {
    totalBuyers: number;
    registeredSellers: number;
    pendingVerifications: number;
    activeListings: number;
    expiredListings: number;
    totalOrders: number;
    completedDeliveries: number;
    cancelledOrders: number;
    openComplaints: number;
    refundRequests: number;
  };
  users: Profile[];
  sellers: Seller[];
  verifications: SellerVerification[];
  listings: Listing[];
  orders: OrderWithDetails[];
  complaints: Complaint[];
}

export function AdminDashboardPage() {
  const { profile, realtimeTick, notify } = useApp();
  const [tab, setTab] = useState<'verifications' | 'complaints' | 'listings' | 'users'>('verifications');
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    if (!profile || profile.role !== 'admin') {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<AdminOverview>('/api/admin/overview');
      setData(res);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview, realtimeTick]);

  const handleReviewVerification = async (id: string, status: VerificationStatus) => {
    try {
      await apiFetch(`/api/admin/verifications/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          adminNote:
            status === 'approved'
              ? 'Harbour registration verified by Mangalore admin.'
              : status === 'more_info_requested'
                ? 'Please provide updated boat permit photo.'
                : 'Verification declined due to incomplete documentation.',
        }),
      });
      notify(`Seller verification marked as ${status.replace(/_/g, ' ')}.`, 'success');
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Review failed.', 'error');
    }
  };

  const handleResolveComplaint = async (id: string, resolution: ComplaintResolution) => {
    try {
      await apiFetch(`/api/admin/complaints/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({
          resolution,
          adminNotes: `Resolved as ${resolution.replace(/_/g, ' ')} via FISHPICK Admin Console.`,
        }),
      });
      notify(`Complaint resolved: ${resolution.replace(/_/g, ' ')}.`, 'success');
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Resolution failed.', 'error');
    }
  };

  const handleToggleSuspend = async (userId: string, suspended: boolean) => {
    try {
      await apiFetch(`/api/admin/users/${userId}/suspend`, {
        method: 'POST',
        body: JSON.stringify({ suspended }),
      });
      notify(suspended ? 'User account suspended.' : 'User account reinstated.', 'info');
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  if (!profile || profile.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="rounded-2xl glass-panel p-10 space-y-4">
          <ShieldAlert className="w-12 h-12 text-amber-300 mx-auto" />
          <h1 className="font-display text-2xl font-extrabold text-white">
            Platform Admin Account Required
          </h1>
          <p className="text-sm text-slate-300">
            Sign in with the FISHPICK Admin demo account to approve seller verifications, manage complaints, and oversee Mangalore marketplace activity.
          </p>
          <Link
            to="/auth"
            className="inline-block px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] font-bold text-sm"
          >
            Switch to Admin Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
      <div className="rounded-2xl glass-panel border-teal-400/20 p-6 space-y-5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-teal-300">
            <ShieldCheck className="w-4 h-4" /> FISHPICK Operations · Mangalore
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Admin Governance Console
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-3 border-t border-sky-200/12">
          <div>
            <div className="text-xs text-slate-400">Total Orders</div>
            <div className="font-mono-tabular text-xl font-extrabold text-teal-300 mt-0.5">
              {data?.stats?.totalOrders ?? 0}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Total Buyers</div>
            <div className="font-mono-tabular text-xl font-extrabold text-white mt-0.5">
              {data?.stats?.totalBuyers ?? 0}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Registered Sellers</div>
            <div className="font-mono-tabular text-xl font-extrabold text-white mt-0.5">
              {data?.stats?.registeredSellers ?? 0}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Pending Verifs</div>
            <div className="font-mono-tabular text-xl font-extrabold text-amber-300 mt-0.5">
              {data?.stats?.pendingVerifications ?? 0}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Active Catch</div>
            <div className="font-mono-tabular text-xl font-extrabold text-white mt-0.5">
              {data?.stats?.activeListings ?? 0}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Open Complaints</div>
            <div className="font-mono-tabular text-xl font-extrabold text-rose-300 mt-0.5">
              {data?.stats?.openComplaints ?? 0}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'verifications', label: `Seller Verifications (${data?.verifications.length ?? 0})`, icon: BadgeCheck },
            { id: 'complaints', label: `Complaints & Refunds (${data?.complaints.length ?? 0})`, icon: AlertTriangle },
            { id: 'listings', label: `All Listings (${data?.listings.length ?? 0})`, icon: CheckCircle2 },
            { id: 'users', label: `User Management (${data?.users.length ?? 0})`, icon: Users },
          ] as const
        ).map((tItem) => {
          const Icon = tItem.icon;
          const active = tab === tItem.id;
          return (
            <button
              key={tItem.id}
              type="button"
              onClick={() => setTab(tItem.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                active
                  ? 'bg-teal-400 text-[#04111f]'
                  : 'glass-panel-subtle text-slate-200 hover:border-teal-400/45'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#04111f]' : 'text-teal-300'}`} /> {tItem.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="h-64 rounded-2xl glass-panel animate-pulse" />
      ) : tab === 'verifications' ? (
        <div className="space-y-4">
          {data?.verifications.map((v) => (
            <div
              key={v.id}
              data-testid={`admin-verif-${v.id}`}
              className="rounded-2xl glass-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-base text-white">{v.businessName}</span>
                  <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-white/10 text-teal-200">
                    {v.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {v.area} · {v.address} · {v.phone}
                </p>
                <p className="text-xs text-slate-300">{v.fishermanDetails}</p>
                <p className="text-[11px] text-slate-500">Docs: {v.documentSummary}</p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleReviewVerification(v.id, 'approved')}
                  data-testid={`approve-verif-${v.id}`}
                  className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-xs font-extrabold cursor-pointer"
                >
                  Approve Seller
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewVerification(v.id, 'more_info_requested')}
                  className="px-3.5 py-2 rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-200 text-xs font-bold cursor-pointer"
                >
                  Request Info
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewVerification(v.id, 'rejected')}
                  className="px-3.5 py-2 rounded-xl border border-rose-400/35 bg-rose-500/15 text-rose-200 text-xs font-bold cursor-pointer"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'complaints' ? (
        <div className="space-y-4">
          {data?.complaints.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl glass-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tabular font-bold text-sm text-white">{c.orderCode}</span>
                  <span className="text-xs font-bold uppercase text-rose-300">{c.reason.replace(/_/g, ' ')}</span>
                  <span className="text-xs font-semibold text-slate-400">
                    ({c.status} · {c.resolution.replace(/_/g, ' ')})
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Buyer: <strong className="text-white">{c.buyerName}</strong> · Requested:{' '}
                  <strong className="uppercase text-teal-300">{c.requestedAction}</strong>
                </p>
                <p className="text-sm text-slate-300">{c.description}</p>
              </div>
              {c.status !== 'resolved' && (
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleResolveComplaint(c.id, 'refund_approved')}
                    className="px-4 py-2 rounded-xl bg-teal-400 text-[#04111f] text-xs font-extrabold cursor-pointer"
                  >
                    Approve Simulated Refund
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolveComplaint(c.id, 'replacement_approved')}
                    className="px-4 py-2 rounded-xl bg-white/12 text-white text-xs font-bold cursor-pointer"
                  >
                    Approve Replacement
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolveComplaint(c.id, 'rejected')}
                    className="px-3.5 py-2 rounded-xl border border-sky-200/15 text-slate-300 text-xs font-bold cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : tab === 'listings' ? (
        <div className="rounded-2xl glass-panel overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#04111f]/70 border-b border-sky-200/12 uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Fish</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Price/kg</th>
                <th className="px-4 py-3">Grade</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-200/10">
              {data?.listings.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-bold text-white">{l.fishName}</td>
                  <td className="px-4 py-3 uppercase text-slate-300">{l.sizeType}</td>
                  <td className="px-4 py-3 font-mono-tabular text-slate-300">
                    {l.availableWeightKg.toFixed(2)} / {l.totalWeightKg} kg
                  </td>
                  <td className="px-4 py-3 font-mono-tabular font-semibold text-white">
                    {formatInr(l.currentPricePerKg)}
                  </td>
                  <td className="px-4 py-3 font-bold text-teal-300">Grade {l.freshnessGrade}</td>
                  <td className="px-4 py-3 uppercase font-semibold text-slate-300">{l.listingStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-2xl glass-panel overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#04111f]/70 border-b border-sky-200/12 uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-200/10">
              {data?.users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-bold text-white">{u.fullName}</td>
                  <td className="px-4 py-3 font-mono-tabular text-slate-300">{u.email}</td>
                  <td className="px-4 py-3 uppercase font-semibold text-teal-300">{u.role}</td>
                  <td className="px-4 py-3">
                    {u.suspended ? (
                      <span className="text-rose-300 font-bold">Suspended</span>
                    ) : (
                      <span className="text-emerald-300 font-bold">Active</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleToggleSuspend(u.id, !u.suspended)}
                        className="px-3 py-1.5 rounded-lg border border-sky-200/15 hover:bg-white/10 text-slate-200 font-semibold cursor-pointer"
                      >
                        {u.suspended ? 'Reinstate' : 'Suspend'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
