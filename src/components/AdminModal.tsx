import React, { useState } from 'react';
import { ShieldCheck, X, Search, Plus, Trash2, Edit3, Printer, Calendar, Check, AlertCircle, CheckCircle2, FileText, Download, RotateCcw, Scroll } from 'lucide-react';
import { Booking, BookingStatus, CalendarDateOverride, CalendarStatus } from '../types';
import { STUDIO_INFO, INITIAL_BOOKINGS, INITIAL_DATE_OVERRIDES, PACKAGES_DATA } from '../data/weddingData';
import { PrintableReceipt } from './PrintableReceipt';
import { PrintableInvoice } from './PrintableInvoice';
import { PrintableAgreement } from './PrintableAgreement';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookings: Booking[];
  dateOverrides: CalendarDateOverride[];
  onUpdateBookings: (updated: Booking[]) => void;
  onUpdateDateOverrides: (updated: CalendarDateOverride[]) => void;
  onResetData: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  onClose,
  bookings,
  dateOverrides,
  onUpdateBookings,
  onUpdateDateOverrides,
  onResetData,
}) => {
  const [activeTab, setActiveTab] = useState<'bookings' | 'calendar' | 'addBooking'>('bookings');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Selected booking and doc for Print inside Admin
  const [activePrintDoc, setActivePrintDoc] = useState<{ booking: Booking; type: 'RECEIPT' | 'INVOICE' | 'AGREEMENT' } | null>(null);

  // Edit booking modal inside admin
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);

  // Add booking form state
  const [newCustName, setNewCustName] = useState('');
  const [newBride, setNewBride] = useState('');
  const [newGroom, setNewGroom] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newVenue, setNewVenue] = useState('');
  const [newPackage, setNewPackage] = useState(PACKAGES_DATA[1].name);
  const [newPrice, setNewPrice] = useState(PACKAGES_DATA[1].price);
  const [newAdvance, setNewAdvance] = useState(25000);
  const [newStatus, setNewStatus] = useState<BookingStatus>('CONFIRMED');

  // Calendar manual date control state
  const [customDateKey, setCustomDateKey] = useState('');
  const [customDateStatus, setCustomDateStatus] = useState<CalendarStatus>('BOOKED');
  const [customDateNote, setCustomDateNote] = useState('');

  if (!isOpen) return null;

  // Filtered bookings
  const filteredBookings = bookings.filter((b) => {
    const matchesSearch =
      b.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.mobile.includes(searchQuery) ||
      b.weddingDate.includes(searchQuery) ||
      b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.venue.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Handle Delete Booking
  const handleDeleteBooking = (id: string) => {
    if (window.confirm(`Are you sure you want to remove booking ${id}?`)) {
      const updated = bookings.filter((b) => b.id !== id);
      onUpdateBookings(updated);
    }
  };

  // Handle Status change quick
  const handleQuickStatusChange = (id: string, newStat: BookingStatus) => {
    const updated = bookings.map((b) => {
      if (b.id === id) {
        return { ...b, status: newStat };
      }
      return b;
    });
    onUpdateBookings(updated);
  };

  // Save edited booking
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;

    const updated = bookings.map((b) => (b.id === editingBooking.id ? editingBooking : b));
    onUpdateBookings(updated);
    setEditingBooking(null);
  };

  // Handle Add New Offline Booking
  const handleCreateNewBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName || !newMobile || !newDate) return;

    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const newId = `SPS-2026-${randomDigits}`;

    const remaining = Math.max(0, newPrice - newAdvance);

    const created: Booking = {
      id: newId,
      customerName: newCustName.trim(),
      brideName: newBride.trim() || 'Bride',
      groomName: newGroom.trim() || 'Groom',
      mobile: newMobile.trim(),
      whatsapp: newMobile.trim(),
      email: '',
      weddingDate: newDate,
      eventDate: newDate,
      eventType: 'Wedding Photography & Cinema',
      venue: newVenue.trim() || 'Sirhind Venue',
      city: 'Sirhind',
      selectedPackage: newPackage,
      packagePrice: Number(newPrice) || 0,
      numberOfEvents: 2,
      specialRequirements: 'Offline manual studio booking entry.',
      advancePayment: Number(newAdvance) || 0,
      remainingAmount: remaining,
      bookingNotes: 'Created directly from Admin portal.',
      status: newStatus,
      createdAt: new Date().toISOString().split('T')[0]
    };

    onUpdateBookings([created, ...bookings]);

    // Also auto-add date override to calendar as booked
    if (newStatus === 'CONFIRMED' || newStatus === 'HOLD') {
      const existing = dateOverrides.filter((d) => d.date !== newDate);
      const newOverride: CalendarDateOverride = {
        date: newDate,
        status: newStatus === 'CONFIRMED' ? 'BOOKED' : 'HOLD',
        notes: `${newCustName} Wedding`
      };
      onUpdateDateOverrides([...existing, newOverride]);
    }

    // Reset fields
    setNewCustName('');
    setNewBride('');
    setNewGroom('');
    setNewMobile('');
    setNewDate('');
    setNewVenue('');
    setActiveTab('bookings');
  };

  // Handle Calendar Override Add/Update
  const handleSetDateStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customDateKey) return;

    const existing = dateOverrides.filter((d) => d.date !== customDateKey);
    const updated = [
      ...existing,
      {
        date: customDateKey,
        status: customDateStatus,
        notes: customDateNote.trim() || undefined
      }
    ];
    onUpdateDateOverrides(updated);
    setCustomDateKey('');
    setCustomDateNote('');
  };

  // Remove Date Override
  const handleRemoveDateOverride = (dateStr: string) => {
    const updated = dateOverrides.filter((d) => d.date !== dateStr);
    onUpdateDateOverrides(updated);
  };

  // Export Bookings to JSON
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(bookings, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `Sony_Photography_Sirhind_Bookings_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static print:inset-auto">
      {/* Main Admin Dialog */}
      <div className="bg-[#FDFBF7] rounded-3xl max-w-6xl w-full border border-[#EEDCC6] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] my-auto print:hidden">
        {/* Admin Header */}
        <div className="bg-[#352516] text-[#FDFBF7] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#4B3621]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C0A080] text-[#352516] flex items-center justify-center font-bold">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#FDFBF7]">
                SONY PHOTOGRAPHY SIRHIND — STUDIO ADMIN
              </h2>
              <p className="text-xs text-[#EEDCC6]/80">
                Bookings Management, Calendar Lock & Receipt Generation Dashboard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportJSON}
              className="px-3 py-1.5 rounded-lg bg-[#4B3621] hover:bg-[#5C4033] text-[#FDFBF7] text-xs font-semibold flex items-center gap-1.5 transition-colors border border-[#C0A080]/30"
              title="Backup Bookings data"
            >
              <Download className="w-3.5 h-3.5 text-[#C0A080]" />
              <span className="hidden sm:inline">Export Backup</span>
            </button>

            <button
              onClick={onResetData}
              className="px-3 py-1.5 rounded-lg bg-[#4B3621] hover:bg-[#5C4033] text-[#FDFBF7] text-xs font-semibold flex items-center gap-1.5 transition-colors border border-[#C0A080]/30"
              title="Reset Demo Data"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#C0A080]" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-[#4B3621] px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs border-b border-[#352516]">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('bookings')}
              className={`px-4 py-2 rounded-lg font-bold transition-all ${
                activeTab === 'bookings'
                  ? 'bg-[#C0A080] text-[#352516] shadow-sm'
                  : 'text-[#FDFBF7] hover:bg-white/10'
              }`}
            >
              All Bookings ({bookings.length})
            </button>

            <button
              onClick={() => setActiveTab('calendar')}
              className={`px-4 py-2 rounded-lg font-bold transition-all ${
                activeTab === 'calendar'
                  ? 'bg-[#C0A080] text-[#352516] shadow-sm'
                  : 'text-[#FDFBF7] hover:bg-white/10'
              }`}
            >
              Calendar Date Control ({dateOverrides.length} Blocked)
            </button>

            <button
              onClick={() => setActiveTab('addBooking')}
              className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'addBooking'
                  ? 'bg-[#C0A080] text-[#352516] shadow-sm'
                  : 'text-[#FDFBF7] hover:bg-white/10'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Offline Booking</span>
            </button>
          </div>

          <div className="text-[#EEDCC6]/80 text-[11px] hidden md:block">
            Studio Hotline: {STUDIO_INFO.phone1}
          </div>
        </div>

        {/* Tab 1: Bookings Management View */}
        {activeTab === 'bookings' && (
          <div className="p-6 overflow-y-auto flex-1 space-y-4">
            {/* Search & Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#4B3621]/60" />
                <input
                  type="text"
                  placeholder="Search by name, phone, date, ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-[#EEDCC6] text-xs text-[#4B3621] focus:outline-none focus:ring-2 focus:ring-[#4B3621]"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs text-[#4B3621]/70 font-semibold">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white border border-[#EEDCC6] text-xs text-[#4B3621] font-semibold focus:outline-none"
                >
                  <option value="ALL">All Bookings</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="HOLD">Hold / Pending</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Bookings Table */}
            <div className="bg-white rounded-2xl border border-[#EEDCC6] overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F4EDE4] text-[#4B3621] border-b border-[#EEDCC6] font-bold uppercase text-[10px] tracking-wider">
                      <th className="p-3">Booking ID & Date</th>
                      <th className="p-3">Customer & Couple</th>
                      <th className="p-3">Contact</th>
                      <th className="p-3">Venue & City</th>
                      <th className="p-3">Package & Advance</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEDCC6]/50">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-[#4B3621]/60">
                          No bookings found matching your search.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-[#FDFBF7] transition-colors">
                          {/* ID & Date */}
                          <td className="p-3 whitespace-nowrap">
                            <div className="font-mono font-bold text-[#4B3621]">{b.id}</div>
                            <div className="text-[11px] font-semibold text-[#C0A080] mt-0.5">
                              📅 {b.weddingDate}
                            </div>
                          </td>

                          {/* Customer & Couple */}
                          <td className="p-3">
                            <div className="font-bold text-[#4B3621]">{b.customerName}</div>
                            <div className="text-[11px] text-[#4B3621]/70">
                              {b.brideName} & {b.groomName}
                            </div>
                          </td>

                          {/* Contact */}
                          <td className="p-3 whitespace-nowrap">
                            <div>📞 {b.mobile}</div>
                            {b.email && <div className="text-[10px] text-[#4B3621]/60">✉️ {b.email}</div>}
                          </td>

                          {/* Venue */}
                          <td className="p-3">
                            <div className="font-medium text-[#4B3621] line-clamp-1">{b.venue}</div>
                            <div className="text-[10px] text-[#C0A080]">{b.city}</div>
                          </td>

                          {/* Package & Payment */}
                          <td className="p-3 whitespace-nowrap">
                            <div className="font-semibold text-[#4B3621]">{b.selectedPackage}</div>
                            <div className="text-[11px]">
                              Paid: <span className="font-bold text-green-700">₹{b.advancePayment.toLocaleString('en-IN')}</span> / Due: <span className="font-bold text-[#C0A080]">₹{b.remainingAmount.toLocaleString('en-IN')}</span>
                            </div>
                          </td>

                          {/* Status */}
                          <td className="p-3 whitespace-nowrap">
                            <select
                              value={b.status}
                              onChange={(e) => handleQuickStatusChange(b.id, e.target.value as BookingStatus)}
                              className={`px-2 py-1 rounded-md text-[11px] font-bold border ${
                                b.status === 'CONFIRMED'
                                  ? 'bg-green-50 text-green-800 border-green-300'
                                  : b.status === 'HOLD'
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : b.status === 'COMPLETED'
                                  ? 'bg-blue-50 text-blue-800 border-blue-300'
                                  : 'bg-red-50 text-red-800 border-red-300'
                              }`}
                            >
                              <option value="CONFIRMED">CONFIRMED</option>
                              <option value="HOLD">HOLD</option>
                              <option value="COMPLETED">COMPLETED</option>
                              <option value="CANCELLED">CANCELLED</option>
                            </select>
                          </td>

                          {/* Actions */}
                          <td className="p-3 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Print Invoice */}
                              <button
                                onClick={() => setActivePrintDoc({ booking: b, type: 'INVOICE' })}
                                className="p-1.5 rounded-lg bg-[#FDFBF7] hover:bg-[#4B3621] text-[#4B3621] hover:text-white border border-[#EEDCC6] transition-colors cursor-pointer"
                                title="Print A4 Tax Invoice"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>

                              {/* Print Agreement */}
                              <button
                                onClick={() => setActivePrintDoc({ booking: b, type: 'AGREEMENT' })}
                                className="p-1.5 rounded-lg bg-[#FDFBF7] hover:bg-[#4B3621] text-[#4B3621] hover:text-white border border-[#EEDCC6] transition-colors cursor-pointer"
                                title="Print Legal Contract / Agreement"
                              >
                                <Scroll className="w-3.5 h-3.5" />
                              </button>

                              {/* Print Receipt */}
                              <button
                                onClick={() => setActivePrintDoc({ booking: b, type: 'RECEIPT' })}
                                className="p-1.5 rounded-lg bg-[#FDFBF7] hover:bg-[#4B3621] text-[#4B3621] hover:text-white border border-[#EEDCC6] transition-colors cursor-pointer"
                                title="Print A4 Receipt"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit Booking */}
                              <button
                                onClick={() => setEditingBooking(b)}
                                className="p-1.5 rounded-lg bg-[#FDFBF7] hover:bg-[#4B3621] text-[#4B3621] hover:text-white border border-[#EEDCC6] transition-colors cursor-pointer"
                                title="Edit Booking Details"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete Booking */}
                              <button
                                onClick={() => handleDeleteBooking(b.id)}
                                className="p-1.5 rounded-lg bg-[#FEF2F2] hover:bg-red-600 text-red-700 hover:text-white border border-red-200 transition-colors cursor-pointer"
                                title="Delete Booking"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Calendar Date Control View */}
        {activeTab === 'calendar' && (
          <div className="p-6 overflow-y-auto flex-1 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Form to block/update a date */}
              <div className="bg-white rounded-2xl p-5 border border-[#EEDCC6] shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B3621] mb-4">
                  Set Date Availability Status
                </h3>
                <form onSubmit={handleSetDateStatus} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#4B3621] mb-1">
                      Target Wedding Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={customDateKey}
                      onChange={(e) => setCustomDateKey(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-xs text-[#4B3621] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4B3621] mb-1">
                      Status to Assign *
                    </label>
                    <select
                      value={customDateStatus}
                      onChange={(e) => setCustomDateStatus(e.target.value as CalendarStatus)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-xs font-semibold text-[#4B3621] focus:outline-none"
                    >
                      <option value="BOOKED">🔴 BOOKED (Prevent Double Booking)</option>
                      <option value="HOLD">🟡 HOLD / PENDING (Tentative Reservation)</option>
                      <option value="AVAILABLE">🟢 AVAILABLE (Open for Booking)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4B3621] mb-1">
                      Event / Client Reference Note
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Royal Wedding in Sirhind"
                      value={customDateNote}
                      onChange={(e) => setCustomDateNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-xs text-[#4B3621] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl bg-[#4B3621] hover:bg-[#352516] text-[#FDFBF7] text-xs font-bold uppercase tracking-wider transition-colors shadow-sm border border-[#C0A080]"
                  >
                    Update Calendar Date
                  </button>
                </form>
              </div>

              {/* List of currently locked / overridden dates */}
              <div className="md:col-span-2 bg-white rounded-2xl p-5 border border-[#EEDCC6] shadow-sm flex flex-col">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B3621]">
                    Currently Overridden & Blocked Dates ({dateOverrides.length})
                  </h3>
                </div>

                <div className="overflow-y-auto max-h-72 divide-y divide-[#EEDCC6]/50">
                  {dateOverrides.length === 0 ? (
                    <div className="text-center py-8 text-[#4B3621]/60 text-xs">
                      No custom date locks set. All dates default to Available.
                    </div>
                  ) : (
                    dateOverrides.map((override) => (
                      <div key={override.date} className="py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-3 h-3 rounded-full ${
                              override.status === 'BOOKED'
                                ? 'bg-red-500'
                                : override.status === 'HOLD'
                                ? 'bg-amber-500'
                                : 'bg-green-500'
                            }`}
                          />
                          <div>
                            <div className="font-bold text-xs text-[#4B3621]">{override.date}</div>
                            <div className="text-[11px] text-[#4B3621]/70">
                              {override.notes || override.status}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => handleRemoveDateOverride(override.date)}
                          className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-semibold transition-colors"
                        >
                          Clear Lock
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Add Offline Manual Booking */}
        {activeTab === 'addBooking' && (
          <div className="p-6 overflow-y-auto flex-1">
            <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 border border-[#EEDCC6] shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B3621] mb-4">
                Enter In-Studio / Offline Walk-In Booking
              </h3>
              <form onSubmit={handleCreateNewBooking} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-[#4B3621] mb-1">Customer Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Customer name"
                      value={newCustName}
                      onChange={(e) => setNewCustName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-[#4B3621] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#4B3621] mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile"
                      value={newMobile}
                      onChange={(e) => setNewMobile(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-[#4B3621] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-[#4B3621] mb-1">Bride Name</label>
                    <input
                      type="text"
                      placeholder="Bride name"
                      value={newBride}
                      onChange={(e) => setNewBride(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-[#4B3621] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#4B3621] mb-1">Groom Name</label>
                    <input
                      type="text"
                      placeholder="Groom name"
                      value={newGroom}
                      onChange={(e) => setNewGroom(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-[#4B3621] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-[#4B3621] mb-1">Wedding Date *</label>
                    <input
                      type="date"
                      required
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-[#4B3621] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#4B3621] mb-1">Venue Name</label>
                    <input
                      type="text"
                      placeholder="Venue / Gurdwara / Hall"
                      value={newVenue}
                      onChange={(e) => setNewVenue(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-[#4B3621] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-[#4B3621] mb-1">Package</label>
                    <select
                      value={newPackage}
                      onChange={(e) => {
                        setNewPackage(e.target.value);
                        const match = PACKAGES_DATA.find((p) => p.name === e.target.value);
                        if (match) setNewPrice(match.price);
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-[#4B3621] focus:outline-none"
                    >
                      {PACKAGES_DATA.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-[#4A3528] mb-1">Total Price (₹)</label>
                    <input
                      type="number"
                      value={newPrice}
                      onChange={(e) => setNewPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-[#4B3621] focus:outline-none font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#4A3528] mb-1">Advance Received (₹)</label>
                    <input
                      type="number"
                      value={newAdvance}
                      onChange={(e) => setNewAdvance(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#EEDCC6] text-[#15803D] focus:outline-none font-bold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-[#4B3621] hover:bg-[#352516] text-[#FDFBF7] font-bold text-xs uppercase tracking-wider transition-colors shadow-md mt-4 border border-[#C0A080]"
                >
                  Save Offline Booking & Generate ID
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Edit Booking Sub-modal */}
      {editingBooking && (
        <div className="fixed inset-0 z-60 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#FDFBF7] rounded-3xl max-w-lg w-full p-6 border border-[#EEDCC6] shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-[#EEDCC6] mb-4">
              <h3 className="font-bold text-sm text-[#4B3621]">Edit Booking: {editingBooking.id}</h3>
              <button onClick={() => setEditingBooking(null)} className="p-1 rounded hover:bg-[#F4EDE4]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#4B3621] mb-1">Customer Name</label>
                <input
                  type="text"
                  value={editingBooking.customerName}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#EEDCC6]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#4B3621] mb-1">Mobile</label>
                  <input
                    type="tel"
                    value={editingBooking.mobile}
                    onChange={(e) => setEditingBooking({ ...editingBooking, mobile: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#EEDCC6]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#4B3621] mb-1">Wedding Date</label>
                  <input
                    type="date"
                    value={editingBooking.weddingDate}
                    onChange={(e) => setEditingBooking({ ...editingBooking, weddingDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#EEDCC6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#4B3621] mb-1">Advance Paid (₹)</label>
                  <input
                    type="number"
                    value={editingBooking.advancePayment}
                    onChange={(e) => {
                      const adv = Number(e.target.value);
                      const rem = Math.max(0, editingBooking.packagePrice - adv);
                      setEditingBooking({ ...editingBooking, advancePayment: adv, remainingAmount: rem });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#EEDCC6] font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#4B3621] mb-1">Status</label>
                  <select
                    value={editingBooking.status}
                    onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value as BookingStatus })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#EEDCC6] font-bold"
                  >
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="HOLD">HOLD</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#4B3621] mb-1">Booking Notes</label>
                <textarea
                  rows={2}
                  value={editingBooking.bookingNotes}
                  onChange={(e) => setEditingBooking({ ...editingBooking, bookingNotes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#EEDCC6]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingBooking(null)}
                  className="px-4 py-2 rounded-xl bg-[#F4EDE4] text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#4B3621] text-white text-xs font-bold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Standalone Printable Document Modals with Print Support */}
      {activePrintDoc?.type === 'INVOICE' && (
        <PrintableInvoice
          booking={activePrintDoc.booking}
          onClose={() => setActivePrintDoc(null)}
          autoPrint={true}
        />
      )}
      {activePrintDoc?.type === 'AGREEMENT' && (
        <PrintableAgreement
          booking={activePrintDoc.booking}
          onClose={() => setActivePrintDoc(null)}
          autoPrint={true}
        />
      )}
      {activePrintDoc?.type === 'RECEIPT' && (
        <PrintableReceipt
          booking={activePrintDoc.booking}
          onClose={() => setActivePrintDoc(null)}
          autoPrint={true}
        />
      )}
    </div>
  );
};
