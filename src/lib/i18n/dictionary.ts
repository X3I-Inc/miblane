/**
 * Admin-only i18n. Two languages, one flat-ish nested dictionary object
 * per language, both satisfying the same Dict type so a missing key in
 * either language fails to compile.
 */
import { priceReviewInTurkish } from "./price-review";

export type Lang = "en" | "tr";

export interface Dict {
  common: {
    save: string;
    saving: string;
    saved: string;
    cancel: string;
    edit: string;
    delete: string;
    deleteConfirm: string;
    add: string;
    actions: string;
    status: string;
    active: string;
    inactive: string;
    hidden: string;
    live: string;
    working: string;
    signedInAs: string;
    signOut: string;
    language: string;
  };
  nav: {
    dashboard: string;
    bookings: string;
    fleet: string;
    drivers: string;
    pricing: string;
    events: string;
    testimonials: string;
    faqs: string;
    leads: string;
  };
  dashboard: {
    title: string;
    description: string;
    totalRevenue: string;
    thisMonth: string;
    totalBookings: string;
    pendingConfirmation: string;
    newLeads: string;
    bookingsByStatus: string;
    noBookingsYet: string;
    upcomingRides: string;
    recentBookings: string;
    viewAll: string;
    noUpcomingRides: string;
  };
  bookings: {
    title: string;
    reservationsCount: (n: number) => string;
    exportCsv: string;
    searchPlaceholder: string;
    allStatuses: string;
    filter: string;
    reset: string;
    colReference: string;
    colCustomer: string;
    colPickup: string;
    colVehicle: string;
    colTotal: string;
    colStatus: string;
    noneFound: string;
    page: (p: number, of: number) => string;
    previous: string;
    next: string;
  };
  tripTime: {
    pickupLocation: string;
    dropoffLocation: string;
    sanFrancisco: string;
  };
  bookingDetail: {
    bookingTitle: (ref: string) => string;
    createdOn: string;
    back: string;
    tripDetails: string;
    service: string;
    vehicle: string;
    pickup: string;
    dropoff: string;
    pickupTime: string;
    duration: string;
    durationHours: (n: number) => string;
    passengers: string;
    luggage: string;
    flight: string;
    terminal: string;
    meetAndGreet: string;
    meetGreetAddOn: string;
    priceReview: string;
    priceReviewText: (text: string) => string;
    addressCheck: string;
    childSeat: string;
    yes: string;
    returnLabel: string;
    event: string;
    driver: string;
    specialRequests: string;
    customer: string;
    name: string;
    email: string;
    phone: string;
    payment: string;
    subtotal: string;
    gratuity: string;
    taxesFees: string;
    total: string;
    paid: string;
    viewInvoice: string;
    manage: string;
    paymentReceivedTitle: string;
    paymentReceivedBody: string;
    confirmBooking: string;
    denyRefund: string;
    denyConfirm: (amount: string) => string;
    denyReasonPrompt: string;
    updateStatus: string;
    assignDriver: string;
    unassigned: string;
    assign: string;
    internalNotes: string;
    saveNotes: string;
    dangerZone: string;
    cancelBooking: string;
    cancelConfirmWithRefund: (amount: string) => string;
    cancelConfirmNoRefund: string;
    cancelReasonPrompt: string;
    autoRefundNote: (amount: string) => string;
    msgBookingConfirmed: string;
    msgBookingDenied: string;
    msgStatusUpdated: string;
    msgDriverUpdated: string;
    msgNotesSaved: string;
    msgBookingCancelledRefunded: string;
    msgBookingCancelled: string;
    msgActionFailed: string;
  };
  drivers: {
    title: string;
    description: string;
    addDriver: string;
    editDriver: string;
    newDriver: string;
    name: string;
    phone: string;
    email: string;
    licenseNumber: string;
    status: string;
    notes: string;
    saveDriver: string;
    colDriver: string;
    colContact: string;
    colLicense: string;
    noDrivers: string;
    statusActive: string;
    statusOnTrip: string;
    statusInactive: string;
    saveError: string;
  };
  fleet: {
    title: string;
    description: string;
    addVehicle: string;
    editVehicle: string;
    newVehicle: string;
    name: string;
    class: string;
    imageUrl: string;
    description2: string;
    passengers: string;
    luggage: string;
    sortOrder: string;
    hourlyRate: string;
    minHours: string;
    baseFare: string;
    perMile: string;
    perMinute: string;
    classMultiplier: string;
    amenities: string;
    activeBookable: string;
    saveVehicle: string;
    colVehicle: string;
    colCapacity: string;
    colRates: string;
    paxBags: (pax: number, bags: number) => string;
    perHr: string;
    baseSuffix: string;
    saveError: string;
  };
  events: {
    title: string;
    description: string;
    addEvent: string;
    editEvent: string;
    newEvent: string;
    name: string;
    category: string;
    venue: string;
    city: string;
    start: string;
    end: string;
    surcharge: string;
    status: string;
    published: string;
    draft: string;
    archived: string;
    imageUrl: string;
    description2: string;
    highlight: string;
    createEvent: string;
    updateEvent: string;
    colEvent: string;
    colDates: string;
    colSurcharge: string;
    noEvents: string;
    archive: string;
    publish: string;
    deleteConfirm: string;
    saveError: string;
  };
  pricing: {
    title: string;
    description: string;
    colRule: string;
    colValue: string;
    fleetNote: string;
    fleetLink: string;
    off: string;
    hintGratuity: string;
    hintTax: string;
    hintPeak: string;
    hintVehicle: string;
  };
  faqs: {
    title: string;
    description: string;
    addFaq: string;
    question: string;
    answer: string;
    category: string;
    sortOrder: string;
    published: string;
    noFaqs: string;
    deleteConfirm: string;
  };
  testimonials: {
    title: string;
    description: string;
    addTestimonial: string;
    author: string;
    role: string;
    company: string;
    quote: string;
    rating: string;
    sortOrder: string;
    published: string;
    noTestimonials: string;
    deleteConfirm: string;
  };
  leads: {
    title: string;
    description: string;
    corporate: string;
    noLeads: string;
  };
  bookingStatus: Record<
    | "PENDING"
    | "AWAITING_PAYMENT"
    | "CONFIRMED"
    | "ASSIGNED"
    | "DRIVER_EN_ROUTE"
    | "PASSENGER_ON_BOARD"
    | "COMPLETED"
    | "CANCELLED"
    | "REFUNDED",
    string
  >;
  bookingType: Record<"ONE_WAY" | "ROUND_TRIP" | "HOURLY" | "AIRPORT_TRANSFER", string>;
}

export const dictionaries: Record<Lang, Dict> = {
  en: {
    common: {
      save: "Save",
      saving: "Saving…",
      saved: "Saved ✓",
      cancel: "Cancel",
      edit: "Edit",
      delete: "Delete",
      deleteConfirm: "Delete?",
      add: "Add",
      actions: "Actions",
      status: "Status",
      active: "Active",
      inactive: "Inactive",
      hidden: "Hidden",
      live: "Live",
      working: "Working…",
      signedInAs: "Signed in as",
      signOut: "Sign out",
      language: "Language",
    },
    nav: {
      dashboard: "Dashboard",
      bookings: "Bookings",
      fleet: "Fleet",
      drivers: "Drivers",
      pricing: "Pricing",
      events: "Events",
      testimonials: "Testimonials",
      faqs: "FAQs",
      leads: "Leads",
    },
    dashboard: {
      title: "Dashboard",
      description: "Revenue, bookings, and operations at a glance.",
      totalRevenue: "Total Revenue",
      thisMonth: "This Month",
      totalBookings: "Total Bookings",
      pendingConfirmation: "Pending Confirmation",
      newLeads: "New Leads",
      bookingsByStatus: "Bookings by Status",
      noBookingsYet: "No bookings yet.",
      upcomingRides: "Upcoming Rides",
      recentBookings: "Recent Bookings",
      viewAll: "View all",
      noUpcomingRides: "No upcoming rides.",
    },
    bookings: {
      title: "Bookings",
      reservationsCount: (n) => `${n} total reservation${n === 1 ? "" : "s"}`,
      exportCsv: "Export CSV",
      searchPlaceholder: "Search reference, name, email, phone, address…",
      allStatuses: "All statuses",
      filter: "Filter",
      reset: "Reset",
      colReference: "Reference",
      colCustomer: "Customer",
      colPickup: "Pickup",
      colVehicle: "Vehicle",
      colTotal: "Total",
      colStatus: "Status",
      noneFound: "No bookings found.",
      page: (p, of) => `Page ${p} of ${of}`,
      previous: "Previous",
      next: "Next",
    },
    tripTime: {
      pickupLocation: "pickup location",
      dropoffLocation: "drop-off location",
      sanFrancisco: "San Francisco time",
    },
    bookingDetail: {
      bookingTitle: (ref) => `Booking ${ref}`,
      createdOn: "Created",
      back: "Back",
      tripDetails: "Trip Details",
      service: "Service",
      vehicle: "Vehicle",
      pickup: "Pickup",
      dropoff: "Drop-off",
      pickupTime: "Pickup time",
      duration: "Duration",
      durationHours: (n) => `${n} hours`,
      passengers: "Passengers",
      luggage: "Luggage",
      flight: "Flight",
      terminal: "Terminal",
      meetAndGreet: "Meet & greet",
      meetGreetAddOn: "Meet & Greet / luggage assistance",
      priceReview: "Fare check needed:",
      priceReviewText: (text) => text,
      addressCheck: "Address check needed:",
      childSeat: "Child seat",
      yes: "Yes",
      returnLabel: "Return pickup",
      event: "Event",
      driver: "Driver",
      specialRequests: "Special requests:",
      customer: "Customer",
      name: "Name",
      email: "Email",
      phone: "Phone",
      payment: "Payment",
      subtotal: "Subtotal",
      gratuity: "Gratuity",
      taxesFees: "Taxes & fees",
      total: "Total",
      paid: "Paid",
      viewInvoice: "View Invoice",
      manage: "Manage",
      paymentReceivedTitle: "Payment received — awaiting your confirmation",
      paymentReceivedBody:
        "The customer has been emailed a receipt and told their reservation is pending. Confirming or denying sends them a second email with the outcome.",
      confirmBooking: "Confirm Booking",
      denyRefund: "Deny & Refund",
      denyConfirm: (amount) => `Deny this booking and refund ${amount}?`,
      denyReasonPrompt: "Reason for denial?",
      updateStatus: "Update Status",
      assignDriver: "Assign Driver",
      unassigned: "— Unassigned —",
      assign: "Assign",
      internalNotes: "Internal Notes",
      saveNotes: "Save Notes",
      dangerZone: "Danger Zone",
      cancelBooking: "Cancel Booking",
      cancelConfirmWithRefund: (amount) =>
        `Cancel this booking and refund the full ${amount} paid?`,
      cancelConfirmNoRefund: "Cancel this booking?",
      cancelReasonPrompt: "Cancellation reason?",
      autoRefundNote: (amount) => `Automatically refunds the ${amount} paid.`,
      msgBookingConfirmed: "Booking confirmed.",
      msgBookingDenied: "Booking denied and refunded.",
      msgStatusUpdated: "Status updated.",
      msgDriverUpdated: "Driver updated.",
      msgNotesSaved: "Notes saved.",
      msgBookingCancelledRefunded: "Booking cancelled and refunded.",
      msgBookingCancelled: "Booking cancelled.",
      msgActionFailed: "Action failed",
    },
    drivers: {
      title: "Drivers",
      description: "Manage chauffeurs available for driver assignment on bookings.",
      addDriver: "Add Driver",
      editDriver: "Edit Driver",
      newDriver: "New Driver",
      name: "Name",
      phone: "Phone",
      email: "Email",
      licenseNumber: "License number",
      status: "Status",
      notes: "Notes",
      saveDriver: "Save Driver",
      colDriver: "Driver",
      colContact: "Contact",
      colLicense: "License",
      noDrivers: "No drivers yet — add one to start assigning rides.",
      statusActive: "Active",
      statusOnTrip: "On Trip",
      statusInactive: "Inactive",
      saveError: "Failed to save driver",
    },
    fleet: {
      title: "Fleet",
      description: "Manage vehicles, capacities, amenities, and per-vehicle rates.",
      addVehicle: "Add Vehicle",
      editVehicle: "Edit Vehicle",
      newVehicle: "New Vehicle",
      name: "Name",
      class: "Class",
      imageUrl: "Image URL",
      description2: "Description",
      passengers: "Passengers",
      luggage: "Luggage",
      sortOrder: "Sort order",
      hourlyRate: "Hourly rate",
      minHours: "Min hours",
      baseFare: "Base fare",
      perMile: "Per mile",
      perMinute: "Per minute",
      classMultiplier: "Class multiplier",
      amenities: "Amenities (comma-separated)",
      activeBookable: "Active (bookable)",
      saveVehicle: "Save Vehicle",
      colVehicle: "Vehicle",
      colCapacity: "Capacity",
      colRates: "Rates",
      paxBags: (pax, bags) => `${pax} pax · ${bags} bags`,
      perHr: "/hr",
      baseSuffix: "base",
      saveError: "Failed to save vehicle",
    },
    events: {
      title: "Events",
      description: "Manage Bay Area events. Past events auto-archive daily.",
      addEvent: "Add Event",
      editEvent: "Edit Event",
      newEvent: "New Event",
      name: "Name",
      category: "Category",
      venue: "Venue",
      city: "City",
      start: "Start",
      end: "End",
      surcharge: "Surcharge (USD)",
      status: "Status",
      published: "Published",
      draft: "Draft",
      archived: "Archived",
      imageUrl: "Image URL",
      description2: "Description",
      highlight: "Highlight this event",
      createEvent: "Create Event",
      updateEvent: "Update Event",
      colEvent: "Event",
      colDates: "Dates",
      colSurcharge: "Surcharge",
      noEvents: "No events yet.",
      archive: "Archive",
      publish: "Publish",
      deleteConfirm: "Delete this event?",
      saveError: "Failed to save event",
    },
    pricing: {
      title: "Pricing Rules",
      description:
        "Adjust fees, multipliers, gratuity, taxes, and peak windows. Changes apply to all new quotes instantly.",
      colRule: "Rule",
      colValue: "Value",
      fleetNote: "Per-vehicle base fares and per-mile/per-minute rates are managed on the",
      fleetLink: "Fleet",
      off: "Off",
      hintGratuity: "decimal (0.20 = 20%)",
      hintTax: "decimal (0.08 = 8%)",
      hintPeak: "multiplier (1.15 = +15%)",
      hintVehicle: "multiplier",
    },
    faqs: {
      title: "FAQs",
      description: "Manage the questions shown on the homepage and service pages.",
      addFaq: "Add FAQ",
      question: "Question",
      answer: "Answer",
      category: "Category",
      sortOrder: "Sort order",
      published: "Published",
      noFaqs: "No FAQs yet.",
      deleteConfirm: "Delete?",
    },
    testimonials: {
      title: "Testimonials",
      description: "Curate client reviews shown on the homepage.",
      addTestimonial: "Add Testimonial",
      author: "Author",
      role: "Role",
      company: "Company",
      quote: "Quote",
      rating: "Rating (1-5)",
      sortOrder: "Sort order",
      published: "Published",
      noTestimonials: "No testimonials yet.",
      deleteConfirm: "Delete?",
    },
    leads: {
      title: "Leads & Inquiries",
      description: "Contact form submissions and corporate account requests.",
      corporate: "Corporate",
      noLeads: "No leads yet.",
    },
    bookingStatus: {
      PENDING: "Pending",
      AWAITING_PAYMENT: "Awaiting Payment",
      CONFIRMED: "Confirmed",
      ASSIGNED: "Assigned",
      DRIVER_EN_ROUTE: "Driver En Route",
      PASSENGER_ON_BOARD: "Passenger On Board",
      COMPLETED: "Completed",
      CANCELLED: "Cancelled",
      REFUNDED: "Refunded",
    },
    bookingType: {
      ONE_WAY: "One Way",
      ROUND_TRIP: "Round Trip",
      HOURLY: "Hourly",
      AIRPORT_TRANSFER: "Airport Transfer",
    },
  },
  tr: {
    common: {
      save: "Kaydet",
      saving: "Kaydediliyor…",
      saved: "Kaydedildi ✓",
      cancel: "İptal",
      edit: "Düzenle",
      delete: "Sil",
      deleteConfirm: "Silinsin mi?",
      add: "Ekle",
      actions: "İşlemler",
      status: "Durum",
      active: "Aktif",
      inactive: "Pasif",
      hidden: "Gizli",
      live: "Yayında",
      working: "İşleniyor…",
      signedInAs: "Oturum açan",
      signOut: "Çıkış yap",
      language: "Dil",
    },
    nav: {
      dashboard: "Panel",
      bookings: "Rezervasyonlar",
      fleet: "Filo",
      drivers: "Şoförler",
      pricing: "Fiyatlandırma",
      events: "Etkinlikler",
      testimonials: "Referanslar",
      faqs: "SSS",
      leads: "Talepler",
    },
    dashboard: {
      title: "Panel",
      description: "Gelir, rezervasyonlar ve operasyonlara genel bakış.",
      totalRevenue: "Toplam Gelir",
      thisMonth: "Bu Ay",
      totalBookings: "Toplam Rezervasyon",
      pendingConfirmation: "Onay Bekleyen",
      newLeads: "Yeni Talepler",
      bookingsByStatus: "Duruma Göre Rezervasyonlar",
      noBookingsYet: "Henüz rezervasyon yok.",
      upcomingRides: "Yaklaşan Yolculuklar",
      recentBookings: "Son Rezervasyonlar",
      viewAll: "Tümünü gör",
      noUpcomingRides: "Yaklaşan yolculuk yok.",
    },
    bookings: {
      title: "Rezervasyonlar",
      reservationsCount: (n) => `Toplam ${n} rezervasyon`,
      exportCsv: "CSV Dışa Aktar",
      searchPlaceholder: "Referans, isim, e-posta, telefon, adres ara…",
      allStatuses: "Tüm durumlar",
      filter: "Filtrele",
      reset: "Sıfırla",
      colReference: "Referans",
      colCustomer: "Müşteri",
      colPickup: "Alış",
      colVehicle: "Araç",
      colTotal: "Toplam",
      colStatus: "Durum",
      noneFound: "Rezervasyon bulunamadı.",
      page: (p, of) => `Sayfa ${p} / ${of}`,
      previous: "Önceki",
      next: "Sonraki",
    },
    tripTime: {
      pickupLocation: "alış yeri",
      dropoffLocation: "bırakış yeri",
      sanFrancisco: "San Francisco saati",
    },
    bookingDetail: {
      bookingTitle: (ref) => `Rezervasyon ${ref}`,
      createdOn: "Oluşturuldu",
      back: "Geri",
      tripDetails: "Yolculuk Detayları",
      service: "Hizmet",
      vehicle: "Araç",
      pickup: "Alış",
      dropoff: "Bırakış",
      pickupTime: "Alış saati",
      duration: "Süre",
      durationHours: (n) => `${n} saat`,
      passengers: "Yolcu",
      luggage: "Bagaj",
      flight: "Uçuş",
      terminal: "Terminal",
      meetAndGreet: "Karşılama hizmeti",
      meetGreetAddOn: "Karşılama / bagaj yardımı",
      priceReview: "Ücret kontrolü gerekli:",
      priceReviewText: priceReviewInTurkish,
      addressCheck: "Adres kontrolü gerekli:",
      childSeat: "Çocuk koltuğu",
      yes: "Evet",
      returnLabel: "Dönüş alışı",
      event: "Etkinlik",
      driver: "Şoför",
      specialRequests: "Özel istekler:",
      customer: "Müşteri",
      name: "İsim",
      email: "E-posta",
      phone: "Telefon",
      payment: "Ödeme",
      subtotal: "Ara toplam",
      gratuity: "Bahşiş",
      taxesFees: "Vergi & ücretler",
      total: "Toplam",
      paid: "Ödenen",
      viewInvoice: "Faturayı Görüntüle",
      manage: "Yönet",
      paymentReceivedTitle: "Ödeme alındı — onayınız bekleniyor",
      paymentReceivedBody:
        "Müşteriye makbuz e-postayla gönderildi ve rezervasyonunun beklemede olduğu bildirildi. Onaylama veya reddetme, sonucu bildiren ikinci bir e-posta gönderir.",
      confirmBooking: "Rezervasyonu Onayla",
      denyRefund: "Reddet ve İade Et",
      denyConfirm: (amount) => `Bu rezervasyonu reddedip ${amount} iade edilsin mi?`,
      denyReasonPrompt: "Red nedeni?",
      updateStatus: "Durumu Güncelle",
      assignDriver: "Şoför Ata",
      unassigned: "— Atanmadı —",
      assign: "Ata",
      internalNotes: "Dahili Notlar",
      saveNotes: "Notları Kaydet",
      dangerZone: "Tehlikeli Bölge",
      cancelBooking: "Rezervasyonu İptal Et",
      cancelConfirmWithRefund: (amount) =>
        `Bu rezervasyon iptal edilip ödenen ${amount} tamamı iade edilsin mi?`,
      cancelConfirmNoRefund: "Bu rezervasyon iptal edilsin mi?",
      cancelReasonPrompt: "İptal nedeni?",
      autoRefundNote: (amount) => `Ödenen ${amount} otomatik olarak iade edilir.`,
      msgBookingConfirmed: "Rezervasyon onaylandı.",
      msgBookingDenied: "Rezervasyon reddedildi ve iade edildi.",
      msgStatusUpdated: "Durum güncellendi.",
      msgDriverUpdated: "Şoför güncellendi.",
      msgNotesSaved: "Notlar kaydedildi.",
      msgBookingCancelledRefunded: "Rezervasyon iptal edildi ve iade edildi.",
      msgBookingCancelled: "Rezervasyon iptal edildi.",
      msgActionFailed: "İşlem başarısız oldu",
    },
    drivers: {
      title: "Şoförler",
      description: "Rezervasyonlara atanabilecek şoförleri yönetin.",
      addDriver: "Şoför Ekle",
      editDriver: "Şoförü Düzenle",
      newDriver: "Yeni Şoför",
      name: "İsim",
      phone: "Telefon",
      email: "E-posta",
      licenseNumber: "Ehliyet numarası",
      status: "Durum",
      notes: "Notlar",
      saveDriver: "Şoförü Kaydet",
      colDriver: "Şoför",
      colContact: "İletişim",
      colLicense: "Ehliyet",
      noDrivers: "Henüz şoför yok — yolculuk ataması yapmak için bir tane ekleyin.",
      statusActive: "Aktif",
      statusOnTrip: "Yolculukta",
      statusInactive: "Pasif",
      saveError: "Şoför kaydedilemedi",
    },
    fleet: {
      title: "Filo",
      description: "Araçları, kapasiteleri, olanakları ve araç başına ücretleri yönetin.",
      addVehicle: "Araç Ekle",
      editVehicle: "Aracı Düzenle",
      newVehicle: "Yeni Araç",
      name: "İsim",
      class: "Sınıf",
      imageUrl: "Görsel URL",
      description2: "Açıklama",
      passengers: "Yolcu",
      luggage: "Bagaj",
      sortOrder: "Sıralama",
      hourlyRate: "Saatlik ücret",
      minHours: "Min. saat",
      baseFare: "Baz ücret",
      perMile: "Mil başına",
      perMinute: "Dakika başına",
      classMultiplier: "Sınıf çarpanı",
      amenities: "Olanaklar (virgülle ayrılmış)",
      activeBookable: "Aktif (rezerve edilebilir)",
      saveVehicle: "Aracı Kaydet",
      colVehicle: "Araç",
      colCapacity: "Kapasite",
      colRates: "Ücretler",
      paxBags: (pax, bags) => `${pax} yolcu · ${bags} bagaj`,
      perHr: "/sa",
      baseSuffix: "baz",
      saveError: "Araç kaydedilemedi",
    },
    events: {
      title: "Etkinlikler",
      description: "Bay Area etkinliklerini yönetin. Geçmiş etkinlikler günlük olarak otomatik arşivlenir.",
      addEvent: "Etkinlik Ekle",
      editEvent: "Etkinliği Düzenle",
      newEvent: "Yeni Etkinlik",
      name: "İsim",
      category: "Kategori",
      venue: "Mekan",
      city: "Şehir",
      start: "Başlangıç",
      end: "Bitiş",
      surcharge: "Ek ücret (USD)",
      status: "Durum",
      published: "Yayında",
      draft: "Taslak",
      archived: "Arşivlendi",
      imageUrl: "Görsel URL",
      description2: "Açıklama",
      highlight: "Bu etkinliği öne çıkar",
      createEvent: "Etkinlik Oluştur",
      updateEvent: "Etkinliği Güncelle",
      colEvent: "Etkinlik",
      colDates: "Tarihler",
      colSurcharge: "Ek ücret",
      noEvents: "Henüz etkinlik yok.",
      archive: "Arşivle",
      publish: "Yayınla",
      deleteConfirm: "Bu etkinlik silinsin mi?",
      saveError: "Etkinlik kaydedilemedi",
    },
    pricing: {
      title: "Fiyatlandırma Kuralları",
      description:
        "Ücretleri, çarpanları, bahşişi, vergileri ve yoğun saat aralıklarını ayarlayın. Değişiklikler tüm yeni tekliflere anında uygulanır.",
      colRule: "Kural",
      colValue: "Değer",
      fleetNote: "Araç başına baz ücretler ve mil/dakika başına ücretler",
      fleetLink: "Filo",
      off: "Kapalı",
      hintGratuity: "ondalık (0.20 = %20)",
      hintTax: "ondalık (0.08 = %8)",
      hintPeak: "çarpan (1.15 = +%15)",
      hintVehicle: "çarpan",
    },
    faqs: {
      title: "SSS",
      description: "Ana sayfada ve hizmet sayfalarında gösterilen soruları yönetin.",
      addFaq: "SSS Ekle",
      question: "Soru",
      answer: "Cevap",
      category: "Kategori",
      sortOrder: "Sıralama",
      published: "Yayında",
      noFaqs: "Henüz SSS yok.",
      deleteConfirm: "Silinsin mi?",
    },
    testimonials: {
      title: "Referanslar",
      description: "Ana sayfada gösterilen müşteri yorumlarını düzenleyin.",
      addTestimonial: "Referans Ekle",
      author: "Yazar",
      role: "Unvan",
      company: "Şirket",
      quote: "Alıntı",
      rating: "Puan (1-5)",
      sortOrder: "Sıralama",
      published: "Yayında",
      noTestimonials: "Henüz referans yok.",
      deleteConfirm: "Silinsin mi?",
    },
    leads: {
      title: "Talepler",
      description: "İletişim formu gönderimleri ve kurumsal hesap talepleri.",
      corporate: "Kurumsal",
      noLeads: "Henüz talep yok.",
    },
    bookingStatus: {
      PENDING: "Beklemede",
      AWAITING_PAYMENT: "Ödeme Bekleniyor",
      CONFIRMED: "Onaylandı",
      ASSIGNED: "Atandı",
      DRIVER_EN_ROUTE: "Şoför Yolda",
      PASSENGER_ON_BOARD: "Yolcu Araçta",
      COMPLETED: "Tamamlandı",
      CANCELLED: "İptal Edildi",
      REFUNDED: "İade Edildi",
    },
    bookingType: {
      ONE_WAY: "Tek Yön",
      ROUND_TRIP: "Gidiş-Dönüş",
      HOURLY: "Saatlik",
      AIRPORT_TRANSFER: "Havalimanı Transferi",
    },
  },
};
