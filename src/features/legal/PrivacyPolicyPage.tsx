import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import {
  Shield,
  ArrowLeft,
  Calendar,
  Lock,
  Database,
  Trash2,
  UserCheck,
  Camera,
  Navigation,
  FileText,
  CheckCircle2,
  Mic,
  Bell,
  ExternalLink
} from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  const location = useLocation();

  // Enable natural page scrolling and text selection for legal reading
  useEffect(() => {
    document.body.style.overflow = 'auto';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // Scroll to hash element if specified in URL (e.g. #account-deletion, #contact)
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.hash]);

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] text-slate-800 font-sans antialiased selection:bg-solar-100 selection:text-solar-900 select-text">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="bg-white p-1.5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-center">
              <img
                src={logoImg}
                alt="VIDEEP SOLAR"
                className="h-8 object-contain transition-transform group-hover:scale-105"
              />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-navy-900 block leading-tight">
                VIDEEP SOLAR SYSTEMS
              </span>
              <span className="text-[10px] text-slate-500 font-medium block">
                CRM • Inventory • Billing • Mobile Platform
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg shadow-sm hover:shadow transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-solar-400" />
              <span>Back to Application</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Document Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm mb-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-solar-500 via-amber-400 to-solar-600" />

          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-navy-50 text-navy-900 border border-navy-100">
              <Shield className="w-3.5 h-3.5 text-solar-500" />
              Official Legal Document & Transparency Disclosure
            </span>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Effective: October 1, 2024
              </span>
              <span>•</span>
              <span className="font-semibold text-slate-700">
                Last Updated: November 24, 2026
              </span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight mb-3">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
            This Privacy Policy governs the collection, processing, storage, and protection of data within the{' '}
            <strong className="text-navy-900">VIDEEP SOLAR SYSTEMS</strong> suite of enterprise software, including our web portal (
            <a href="https://videep-solar.web.app" className="text-navy-900 underline font-medium">videep-solar.web.app</a>), Windows desktop CRM application, and the official Android field mobile application (Package Identifier:{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs text-navy-900 font-mono">com.videepsolar.app</code>).
          </p>

          {/* Quick Anchor Links */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
            <a href="#information-we-collect" className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-md border border-slate-200 transition-colors">
              1. Information We Collect
            </a>
            <a href="#how-we-use-information" className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-md border border-slate-200 transition-colors">
              2. How We Use Data
            </a>
            <a href="#data-storage-and-security" className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-md border border-slate-200 transition-colors">
              3. Firebase Storage & Security
            </a>
            <a href="#mobile-permissions" className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-md border border-amber-200 transition-colors font-medium">
              4. Mobile App Permissions
            </a>
            <a href="#account-deletion" className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded-md border border-rose-200 transition-colors font-medium">
              5. Account & Data Deletion
            </a>
          </div>
        </div>

        {/* Content Sections */}
        <div className="space-y-8">
          {/* Section 1: Introduction */}
          <section id="introduction" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                1
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Introduction & Scope
              </h2>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                <strong className="text-navy-900">VIDEEP SOLAR SYSTEMS</strong> (&quot;Videep Solar&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) operates an integrated solar energy enterprise resource platform designed for customer relationship management (CRM), solar photovoltaic (PV) rooftop site feasibility surveys, 41-item Master Bill of Materials (BOM) CPQ quotation generation, inventory ledger tracking, dispatch logistics, and GST billing.
              </p>
              <p>
                This policy applies to all users interacting with:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>Our live web application hosted at <a href="https://videep-solar.web.app" className="text-navy-900 underline font-medium">https://videep-solar.web.app</a>.</li>
                <li>The standalone Windows desktop application (64-bit installer & portable editions).</li>
                <li>The native Android mobile application distributed on Google Play Store (<code className="bg-slate-100 px-1 py-0.5 rounded text-xs font-mono text-navy-900">com.videepsolar.app</code>) utilized by authorized field engineers and technicians.</li>
              </ul>
              <p>
                By accessing or using any component of the Videep Solar platform, you acknowledge and agree to the data collection and operational practices described herein.
              </p>
            </div>
          </section>

          {/* Section 2: Information We Collect */}
          <section id="information-we-collect" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                2
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Information We Collect
              </h2>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed space-y-4 pl-0 sm:pl-12">
              <p>
                We collect only information strictly necessary to provide solar energy design, engineering verification, government subsidy calculation (such as PM Surya Ghar Muft Bijli Yojana), taxation, and billing operations.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <h3 className="font-semibold text-navy-900 text-sm mb-2 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-solar-500" />
                    Employee & Authorized User Data
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Name, corporate email address, registered phone number, organization branch (Coimbatore, Tirunelveli, Chennai), designated operational role (Admin, Manager, Sales, Technical, Accounts, Inventory), and secure authentication session tokens.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <h3 className="font-semibold text-navy-900 text-sm mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-solar-500" />
                    Customer & Solar Lead Records
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Customer full name, primary mobile number, alternate phone, delivery and installation address, district, state, pin code, electricity board (EB) service number, sanctioned connected load (kW), tariff category, and EB consumer name.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <h3 className="font-semibold text-navy-900 text-sm mb-2 flex items-center gap-2">
                    <Camera className="w-4 h-4 text-solar-500" />
                    Technical Site Survey Media & GPS
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Rooftop measurements, roof shadow obstacles, electrical panel capacity, 4 mandatory site inspection photos (panoramic roof, meter board, electrical panel, roof shadow), 1 site video, and precise geographic GPS coordinates (latitude, longitude) captured strictly during on-site feasibility evaluation.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <h3 className="font-semibold text-navy-900 text-sm mb-2 flex items-center gap-2">
                    <Database className="w-4 h-4 text-solar-500" />
                    Financial, Inventory & Invoicing Data
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    41-item Master Bill of Materials hardware line items (Adani 630W panels, Deye inverters, mounting structures, ACDB/DCDB, lightning arresters), composite GST computations (13.8%), central/state subsidy deductions, payment receipts, bank transaction references, dispatch records, and e-way bill certificates.
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-500 italic">
                * Note on Device & Technical Telemetry: When using our web portal or mobile application, standard operational logs (IP address, operating system version, browser user-agent, error logs, and timestamped authentication activity) are automatically captured to ensure multi-tenant boundary security and prevent unauthorized access.
              </p>
            </div>
          </section>

          {/* Section 3: How We Use Information */}
          <section id="how-we-use-information" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                3
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                How We Use Collected Information
              </h2>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                Collected data is processed exclusively for authentic business and engineering purposes:
              </p>
              <div className="space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <p><strong>Authentication & Role-Based Access Control:</strong> Verifying employee credentials, assigning granular organizational permissions (Admin, Sales, Technical, Accounts, Inventory), and maintaining secure sessions.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <p><strong>Rooftop Engineering & Feasibility Analysis:</strong> Utilizing site survey photos, electrical meter images, and GPS coordinates to verify physical feasibility for grid-tied solar PV installation.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <p><strong>CPQ Quotation Generation:</strong> Calculating multi-tier solar system pricing, applying the statutory 13.8% composite solar GST split, and computing National PM Surya Ghar subsidies.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <p><strong>Statutory Tax Invoicing & E-Way Bills:</strong> Generating compliance-grade tax invoices, tracking payments, and issuing dispatch manifests with vehicle registration and transporter details.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <p><strong>System Audit & Security:</strong> Recording immutable audit trails of stage changes, quotation approvals, stock adjustments, and administrative overrides.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Section 4: Data Storage and Security */}
          <section id="data-storage-and-security" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                4
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Data Storage, Infrastructure & Security Safeguards
              </h2>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                All Videep Solar application data is hosted on enterprise-grade Google Cloud Platform infrastructure utilizing Google Firebase services:
              </p>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-navy-900">
                  <Lock className="w-4 h-4 text-solar-500" />
                  Verified Cloud Architecture:
                </div>
                <p>• <strong>Firebase Authentication:</strong> Industry-standard credential hashing and encrypted token validation.</p>
                <p>• <strong>Cloud Firestore (Multi-Tenant):</strong> Database isolation with server-side Security Rules enforcing role and organization access boundaries.</p>
                <p>• <strong>Cloud Storage for Firebase:</strong> Encrypted object storage bucket (<code className="font-mono text-slate-700">videep-solar.firebasestorage.app</code>) for site survey photos, inspection videos, and PDF documents.</p>
                <p>• <strong>Firebase Hosting:</strong> High-availability SSL/TLS 1.3 encrypted static web distribution (<code className="font-mono text-slate-700">videep-solar.web.app</code>).</p>
              </div>

              <p>
                We implement transport-layer encryption (HTTPS / TLS 1.3) for all client-to-cloud communications and AES-256 server-side encryption at rest. While we apply comprehensive industry-standard procedural and technical safeguards, no electronic transmission over the internet or cloud storage architecture can be guaranteed to be 100% impenetrable. Consequently, we cannot warrant absolute, fail-safe security against all theoretical cyber threats.
              </p>
            </div>
          </section>

          {/* Section 5: Mobile App Permissions Disclosure (Google Play Requirement) */}
          <section id="mobile-permissions" className="bg-white rounded-2xl border border-amber-200/80 p-6 sm:p-8 shadow-xs relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-400" />
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold text-sm">
                5
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                  Mobile App Permissions & Data Safety (Google Play)
                </h2>
                <span className="text-xs text-amber-700 font-medium">
                  Applicable to Android Application: com.videepsolar.app
                </span>
              </div>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                In compliance with Google Play Developer Policies and Data Safety Declarations, the Videep Solar mobile application requests only runtime permissions essential to field operations:
              </p>

              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <Camera className="w-5 h-5 text-solar-500 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-navy-900 text-xs sm:text-sm">
                      Camera (<code className="font-mono text-xs">android.permission.CAMERA</code>)
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Required for field technicians to capture live photos and short videos of the customer roof, solar panel shadow zones, distribution boards, and electricity meter panels during technical feasibility site visits.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <Navigation className="w-5 h-5 text-solar-500 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-navy-900 text-xs sm:text-sm">
                      Precise & Approximate Location (<code className="font-mono text-xs">ACCESS_FINE_LOCATION</code>, <code className="font-mono text-xs">ACCESS_COARSE_LOCATION</code>)
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Used strictly when a technician initiates a site survey checklist to record the rooftop geographic coordinates (latitude, longitude) and verify that the inspection occurred at the customer installation address. Background location tracking is <strong>never</strong> performed.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <FileText className="w-5 h-5 text-solar-500 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-navy-900 text-xs sm:text-sm">
                      Storage & PDF Documents (<code className="font-mono text-xs">READ/WRITE_EXTERNAL_STORAGE</code>)
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Enables technicians and sales managers to save, download, and share compiled 5-page solar quotation PDFs and customer electricity bills locally on the mobile device.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <Mic className="w-5 h-5 text-solar-500 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-navy-900 text-xs sm:text-sm">
                      Audio / Microphone (<code className="font-mono text-xs">android.permission.RECORD_AUDIO</code>)
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Required when capturing the on-site rooftop walk-around and cable route inspection video (up to 120 seconds). Captures ambient sound and voice notes regarding rooftop shading obstacles and conduit pathways. Audio is securely stored inside the inspection video in Firebase Storage and never analyzed or shared with commercial third parties.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <Bell className="w-5 h-5 text-solar-500 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-navy-900 text-xs sm:text-sm">
                      Workflow Notifications (<code className="font-mono text-xs">android.permission.POST_NOTIFICATIONS</code>)
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Required on Android 13+ devices to deliver real-time operational notifications to technicians and sales managers (such as lead assignments, admin quotation approvals, and survey reviews). Contains zero marketing, advertising, or promotional content.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span><strong>No Advertising or Tracking:</strong> The mobile application contains <strong>zero ads</strong>, third-party analytics SDKs, or behavioral trackers.</span>
              </div>
            </div>
          </section>

          {/* Section 6: Data Sharing and Disclosure */}
          <section id="data-sharing" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                6
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Data Sharing and Disclosure
              </h2>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                <strong className="text-navy-900">Videep Solar does not sell, rent, monetize, or trade any personal or enterprise data</strong> to advertising networks, commercial aggregators, or unauthorized third parties.
              </p>
              <p>
                Data is shared strictly under the following limited conditions:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li><strong>Cloud Infrastructure Providers:</strong> Google Cloud Platform / Google Firebase as data sub-processors for hosting, storage, and authentication.</li>
                <li><strong>Statutory & Regulatory Authorities:</strong> Government bodies (such as Tamil Nadu Generation and Distribution Corporation - TANGEDCO, Ministry of New and Renewable Energy - MNRE, and GST tax authorities) where solar net-metering approvals or PM Surya Ghar subsidies require submission of electricity bills, sanctioned load documents, and technical site specifications.</li>
                <li><strong>Legal Compliance:</strong> When compelled by valid judicial court orders, governmental warrants, or statutory law enforcement mandates.</li>
              </ul>
            </div>
          </section>

          {/* Section 7: Data Retention & Account Deletion */}
          <section id="account-deletion" className="bg-white rounded-2xl border border-rose-200 p-6 sm:p-8 shadow-xs relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-rose-500" />
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold text-sm">
                7
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                  Data Retention & Account Deletion Procedures
                </h2>
                <span className="text-xs text-rose-600 font-medium">
                  Google Play Account Deletion & User Privacy Rights
                </span>
              </div>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed space-y-4 pl-0 sm:pl-12">
              <p>
                We retain user and customer records only as long as necessary to fulfill operational solar project obligations and comply with applicable statutory retention requirements.
              </p>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 text-xs">
                <p>• <strong>Active Accounts:</strong> Retained while the employee or technician remains active within the Videep Solar organization.</p>
                <p>• <strong>Quotations & CRM Records:</strong> Retained for active customer follow-up, warranty tracking (e.g. 25-year solar module performance warranty), and service lifecycle management.</p>
                <p>• <strong>Statutory Invoices:</strong> Maintained for a mandatory minimum period of 6 to 8 years in strict accordance with the Central Goods and Services Tax (CGST) Act, 2017 and Indian Companies Act.</p>
              </div>

              <div className="border border-rose-200 rounded-xl p-4 bg-rose-50/50">
                <h3 className="text-sm font-bold text-navy-900 mb-2 flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-rose-600" />
                  How to Request Account or Personal Data Deletion:
                </h3>
                <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                  Users, field technicians, or customers may request the deletion of their personal information or mobile application account by submitting a verified request:
                </p>

                <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-rose-900">Dedicated Online Deletion Form:</span>
                    <Link
                      to="/delete-account"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-rose-700 hover:bg-rose-800 text-white font-semibold text-xs shadow-2xs transition-all"
                    >
                      <span>Open Deletion Request Portal</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                  <p><strong>1. Direct Deletion URL:</strong> Access <Link to="/delete-account" className="text-navy-900 underline font-semibold">https://videep-solar.web.app/delete-account</Link> to submit your request without requiring login.</p>
                  <p><strong>2. Via Email:</strong> Send an email to <a href="mailto:BALRAVI.OPERATIONS@VIDEEPSOLAR.COM?subject=Account%20and%20Data%20Deletion%20Request" className="text-navy-900 underline font-semibold">BALRAVI.OPERATIONS@VIDEEPSOLAR.COM</a> with the subject line <em>&quot;Account and Data Deletion Request - [Your Name / Mobile Number]&quot;</em>.</p>
                  <p><strong>3. Via In-Person / Written Notice:</strong> Submit a written request to our Head Office at Saravanampatti, Coimbatore, Tamil Nadu.</p>
                  <p><strong>4. Processing Timeframe:</strong> Deletion requests are acknowledged within 48 hours and completed within <strong>30 days</strong> of identity verification.</p>
                  <p><strong>5. Effect of Deletion:</strong> Upon completion, your authentication profile, mobile tokens, and non-statutory records are permanently purged from Firebase Authentication and Firestore databases. Any records required under statutory tax laws will be securely archived and isolated from further operational use.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Section 8: User Rights */}
          <section id="user-rights" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                8
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                User Rights & Grievance Redressal
              </h2>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed space-y-2 pl-0 sm:pl-12">
              <p>Under applicable Indian data protection standards, users are entitled to:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li><strong>Right of Access:</strong> Request a summary of personal information held about you.</li>
                <li><strong>Right to Rectification:</strong> Request correction of inaccurate, incomplete, or outdated business and contact records.</li>
                <li><strong>Right to Withdraw Consent:</strong> Revoke mobile permissions (Camera, Location) at any time via Android Device Settings.</li>
                <li><strong>Right to Erasure:</strong> Request permanent removal of account credentials in accordance with our deletion policy above.</li>
              </ul>
            </div>
          </section>

          {/* Section 9: Children's Privacy */}
          <section id="childrens-privacy" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                9
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Children&apos;s Privacy
              </h2>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed pl-0 sm:pl-12">
              <p>
                Videep Solar is an enterprise business-to-business and business-to-consumer software platform intended strictly for authorized corporate personnel, adult property owners, and certified technicians aged 18 and older. We do not knowingly solicit, collect, or process personal data from children under 18 years of age. If you believe a minor has provided information through our systems, please contact us immediately for prompt record removal.
              </p>
            </div>
          </section>

          {/* Section 10: Changes to Policy */}
          <section id="changes-to-policy" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                10
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Changes to This Privacy Policy
              </h2>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed pl-0 sm:pl-12">
              <p>
                We may periodically update this Privacy Policy to reflect operational enhancements, software modifications, or statutory legal updates. When changes occur, the revised version will be published on this page with an updated &quot;Last Updated&quot; timestamp at the top of the document. Substantial policy changes affecting data processing will be notified through our web portal notification center or via corporate email.
              </p>
            </div>
          </section>
        </div>

        {/* Page Bottom Navigation Footer */}
        <div className="mt-12 pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 print:hidden">
          <p>
            © {new Date().getFullYear()} VIDEEP SOLAR SYSTEMS. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/terms-of-service" className="text-navy-900 font-semibold hover:underline">
              Terms of Service
            </Link>
            <span>•</span>
            <Link to="/delete-account" className="text-navy-900 font-semibold hover:underline">
              Account Deletion
            </Link>
            <span>•</span>
            <Link to="/" className="text-navy-900 font-semibold hover:underline">
              Back to Sign In
            </Link>
            <span>•</span>
            <a href="#introduction" className="hover:text-navy-900 hover:underline">
              Top of Page
            </a>
          </div>
        </div>
      </main>
    </div>
  );
};
