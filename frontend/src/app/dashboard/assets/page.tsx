'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Search, 
  Filter, 
  MapPin, 
  Calendar, 
  User, 
  Cpu, 
  ShieldAlert, 
  X, 
  Check, 
  ChevronDown, 
  PlusCircle, 
  Trash2,
  Wrench,
  AlertTriangle,
  Boxes
} from 'lucide-react';
import { assetsApi } from '@/lib/api';

export default function AssetsPage() {
  const queryClient = useQueryClient();
  
  // Search & Filter state
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [criticality, setCriticality] = useState('');
  
  // Modal states
  const [selectedAsset, setSelectedAsset] = useState<any | null>(null);
  const [isRelocateOpen, setIsRelocateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailAsset, setDetailAsset] = useState<any | null>(null);
  
  // Relocation Form State
  const [letterNumber, setLetterNumber] = useState('');
  const [newBuilding, setNewBuilding] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [newRackNumber, setNewRackNumber] = useState('');
  const [relocationNotes, setRelocationNotes] = useState('');
  const [relocationCost, setRelocationCost] = useState('0.00');
  const [validationErrors, setValidationErrors] = useState<any>(null);

  // Combobox dropdown state
  const [isLettersDropdownOpen, setIsLettersDropdownOpen] = useState(false);

  // Query assets
  const { data: assets, isLoading, error } = useQuery({
    queryKey: ['assets', { search, status, criticality }],
    queryFn: () => assetsApi.list({ search, status, criticality_level: criticality }),
  });

  // Query letters for Combobox
  const { data: letters = [] } = useQuery({
    queryKey: ['letters'],
    queryFn: assetsApi.letters,
    enabled: isRelocateOpen,
  });

  // Mutation for relocation
  const relocateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) => assetsApi.relocate(id, payload),
    onSuccess: () => {
      // Invalidate asset queries to trigger reload
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['iso-analytics'] });
      setIsRelocateOpen(false);
      resetRelocationForm();
    },
    onError: (err: any) => {
      if (err.errors) {
        setValidationErrors(err.errors);
      } else {
        alert(err.message || 'Failed to execute asset relocation.');
      }
    }
  });

  const openRelocationModal = (asset: any) => {
    setSelectedAsset(asset);
    setNewBuilding('');
    setNewRoom('');
    setNewRackNumber(asset.location_details?.rack_number || '');
    setIsRelocateOpen(true);
  };

  const resetRelocationForm = () => {
    setSelectedAsset(null);
    setLetterNumber('');
    setNewBuilding('');
    setNewRoom('');
    setNewRackNumber('');
    setRelocationNotes('');
    setRelocationCost('0.00');
    setValidationErrors(null);
  };

  const handleRelocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors(null);

    if (!selectedAsset) return;

    relocateMutation.mutate({
      id: selectedAsset.id,
      payload: {
        letter_number: letterNumber,
        new_building: newBuilding,
        new_room: newRoom,
        new_rack_number: newRackNumber,
        notes: relocationNotes,
        maintenance_cost: parseFloat(relocationCost) || 0,
      }
    });
  };

  // Filter letters list based on user text input
  const filteredLetters = letterNumber
    ? letters.filter((l: any) => l.letter_number.toLowerCase().includes(letterNumber.toLowerCase()))
    : letters;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Upper Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by tag or serial..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm transition"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl">
            <Filter className="h-3.5 w-3.5" />
            Filters
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl py-2 px-3 text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="maintenance">Maintenance</option>
            <option value="decommissioned">Decommissioned</option>
          </select>

          <select
            value={criticality}
            onChange={(e) => setCriticality(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl py-2 px-3 text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Criticality</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="mission_critical">Mission Critical</option>
          </select>
        </div>

      </div>

      {/* Assets Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-24 text-center">
            <div className="h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="mt-4 text-slate-400 text-sm font-medium">Fetching inventory list...</p>
          </div>
        ) : error ? (
          <div className="py-12 px-6 text-center text-red-800 bg-red-50 flex flex-col items-center gap-2">
            <AlertTriangle className="h-8 w-8 text-red-500" />
            <p className="font-bold">Failed to load assets</p>
            <p className="text-xs">{(error as any).message || 'An error occurred.'}</p>
          </div>
        ) : assets && assets.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/30">
                  <th className="py-4 px-6">Asset Tag</th>
                  <th className="py-4 px-6">Profile</th>
                  <th className="py-4 px-6">Location</th>
                  <th className="py-4 px-6">Custodian</th>
                  <th className="py-4 px-6">Criticality</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {assets.map((asset: any) => (
                  <tr key={asset.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-4 px-6">
                      <span className="font-semibold text-indigo-700 block">{asset.asset_tag}</span>
                      <span className="text-[11px] text-slate-400 font-mono block mt-0.5">{asset.serial_number}</span>
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-700">
                      {asset.asset_profile ? asset.asset_profile.profile_name : 'General Asset'}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5 text-slate-600 text-xs">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {asset.location_details?.building || 'Unassigned'} / {asset.location_details?.room || '-'}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5 text-slate-600 text-xs">
                        <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>{asset.current_custodian?.name || 'Pool'}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                        asset.criticality_level === 'mission_critical' ? 'bg-red-100 text-red-800' :
                        asset.criticality_level === 'high' ? 'bg-orange-100 text-orange-850' :
                        asset.criticality_level === 'medium' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {asset.criticality_level === 'mission_critical' && <ShieldAlert className="h-3 w-3 shrink-0" />}
                        {asset.criticality_level.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        asset.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                        asset.status === 'maintenance' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-200 text-slate-800'
                      }`}>
                        {asset.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right space-x-2">
                      <button
                        onClick={() => {
                          setDetailAsset(asset);
                          setIsDetailOpen(true);
                        }}
                        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded-xl transition cursor-pointer"
                      >
                        Detail
                      </button>
                      <button
                        onClick={() => openRelocationModal(asset)}
                        className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold px-3 py-1.5 rounded-xl transition cursor-pointer"
                      >
                        Relocate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-24 text-center text-slate-400 text-sm flex flex-col items-center justify-center gap-2">
            <Boxes className="h-10 w-10 text-slate-300 opacity-60" />
            <div>
              <p className="font-semibold text-slate-600">No assets found</p>
              <p className="text-xs">Try adjusting your filters or search keywords.</p>
            </div>
          </div>
        )}
      </div>

      {/* Relocation Modal Dialog */}
      {isRelocateOpen && selectedAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-800 text-base">Relocate Asset</h3>
                <p className="text-xs text-slate-400">Target Asset: <span className="font-semibold text-indigo-700">{selectedAsset.asset_tag}</span></p>
              </div>
              <button 
                onClick={() => { setIsRelocateOpen(false); resetRelocationForm(); }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleRelocationSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
              
              {/* Asynchronous Letter Combobox UI */}
              <div className="relative">
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Procurement/Mutation Letter
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={letterNumber}
                    placeholder="Search or enter letter number (e.g. LTR-MUT-100)..."
                    onFocus={() => setIsLettersDropdownOpen(true)}
                    onChange={(e) => {
                      setLetterNumber(e.target.value);
                      setIsLettersDropdownOpen(true);
                    }}
                    className={`w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      validationErrors?.letter_number ? 'border-red-500 ring-2 ring-red-200' : ''
                    }`}
                  />
                  <ChevronDown className="absolute right-3 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
                </div>

                {validationErrors?.letter_number && (
                  <p className="text-xs text-red-600 mt-1 font-semibold">{validationErrors.letter_number[0]}</p>
                )}

                {/* Combobox Dropdown Results List */}
                {isLettersDropdownOpen && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 shadow-xl rounded-xl max-h-48 overflow-y-auto z-50 divide-y divide-slate-100">
                    {filteredLetters.length > 0 ? (
                      filteredLetters.map((l: any) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => {
                            setLetterNumber(l.letter_number);
                            setIsLettersDropdownOpen(false);
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs hover:bg-indigo-50/70 hover:text-indigo-700 flex justify-between items-center transition cursor-pointer"
                        >
                          <div>
                            <span className="font-semibold block">{l.letter_number}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5 truncate">{l.description}</span>
                          </div>
                          {letterNumber === l.letter_number && <Check className="h-4 w-4 text-indigo-600 shrink-0" />}
                        </button>
                      ))
                    ) : (
                      <div className="p-3 text-xs text-slate-400 text-center flex flex-col items-center gap-1">
                        <span>No letters found matching search.</span>
                        {letterNumber && (
                          <button
                            type="button"
                            onClick={() => setIsLettersDropdownOpen(false)}
                            className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-1 mt-1 cursor-pointer"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            Create new &quot;{letterNumber}&quot;
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Coordinates Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    New Building
                  </label>
                  <input
                    type="text"
                    required
                    value={newBuilding}
                    onChange={(e) => setNewBuilding(e.target.value)}
                    placeholder="e.g. Building A"
                    className={`w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      validationErrors?.new_building ? 'border-red-500 ring-2 ring-red-200' : ''
                    }`}
                  />
                  {validationErrors?.new_building && (
                    <p className="text-xs text-red-600 mt-1 font-semibold">{validationErrors.new_building[0]}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    New Room
                  </label>
                  <input
                    type="text"
                    required
                    value={newRoom}
                    onChange={(e) => setNewRoom(e.target.value)}
                    placeholder="e.g. Server Room B"
                    className={`w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      validationErrors?.new_room ? 'border-red-500 ring-2 ring-red-200' : ''
                    }`}
                  />
                  {validationErrors?.new_room && (
                    <p className="text-xs text-red-600 mt-1 font-semibold">{validationErrors.new_room[0]}</p>
                  )}
                </div>
              </div>

              {/* Optional Rack Coordinate */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Rack Number (Optional)
                </label>
                <input
                  type="text"
                  value={newRackNumber}
                  onChange={(e) => setNewRackNumber(e.target.value)}
                  placeholder="e.g. Rack-14"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Maintenance Fee */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Relocation / Maintenance Fee ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={relocationCost}
                  onChange={(e) => setRelocationCost(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Charges will be logged as maintenance costs impacting the asset TCO metrics.</span>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Mutation / Audit Notes
                </label>
                <textarea
                  required
                  rows={3}
                  value={relocationNotes}
                  onChange={(e) => setRelocationNotes(e.target.value)}
                  placeholder="Reason for mutation, shipping details..."
                  className={`w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    validationErrors?.notes ? 'border-red-500 ring-2 ring-red-200' : ''
                  }`}
                />
                {validationErrors?.notes && (
                  <p className="text-xs text-red-600 mt-1 font-semibold">{validationErrors.notes[0]}</p>
                )}
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => { setIsRelocateOpen(false); resetRelocationForm(); }}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={relocateMutation.isPending}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-md shadow-indigo-600/10 transition disabled:opacity-50 cursor-pointer"
                >
                  {relocateMutation.isPending ? 'Executing...' : 'Commit Mutation'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Asset Detail and History Modal */}
      {isDetailOpen && detailAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-800 text-base">Asset Ledger Card</h3>
                <p className="text-xs text-slate-400">Tag: <span className="font-semibold text-indigo-700">{detailAsset.asset_tag}</span></p>
              </div>
              <button 
                onClick={() => { setIsDetailOpen(false); setDetailAsset(null); }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Asset Info Card */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 bg-slate-50 p-4 border border-slate-200/50 rounded-2xl text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Asset Tag</span>
                  <span className="font-semibold text-slate-800 text-sm">{detailAsset.asset_tag}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Serial Number</span>
                  <span className="font-semibold text-slate-800 text-sm font-mono">{detailAsset.serial_number}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Purchase Cost</span>
                  <span className="font-semibold text-slate-800 text-sm">${parseFloat(detailAsset.purchase_cost).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Purchase Date</span>
                  <span className="font-semibold text-slate-800 text-sm">{detailAsset.purchase_date}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Building Coordinate</span>
                  <span className="font-semibold text-slate-800 text-sm">{detailAsset.location_details?.building || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Room / Rack</span>
                  <span className="font-semibold text-slate-800 text-sm">
                    {detailAsset.location_details?.room || 'N/A'} {detailAsset.location_details?.rack_number ? `(${detailAsset.location_details.rack_number})` : ''}
                  </span>
                </div>
              </div>

              {/* Append-Only Audit Logs Ledger */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-indigo-600" />
                  Append-Only History Trail (ISO 55001 Compliance)
                </h4>
                
                {detailAsset.histories && detailAsset.histories.length > 0 ? (
                  <div className="space-y-4 border-l-2 border-slate-100 pl-4 ml-2">
                    {detailAsset.histories.map((h: any) => (
                      <div key={h.id} className="relative space-y-1">
                        {/* Circle Indicator */}
                        <div className="absolute -left-[23px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-600 shadow"></div>
                        
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-bold text-slate-800 capitalize flex items-center gap-1">
                            {h.action.replace('_', ' ')}
                            {h.maintenance_cost > 0 && (
                              <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-semibold flex items-center gap-0.5">
                                <Wrench className="h-2.5 w-2.5" />
                                ${parseFloat(h.maintenance_cost).toLocaleString()}
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {new Date(h.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        
                        <p className="text-xs text-slate-500 leading-relaxed font-medium">
                          {h.notes || 'No description logged.'}
                        </p>

                        <div className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                          <span>By: {h.user?.name || 'System'}</span>
                          {h.submission_letter && (
                            <>
                              <span>•</span>
                              <span>Doc: {h.submission_letter?.letter_number}</span>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-4 text-center">No history logs recorded.</p>
                )}
              </div>

            </div>

            <div className="p-4 border-t border-slate-150 flex justify-end bg-slate-50/50 shrink-0">
              <button
                type="button"
                onClick={() => { setIsDetailOpen(false); setDetailAsset(null); }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition cursor-pointer"
              >
                Close Card
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
