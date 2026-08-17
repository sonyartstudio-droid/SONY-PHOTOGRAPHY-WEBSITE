import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { ServicesSection } from './components/ServicesSection';
import { PackagesSection } from './components/PackagesSection';
import { GallerySection } from './components/GallerySection';
import { CalendarSection } from './components/CalendarSection';
import { BookingForm } from './components/BookingForm';
import { TestimonialsSection } from './components/TestimonialsSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { AdminModal } from './components/AdminModal';
import { BookingConfirmationModal } from './components/BookingConfirmationModal';
import { BookingToolsModal } from './components/BookingToolsModal';
import { DateConfirmationModal } from './components/DateConfirmationModal';
import { FloatingActions } from './components/FloatingActions';
import { Booking, CalendarDateOverride, CalendarStatus } from './types';
import { INITIAL_BOOKINGS, INITIAL_DATE_OVERRIDES } from './data/weddingData';

export default function App() {
  // LocalStorage-backed Bookings State
  const [bookings, setBookings] = useState<Booking[]>(() => {
    const saved = localStorage.getItem('sony_photography_bookings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved bookings', e);
      }
    }
    return INITIAL_BOOKINGS;
  });

  // LocalStorage-backed Date Overrides State
  const [dateOverrides, setDateOverrides] = useState<CalendarDateOverride[]>(() => {
    const saved = localStorage.getItem('sony_photography_calendar_overrides');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved calendar overrides', e);
      }
    }
    return INITIAL_DATE_OVERRIDES;
  });

  // UI state
  const [adminOpen, setAdminOpen] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [bookingToolsOpen, setBookingToolsOpen] = useState(false);
  const [draftBookingData, setDraftBookingData] = useState<Partial<Booking> | null>(null);

  // Date confirmation modal state
  const [dateConfirmModal, setDateConfirmModal] = useState<{
    isOpen: boolean;
    date: string;
    status: CalendarStatus;
    notes?: string;
  }>({
    isOpen: false,
    date: '2026-09-15',
    status: 'AVAILABLE'
  });

  // Pre-selection states when navigating from packages/calendar
  const [preselectedPackage, setPreselectedPackage] = useState<{ name: string; price: number } | null>(null);
  const [preselectedDate, setPreselectedDate] = useState<string | null>(null);

  // Persist bookings on change
  useEffect(() => {
    localStorage.setItem('sony_photography_bookings', JSON.stringify(bookings));
  }, [bookings]);

  // Persist date overrides on change
  useEffect(() => {
    localStorage.setItem('sony_photography_calendar_overrides', JSON.stringify(dateOverrides));
  }, [dateOverrides]);

  // Handle successful booking from client form
  const handleBookingSuccess = (newBooking: Booking) => {
    // 1. Add to bookings list
    const updatedBookings = [newBooking, ...bookings];
    setBookings(updatedBookings);

    // 2. Automatically lock the date in the calendar as BOOKED (or HOLD)
    const existingWithoutDate = dateOverrides.filter((d) => d.date !== newBooking.weddingDate);
    const newOverride: CalendarDateOverride = {
      date: newBooking.weddingDate,
      status: newBooking.status === 'CONFIRMED' ? 'BOOKED' : 'HOLD',
      notes: `${newBooking.customerName} Wedding (${newBooking.selectedPackage})`
    };
    setDateOverrides([...existingWithoutDate, newOverride]);

    // 3. Show confirmation modal
    setConfirmedBooking(newBooking);
  };

  // Handle package selection from Packages section
  const handleSelectPackage = (name: string, price: number) => {
    setPreselectedPackage({ name, price });
  };

  // Handle date selection from Calendar section
  const handleSelectDate = (dateStr: string) => {
    setPreselectedDate(dateStr);
  };

  // Handle selecting service to book
  const handleSelectServiceForBooking = (serviceTitle: string) => {
    setPreselectedPackage({
      name: `Special Service: ${serviceTitle}`,
      price: 50000
    });
  };

  // Open date confirmation slip modal
  const handleOpenDateConfirmation = (dateStr: string, status: CalendarStatus, notes?: string) => {
    setDateConfirmModal({
      isOpen: true,
      date: dateStr,
      status,
      notes
    });
  };

  // Handle transfer from Booking Tools to main form
  const handleSaveDraftToMainForm = (draft: Partial<Booking>) => {
    setDraftBookingData(draft);
    if (draft.weddingDate) setPreselectedDate(draft.weddingDate);
    if (draft.selectedPackage && draft.packagePrice) {
      setPreselectedPackage({ name: draft.selectedPackage, price: draft.packagePrice });
    }
    const elem = document.getElementById('booking');
    if (elem) elem.scrollIntoView({ behavior: 'smooth' });
  };

  // Reset to initial demo dataset
  const handleResetData = () => {
    if (window.confirm('Reset all bookings and calendar data back to initial demo studio records?')) {
      setBookings(INITIAL_BOOKINGS);
      setDateOverrides(INITIAL_DATE_OVERRIDES);
      localStorage.removeItem('sony_photography_bookings');
      localStorage.removeItem('sony_photography_calendar_overrides');
    }
  };

  const scrollToBooking = () => {
    const elem = document.getElementById('booking');
    if (elem) elem.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#3E2723] flex flex-col selection:bg-[#C0A080] selection:text-[#4B3621]">
      {/* Sticky Header */}
      <Header
        onOpenAdmin={() => setAdminOpen(true)}
        onSelectBookingTab={scrollToBooking}
      />

      {/* Main Content Sections */}
      <main className="flex-grow">
        {/* 1. Hero Section */}
        <Hero onBookClick={scrollToBooking} />

        {/* 2. About Studio & Heritage */}
        <AboutSection />

        {/* 3. Master Services (12 Services) */}
        <ServicesSection onSelectServiceForBooking={handleSelectServiceForBooking} />

        {/* 4. Wedding Packages & Custom Calculator */}
        <PackagesSection onSelectPackage={handleSelectPackage} />

        {/* 5. Live Interactive Booking Calendar */}
        <CalendarSection
          dateOverrides={dateOverrides}
          onSelectDateForBooking={handleSelectDate}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenDateConfirmation={handleOpenDateConfirmation}
        />

        {/* 6. Comprehensive Booking System with Function Details */}
        <BookingForm
          preselectedPackage={preselectedPackage}
          preselectedDate={preselectedDate}
          dateOverrides={dateOverrides}
          onBookingSuccess={handleBookingSuccess}
          onOpenBookingTools={() => setBookingToolsOpen(true)}
          draftData={draftBookingData}
        />

        {/* 7. Sikh & Punjabi Wedding Photo Gallery & Lightbox */}
        <GallerySection />

        {/* 8. Couple Testimonials */}
        <TestimonialsSection />

        {/* 9. Contact Section & Quick Enquiry */}
        <ContactSection onSelectBookingTab={scrollToBooking} />
      </main>

      {/* Footer */}
      <Footer onOpenAdmin={() => setAdminOpen(true)} />

      {/* Floating Action buttons for mobile WhatsApp and Call */}
      <FloatingActions
        onSelectBookingTab={scrollToBooking}
        onOpenBookingTools={() => setBookingToolsOpen(true)}
      />

      {/* Advanced Booking Tools & Function Detail Modal */}
      {bookingToolsOpen && (
        <BookingToolsModal
          isOpen={bookingToolsOpen}
          onClose={() => setBookingToolsOpen(false)}
          onLoadIntoBookingForm={handleSaveDraftToMainForm}
          onOpenInvoiceForDraft={(draft) => {
            setConfirmedBooking(draft);
            setBookingToolsOpen(false);
          }}
          onOpenAgreementForDraft={(draft) => {
            setConfirmedBooking(draft);
            setBookingToolsOpen(false);
          }}
        />
      )}

      {/* Date Confirmation Certificate & Slip Modal */}
      {dateConfirmModal.isOpen && (
        <DateConfirmationModal
          isOpen={dateConfirmModal.isOpen}
          onClose={() => setDateConfirmModal((prev) => ({ ...prev, isOpen: false }))}
          targetDate={dateConfirmModal.date}
          status={dateConfirmModal.status}
          notes={dateConfirmModal.notes}
          onProceedToBook={(dateStr) => {
            handleSelectDate(dateStr);
            scrollToBooking();
          }}
        />
      )}

      {/* Booking Confirmation Celebration Modal with A4 Print (Invoice, Agreement, Receipt) */}
      {confirmedBooking && (
        <BookingConfirmationModal
          booking={confirmedBooking}
          onClose={() => setConfirmedBooking(null)}
        />
      )}

      {/* Studio Admin Management Portal */}
      <AdminModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        bookings={bookings}
        dateOverrides={dateOverrides}
        onUpdateBookings={setBookings}
        onUpdateDateOverrides={setDateOverrides}
        onResetData={handleResetData}
      />
    </div>
  );
}
