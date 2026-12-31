import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Plus,
  List,
  Columns3,
  Calendar as CalIcon,
  CheckCircle2,
  UserPlus,
  CheckSquare,
  Sprout,
  Eye,
  Pencil,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { generateSequentialCode, formatDate, formatNumber, formatCurrency, todayDate } from '../../utils/generators';

const KANBAN_COLS = [
  'New',
  'Accepted',
  'Planned',
  'Harvest Confirmed',
  'Plucked',
  'Husk Removal Planned',
  'Ready for Collection',
  'Tender Cargo Booked',
  'Billed',
];

const WORKFLOW_STEPS = [
  { key: 'New', label: '1. Request Raised (F05)' },
  { key: 'Accepted', label: '2. Accepted & Type Set (F06)' },
  { key: 'Planned', label: '3. Plucker Assigned (F07)' },
  { key: 'Harvest Confirmed', label: '4. Farm Owner Confirmed (F09)' },
  { key: 'Plucked', label: '5. Plucking Completed (F10)' },
  { key: 'Ready for Collection', label: '6. Husk Removal / Cargo Ready (F11–F16)' },
  { key: 'Billed', label: '7. Collected & Billed (F15/F17)' },
];

export default function HarvestRequestsPage({ defaultTab = 'all', embedded = false }) {
  const { db, createItem, editItem, removeItem } = useApp();
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState('list');
  const [formModal, setFormModal] = useState(false);
  const [editingReq, setEditingReq] = useState(null);
  const [viewReq, setViewReq] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [actionModal, setActionModal] = useState(null);

  const emptyReqForm = {
    farmerId: db.farmOwners[0]?.id || '',
    farmId: '',
    requestedHarvestDate: todayDate(),
    expectedQty: 2500,
    expectedTrees: 200,
    coconutType: 'Ripe Coconut',
    source: 'Phone',
    notes: '',
  };
  const [reqForm, setReqForm] = useState(emptyReqForm);
  const [stepForm, setStepForm] = useState({});

  const getFarmer = (id) => db.farmOwners.find((f) => f.id === id);
  const getFarm = (id) => db.farms.find((f) => f.id === id);
  const getWorker = (id) => db.workers.find((w) => w.id === id);
  const activePluckers = db.workers.filter((w) => w.workerType === 'CCP' && w.status === 'Active');

  const farmerFarms = db.farms.filter((f) => f.ownerId === reqForm.farmerId);

  const openCreateModal = () => {
    setEditingReq(null);
    const firstFarmer = db.farmOwners[0]?.id || '';
    const firstFarmObj = db.farms.find((f) => f.ownerId === firstFarmer);
    const firstFarm = firstFarmObj?.id || '';
    const defaultType = firstFarmObj?.coconutType === 'Tender Coconut' ? 'Tender Coconut' : 'Ripe Coconut';
    setReqForm({ ...emptyReqForm, farmerId: firstFarmer, farmId: firstFarm, coconutType: defaultType });
    setFormModal(true);
  };

  const openEditModal = (req) => {
    setEditingReq(req);
    setReqForm({
      farmerId: req.farmerId,
      farmId: req.farmId,
      requestedHarvestDate: req.requestedHarvestDate || todayDate(),
      expectedQty: req.expectedQty || 0,
      expectedTrees: req.expectedTrees || 0,
      coconutType: req.coconutType || getFarm(req.farmId)?.coconutType || 'Ripe Coconut',
      source: req.source || 'Phone',
      notes: req.notes || '',
    });
    setFormModal(true);
  };

  const handleSaveRequest = (e) => {
    e.preventDefault();
    const farmId = reqForm.farmId || farmerFarms[0]?.id;
    if (!reqForm.farmerId || !farmId) {
      toast.error('Please register and select a Farm Owner and Farm first (in Masters).');
      return;
    }
    const payload = {
      ...reqForm,
      farmId,
      expectedQty: Number(reqForm.expectedQty || 0),
      expectedTrees: Number(reqForm.expectedTrees || 0),
    };

    if (editingReq) {
      editItem(STORAGE_KEYS.HARVEST_REQUESTS, editingReq.id, payload);
      toast.success(`Harvest request ${editingReq.id} updated.`);
    } else {
      const id = generateSequentialCode('HR', db.harvestRequests);
      createItem(STORAGE_KEYS.HARVEST_REQUESTS, {
        ...payload,
        id,
        requestDate: todayDate(),
        status: 'New',
      });
      toast.success(`Harvest request ${id} created (${reqForm.source}).`);
    }
    setFormModal(false);
  };

  const openAction = (type, req) => {
    setActionModal({ type, req });
    if (type === 'accept') {
      setStepForm({
        decision: 'Accept',
        coconutType: req.coconutType || getFarm(req.farmId)?.coconutType || 'Ripe Coconut',
        rejectionReason: '',
      });
    } else if (type === 'plucker') {
      const defPlucker = activePluckers[0];
      setStepForm({
        assignedPluckerId: req.assignedPluckerId || defPlucker?.id || '',
        plannedDate: req.plannedDate || req.requestedHarvestDate || todayDate(),
        pluckerCharge: req.pluckerCharge || defPlucker?.perJobCharge || 1200,
      });
    } else if (type === 'confirm') {
      setStepForm({
        confirmed: 'yes',
        confirmedDate: req.plannedDate || todayDate(),
        confirmedQty: req.expectedQty || 0,
      });
    } else if (type === 'pluckDone') {
      const start = req.pluckStartDate || req.plannedDate || req.confirmedDate || todayDate();
      const end = req.pluckEndDate || req.confirmedDate || todayDate();
      const workersCount = req.pluckWorkersCount || 2;
      const charge = req.pluckerCharge || 1200;
      setStepForm({
        actualHarvestDate: end,
        pluckStartDate: start,
        pluckEndDate: end,
        pluckWorkersCount: workersCount,
        pluckWorkerSalaryTotal: req.pluckWorkerSalaryTotal || charge,
        harvestedQty: req.confirmedQty || req.expectedQty || 0,
        treesPlucked: req.expectedTrees || 0,
        pluckerCharge: charge,
        coconutType: req.coconutType || 'Ripe Coconut',
        notes: '',
      });
    }
  };

  const handleActionSubmit = (e) => {
    e.preventDefault();
    const { type, req } = actionModal;
    if (type === 'accept') {
      if (stepForm.decision === 'Reject') {
        if (!stepForm.rejectionReason?.trim()) return toast.error('Rejection reason is required.');
        editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, {
          status: 'Declined',
          rejectionReason: stepForm.rejectionReason,
        });
        toast.info(`Request ${req.id} declined.`);
      } else {
        editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, {
          status: 'Accepted',
          coconutType: stepForm.coconutType,
        });
        toast.success(`Request ${req.id} accepted as ${stepForm.coconutType}.`);
      }
    } else if (type === 'plucker') {
      if (!stepForm.assignedPluckerId || !stepForm.plannedDate) return toast.error('Plucker and date are required.');
      editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, {
        assignedPluckerId: stepForm.assignedPluckerId,
        plannedDate: stepForm.plannedDate,
        pluckerCharge: Number(stepForm.pluckerCharge || 0),
        status: 'Planned',
      });
      toast.success(`Plucker assigned for ${req.id}. Status: Planned.`);
    } else if (type === 'confirm') {
      if (stepForm.confirmed === 'no') {
        editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, {
          status: 'Accepted',
          plannedDate: '',
          notes: `${req.notes || ''} [Reschedule requested]`.trim(),
        });
        toast.info(`Request ${req.id} moved back for plucker re-planning.`);
      } else {
        editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, {
          confirmedDate: stepForm.confirmedDate,
          confirmedQty: Number(stepForm.confirmedQty || 0),
          status: 'Harvest Confirmed',
        });
        toast.success(`Harvest confirmed for ${req.id}.`);
      }
    } else if (type === 'pluckDone') {
      if (stepForm.pluckStartDate && stepForm.pluckEndDate && stepForm.pluckEndDate < stepForm.pluckStartDate) {
        return toast.error('Plucking End Date cannot be earlier than Start Date.');
      }
      editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, {
        actualHarvestDate: stepForm.actualHarvestDate || stepForm.pluckEndDate,
        pluckStartDate: stepForm.pluckStartDate,
        pluckEndDate: stepForm.pluckEndDate,
        pluckWorkersCount: Number(stepForm.pluckWorkersCount || 1),
        pluckWorkerSalaryTotal: Number(stepForm.pluckWorkerSalaryTotal || 0),
        harvestedQty: Number(stepForm.harvestedQty || 0),
        treesPlucked: Number(stepForm.treesPlucked || 0),
        pluckerCharge: Number(stepForm.pluckerCharge || 0),
        coconutType: stepForm.coconutType,
        status: 'Plucked',
      });
      toast.success(
        stepForm.coconutType === 'Ripe Coconut'
          ? `${req.id} Plucked! Next: Assign Husk Remover in Husk Removal tab (F11).`
          : `${req.id} Plucked! Next: Book Velaan Cargo in Procurement -> Tender tab (F16).`
      );
    }
    setActionModal(null);
  };

  const filteredByTab = db.harvestRequests.filter((r) => {
    if (defaultTab === 'planning') return ['Accepted', 'Planned', 'Harvest Confirmed'].includes(r.status);
    if (defaultTab === 'pluckers') return ['Accepted', 'Planned', 'Harvest Confirmed', 'Plucked'].includes(r.status);
    return true;
  });

  const columns = [
    { key: 'id', label: 'Request ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    {
      key: 'farmerId',
      label: 'Farm Owner & Farm',
      render: (r) => (
        <div>
          <p className="font-medium text-[#1E293B]">{getFarmer(r.farmerId)?.name || 'Unknown'}</p>
          <p className="text-xs text-[#64748B]">{getFarm(r.farmId)?.farmName || '-'} ({r.source})</p>
        </div>
      ),
    },
    { key: 'coconutType', label: 'Type', render: (r) => r.coconutType || <span className="text-xs text-slate-400">Unassigned</span> },
    { key: 'expectedQty', label: 'Qty (Nuts)', align: 'right', render: (r) => formatNumber(r.harvestedQty || r.expectedQty) },
    { key: 'plannedDate', label: 'Harvest Date', render: (r) => formatDate(r.actualHarvestDate || r.plannedDate || r.requestedHarvestDate) },
    { key: 'assignedPluckerId', label: 'Plucker (CCP)', render: (r) => (r.assignedPluckerId ? getWorker(r.assignedPluckerId)?.name : '-') },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Workflow & CRUD',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end items-center gap-1">
          {r.status === 'New' && (
            <button onClick={() => openAction('accept', r)} className="inline-flex items-center gap-1 rounded-md bg-[#176B45] px-2 py-1 text-xs font-medium text-white hover:bg-[#125537]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Accept
            </button>
          )}
          {r.status === 'Accepted' && (
            <button onClick={() => openAction('plucker', r)} className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-xs font-medium text-white hover:bg-indigo-700">
              <UserPlus className="h-3.5 w-3.5" /> Assign CCP
            </button>
          )}
          {r.status === 'Planned' && (
            <button onClick={() => openAction('confirm', r)} className="inline-flex items-center gap-1 rounded-md bg-teal-600 px-2 py-1 text-xs font-medium text-white hover:bg-teal-700">
              <CheckSquare className="h-3.5 w-3.5" /> Confirm
            </button>
          )}
          {r.status === 'Harvest Confirmed' && (
            <button onClick={() => openAction('pluckDone', r)} className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2 py-1 text-xs font-medium text-white hover:bg-amber-700">
              <Sprout className="h-3.5 w-3.5" /> Plucked
            </button>
          )}
          {r.status === 'Plucked' && (
            <button
              onClick={() =>
                navigate(
                  r.coconutType === 'Tender Coconut' ? '/procurement?tab=tender' : '/harvest?tab=husk'
                )
              }
              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-800"
            >
              {r.coconutType === 'Tender Coconut' ? 'Book Cargo' : 'Husk Removal'} <ArrowRight className="h-3 w-3" />
            </button>
          )}
          {['Husk Removal Planned', 'Husk Removal Pending'].includes(r.status) && (
            <button onClick={() => navigate('/harvest?tab=husk')} className="inline-flex items-center gap-1 rounded-md bg-violet-600 px-2 py-1 text-xs font-medium text-white hover:bg-violet-700">
              Complete Husk <ArrowRight className="h-3 w-3" />
            </button>
          )}
          {['Ready for Collection', 'Tender Cargo Booked'].includes(r.status) && (
            <button
              onClick={() =>
                navigate(
                  r.coconutType === 'Tender Coconut' ? '/procurement?tab=tender' : '/procurement?tab=ripe'
                )
              }
              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-800"
            >
              Collect & Bill <ArrowRight className="h-3 w-3" />
            </button>
          )}
          <button onClick={() => setViewReq(r)} title="View Details" className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#176B45]">
            <Eye className="h-4 w-4" />
          </button>
          <button onClick={() => openEditModal(r)} title="Edit Request" className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600">
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={() => setConfirmDelete(r)} title="Delete Request" className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {!embedded && (
        <PageHeader
          title="Harvest Requests & Plucking Workflow (F05–F10)"
          description="Raise requests, accept & set coconut type, assign pluckers, confirm harvest, and track completion."
          breadcrumbs={[{ label: 'Harvest Management' }, { label: 'Harvest Requests' }]}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                <button onClick={() => setViewMode('list')} className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${viewMode === 'list' ? 'bg-[#176B45] text-white' : 'text-[#64748B]'}`}>
                  <List className="h-3.5 w-3.5" /> List
                </button>
                <button onClick={() => setViewMode('kanban')} className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${viewMode === 'kanban' ? 'bg-[#176B45] text-white' : 'text-[#64748B]'}`}>
                  <Columns3 className="h-3.5 w-3.5" /> Kanban
                </button>
                <button onClick={() => setViewMode('calendar')} className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${viewMode === 'calendar' ? 'bg-[#176B45] text-white' : 'text-[#64748B]'}`}>
                  <CalIcon className="h-3.5 w-3.5" /> Calendar
                </button>
              </div>
              <button onClick={openCreateModal} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">
                <Plus className="h-4 w-4" /> New Request
              </button>
            </div>
          }
        />
      )}

      {embedded && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button onClick={() => setViewMode('list')} className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${viewMode === 'list' ? 'bg-[#176B45] text-white' : 'text-[#64748B]'}`}>
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button onClick={() => setViewMode('kanban')} className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${viewMode === 'kanban' ? 'bg-[#176B45] text-white' : 'text-[#64748B]'}`}>
              <Columns3 className="h-3.5 w-3.5" /> Kanban
            </button>
            <button onClick={() => setViewMode('calendar')} className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${viewMode === 'calendar' ? 'bg-[#176B45] text-white' : 'text-[#64748B]'}`}>
              <CalIcon className="h-3.5 w-3.5" /> Calendar
            </button>
          </div>
          <button onClick={openCreateModal} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125537]">
            <Plus className="h-4 w-4" /> New Harvest Request
          </button>
        </div>
      )}

      {viewMode === 'list' && (
        <DataTable
          columns={columns}
          data={filteredByTab}
          searchPlaceholder="Search request ID, status, type..."
          searchKeys={['id', 'status', 'coconutType', 'source']}
          filters={[
            { key: 'status', label: 'Status', options: KANBAN_COLS.concat(['Declined', 'Husk Removal Pending']) },
            { key: 'coconutType', label: 'Type', options: ['Ripe Coconut', 'Tender Coconut'] },
          ]}
          emptyTitle="No harvest requests yet"
          emptyDescription="Create a new harvest request from a farm owner (App or Phone) to start the coconut plucking workflow."
          emptyAction={
            <button onClick={openCreateModal} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
              <Plus className="h-4 w-4" /> New Harvest Request
            </button>
          }
        />
      )}

      {viewMode === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {KANBAN_COLS.map((status) => {
            const cards = filteredByTab.filter((r) => r.status === status);
            return (
              <div key={status} className="w-72 shrink-0 rounded-xl border border-slate-200 bg-white p-3">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#1E293B]">{status}</span>
                  <span className="rounded-full bg-[#EAF5ED] px-2 py-0.5 text-xs font-semibold text-[#176B45]">{cards.length}</span>
                </div>
                <div className="space-y-2.5">
                  {cards.map((r) => (
                    <div key={r.id} onClick={() => setViewReq(r)} className="cursor-pointer rounded-lg border border-slate-200 bg-[#F5F8F5] p-3 text-xs hover:border-[#2FA66A]">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#176B45]">{r.id}</span>
                        <span className="text-[#64748B]">{r.coconutType || 'TBD'}</span>
                      </div>
                      <p className="mt-1 font-semibold text-[#1E293B]">{getFarmer(r.farmerId)?.name}</p>
                      <p className="text-[#64748B]">{getFarm(r.farmId)?.farmName} • {formatNumber(r.expectedQty)} nuts</p>
                    </div>
                  ))}
                  {cards.length === 0 && <p className="py-4 text-center text-xs text-slate-400">Empty</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'calendar' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-[#1E293B]">Harvest Schedule by Date</h3>
          {filteredByTab.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#64748B]">No harvest requests scheduled.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredByTab
                .slice()
                .sort((a, b) => (a.plannedDate || a.requestedHarvestDate).localeCompare(b.plannedDate || b.requestedHarvestDate))
                .map((r) => (
                  <div key={r.id} onClick={() => setViewReq(r)} className="cursor-pointer rounded-lg border border-slate-200 p-3 text-xs hover:border-[#2FA66A]">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#176B45]">{formatDate(r.plannedDate || r.requestedHarvestDate)}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1.5 font-semibold text-[#1E293B]">{r.id} • {getFarmer(r.farmerId)?.name}</p>
                    <p className="text-[#64748B]">{getFarm(r.farmId)?.farmName} • {formatNumber(r.expectedQty)} nuts</p>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Request Modal */}
      <Modal open={formModal} onClose={() => setFormModal(false)} title={editingReq ? `Edit Harvest Request (${editingReq.id})` : 'Create Harvest Request (F05)'}>
        <form onSubmit={handleSaveRequest} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Farm Owner *</label>
            <select
              required
              value={reqForm.farmerId}
              onChange={(e) => {
                const fId = e.target.value;
                const firstFarm = db.farms.find((fm) => fm.ownerId === fId)?.id || '';
                setReqForm({ ...reqForm, farmerId: fId, farmId: firstFarm });
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {db.farmOwners.length === 0 ? (
                <option value="">-- Add Farm Owners in Masters first --</option>
              ) : (
                db.farmOwners.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.village})</option>)
              )}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Farm *</label>
            <select
              required
              value={reqForm.farmId || farmerFarms[0]?.id || ''}
              onChange={(e) => setReqForm({ ...reqForm, farmId: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {farmerFarms.length === 0 ? (
                <option value="">-- Add Farms for this owner in Masters --</option>
              ) : (
                farmerFarms.map((fm) => <option key={fm.id} value={fm.id}>{fm.farmName}</option>)
              )}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Requested Harvest Date *</label>
            <input type="date" required value={reqForm.requestedHarvestDate} onChange={(e) => setReqForm({ ...reqForm, requestedHarvestDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Request Source</label>
            <select value={reqForm.source} onChange={(e) => setReqForm({ ...reqForm, source: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option>Phone</option>
              <option>Mobile App</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Expected Quantity (Nuts)</label>
            <input type="number" required value={reqForm.expectedQty} onChange={(e) => setReqForm({ ...reqForm, expectedQty: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Expected Trees</label>
            <input type="number" value={reqForm.expectedTrees} onChange={(e) => setReqForm({ ...reqForm, expectedTrees: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Coconut Type *</label>
            <select
              required
              value={reqForm.coconutType || 'Ripe Coconut'}
              onChange={(e) => setReqForm({ ...reqForm, coconutType: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="Ripe Coconut">Ripe Coconut</option>
              <option value="Tender Coconut">Tender Coconut</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Notes</label>
            <textarea rows={2} value={reqForm.notes} onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setFormModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">
              {editingReq ? 'Update Request' : 'Create Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Full Request Details & Workflow Timeline Modal */}
      <Modal
        open={!!viewReq}
        onClose={() => setViewReq(null)}
        title={`Harvest Request Details — ${viewReq?.id || ''}`}
        subtitle={viewReq ? `Source: ${viewReq.source} • Requested: ${formatDate(viewReq.requestDate)}` : ''}
        size="lg"
      >
        {viewReq && (() => {
          const farmer = getFarmer(viewReq.farmerId);
          const farm = getFarm(viewReq.farmId);
          const plucker = getWorker(viewReq.assignedPluckerId);
          const cch = getWorker(viewReq.assignedCchId);
          return (
            <div className="space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F8F5] p-4">
                <div>
                  <p className="text-sm font-bold text-[#1E293B]">{farmer?.name} ({farmer?.mobile})</p>
                  <p className="text-[#64748B]">{farm?.farmName} • {farm?.location} • DigiPin: {farm?.digiPin}</p>
                </div>
                <StatusBadge status={viewReq.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-xl border border-slate-200 p-4">
                <div><span className="text-[#64748B]">Coconut Type</span><p className="font-semibold">{viewReq.coconutType || 'Not Set'}</p></div>
                <div><span className="text-[#64748B]">Expected / Actual Qty</span><p className="font-semibold">{formatNumber(viewReq.harvestedQty || viewReq.expectedQty)} nuts</p></div>
                <div><span className="text-[#64748B]">Plucker (CCP)</span><p className="font-semibold">{plucker?.name || '-'} ({formatCurrency(viewReq.pluckerCharge || 0)})</p></div>
                <div><span className="text-[#64748B]">Husk Remover (CCH)</span><p className="font-semibold">{cch?.name || '-'} ({formatCurrency(viewReq.huskRemovalCharge || 0)})</p></div>
                {viewReq.pluckStartDate && (
                  <>
                    <div><span className="text-[#64748B]">Plucking Duration</span><p className="font-semibold">{formatDate(viewReq.pluckStartDate)} – {formatDate(viewReq.pluckEndDate)}</p></div>
                    <div><span className="text-[#64748B]">Plucking Workers</span><p className="font-semibold">{formatNumber(viewReq.pluckWorkersCount || 1)} worker(s)</p></div>
                    <div><span className="text-[#64748B]">Plucking Salary</span><p className="font-semibold text-[#176B45]">{formatCurrency(viewReq.pluckWorkerSalaryTotal || 0)}</p></div>
                  </>
                )}
                {viewReq.huskStartDate && (
                  <>
                    <div><span className="text-[#64748B]">Husk Duration</span><p className="font-semibold">{formatDate(viewReq.huskStartDate)} – {formatDate(viewReq.huskEndDate)}</p></div>
                    <div><span className="text-[#64748B]">Husk Workers</span><p className="font-semibold">{formatNumber(viewReq.labourCount || 1)} worker(s)</p></div>
                    <div><span className="text-[#64748B]">Husk Worker Salary</span><p className="font-semibold text-[#176B45]">{formatCurrency(viewReq.huskWorkerSalaryTotal || 0)}</p></div>
                  </>
                )}
              </div>

              <div>
                <h4 className="mb-2 font-semibold uppercase text-[#64748B]">Workflow Progress</h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {WORKFLOW_STEPS.map((st) => {
                    const active = viewReq.status === st.key;
                    return (
                      <div key={st.key} className={`rounded-lg border px-3 py-2 ${active ? 'border-[#176B45] bg-[#EAF5ED] font-semibold text-[#176B45]' : 'border-slate-100 text-[#64748B]'}`}>
                        {st.label}
                      </div>
                    );
                  })}
                </div>
              </div>

              {viewReq.notes && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <span className="font-semibold text-[#64748B]">Notes: </span>{viewReq.notes}
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Workflow Step Action Modal */}
      <Modal
        open={!!actionModal}
        onClose={() => setActionModal(null)}
        title={
          actionModal?.type === 'accept'
            ? `F06: Accept / Decline Request (${actionModal.req.id})`
            : actionModal?.type === 'plucker'
            ? `F07: Assign Plucker (${actionModal.req.id})`
            : actionModal?.type === 'confirm'
            ? `F09: Farm Owner Confirmation (${actionModal.req.id})`
            : `F10: Plucking Completed (${actionModal?.req?.id})`
        }
        size="md"
      >
        {actionModal && (
          <form onSubmit={handleActionSubmit} className="space-y-4">
            {actionModal.type === 'accept' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Decision</label>
                  <select value={stepForm.decision} onChange={(e) => setStepForm({ ...stepForm, decision: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="Accept">Accept Request</option>
                    <option value="Reject">Decline Request</option>
                  </select>
                </div>
                {stepForm.decision === 'Accept' ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Coconut Type (Auto-filled from Request)</label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={stepForm.coconutType}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 cursor-not-allowed"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Rejection Reason *</label>
                    <textarea required rows={2} value={stepForm.rejectionReason} onChange={(e) => setStepForm({ ...stepForm, rejectionReason: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                )}
              </>
            )}

            {actionModal.type === 'plucker' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Select Active Plucker (CCP) *</label>
                  <select
                    required
                    value={stepForm.assignedPluckerId}
                    onChange={(e) => {
                      const p = activePluckers.find((x) => x.id === e.target.value);
                      setStepForm({ ...stepForm, assignedPluckerId: e.target.value, pluckerCharge: p?.perJobCharge || stepForm.pluckerCharge });
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    {activePluckers.length === 0 ? (
                      <option value="">-- Add Active Pluckers in Masters first --</option>
                    ) : (
                      activePluckers.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.area}) - ₹{p.perJobCharge}</option>)
                    )}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Agreed Harvest Date *</label>
                  <input type="date" required value={stepForm.plannedDate} onChange={(e) => setStepForm({ ...stepForm, plannedDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Plucker Job Charge (₹)</label>
                  <input type="number" value={stepForm.pluckerCharge} onChange={(e) => setStepForm({ ...stepForm, pluckerCharge: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
              </>
            )}

            {actionModal.type === 'confirm' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Farm Owner Confirmation</label>
                  <select value={stepForm.confirmed} onChange={(e) => setStepForm({ ...stepForm, confirmed: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="yes">Confirmed by Farm Owner</option>
                    <option value="no">Rejected / Request New Date (Re-plan F07)</option>
                  </select>
                </div>
                {stepForm.confirmed === 'yes' && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#64748B]">Confirmed Date</label>
                      <input type="date" value={stepForm.confirmedDate} onChange={(e) => setStepForm({ ...stepForm, confirmedDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#64748B]">Confirmed Quantity (Nuts)</label>
                      <input type="number" value={stepForm.confirmedQty} onChange={(e) => setStepForm({ ...stepForm, confirmedQty: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                    </div>
                  </>
                )}
              </>
            )}

            {actionModal.type === 'pluckDone' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Plucking Start Date *</label>
                    <input type="date" required value={stepForm.pluckStartDate} onChange={(e) => setStepForm({ ...stepForm, pluckStartDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Plucking End Date *</label>
                    <input type="date" required value={stepForm.pluckEndDate} onChange={(e) => setStepForm({ ...stepForm, pluckEndDate: e.target.value, actualHarvestDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">No. of Workers Involved *</label>
                    <input type="number" min="1" required value={stepForm.pluckWorkersCount} onChange={(e) => setStepForm({ ...stepForm, pluckWorkersCount: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Total Worker Salary (₹) *</label>
                    <input type="number" min="0" required value={stepForm.pluckWorkerSalaryTotal} onChange={(e) => setStepForm({ ...stepForm, pluckWorkerSalaryTotal: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Actual Harvest Date</label>
                    <input type="date" value={stepForm.actualHarvestDate} onChange={(e) => setStepForm({ ...stepForm, actualHarvestDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Coconut Type</label>
                    <select value={stepForm.coconutType} onChange={(e) => setStepForm({ ...stepForm, coconutType: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                      <option>Ripe Coconut</option>
                      <option>Tender Coconut</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Harvested Quantity (Nuts)</label>
                    <input type="number" required value={stepForm.harvestedQty} onChange={(e) => setStepForm({ ...stepForm, harvestedQty: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Trees Plucked</label>
                    <input type="number" value={stepForm.treesPlucked} onChange={(e) => setStepForm({ ...stepForm, treesPlucked: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Plucker Charge (₹)</label>
                  <input type="number" value={stepForm.pluckerCharge} onChange={(e) => setStepForm({ ...stepForm, pluckerCharge: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setActionModal(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Save & Continue</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Harvest Request"
        message={`Delete harvest request ${confirmDelete?.id}? This action cannot be undone.`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.HARVEST_REQUESTS, confirmDelete.id);
          toast.success(`Harvest request ${confirmDelete.id} deleted.`);
        }}
      />
    </div>
  );
}
