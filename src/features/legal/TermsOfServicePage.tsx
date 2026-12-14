import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import {
  FileText,
  ArrowLeft,
  Calendar,
  Scale,
  FileCheck,
  ExternalLink
} from 'lucide-react';

export const TermsOfServicePage: React.FC = () => {
  const location = useLocation();

  // Enable natural page scrolling and text selection for legal reading
  useEffect(() => {
    document.body.style.overflow = 'auto';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // Scroll to hash element if specified in URL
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

  const sections = [
    { id: 'acceptance', title: '1. Introduction and Acceptance of Terms' },
    { id: 'about-crm', title: '2. About Videep Solar CRM' },
    { id: 'eligibility', title: '3. Eligibility and User Accounts' },
    { id: 'user-roles', title: '4. User Roles and Role-Based Permissions' },
    { id: 'account-security', title: '5. Account Security and Password Responsibility' },
    { id: 'crm-leads', title: '6. CRM and Lead Management' },
    { id: 'customer-data', title: '7. Customer Information and Data Accuracy' },
    { id: 'quotations-orders', title: '8. Quotations and Sales Orders' },
    { id: 'inventory-stock', title: '9. Inventory and Stock Management' },
    { id: 'dispatch-management', title: '10. Dispatch Management' },
    { id: 'gst-billing', title: '11. GST Billing and Invoice Generation' },
    { id: 'reports-analytics', title: '12. Reports and Analytics' },
    { id: 'acceptable-use', title: '13. Acceptable Use Policy' },
    { id: 'intellectual-property', title: '14. Data Ownership and Intellectual Property' },
    { id: 'third-party-storage', title: '15. Data Storage and Third-Party Services (Google Firebase)' },
    { id: 'service-availability', title: '16. Service Availability and Maintenance' },
    { id: 'limitation-liability', title: '17. Limitation of Liability' },
    { id: 'suspension-termination', title: '18. Account Suspension and Termination' },
    { id: 'retention-deletion', title: '19. Data Retention and Account Deletion' },
    { id: 'privacy-policy', title: '20. Privacy Policy' },
    { id: 'changes-to-terms', title: '21. Changes to These Terms' },
    { id: 'governing-law', title: '22. Governing Law and Jurisdiction (India)' },
    { id: 'contact-info', title: '23. Contact Information' },
  ];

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
              to="/privacy-policy"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <FileCheck className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Privacy Policy</span>
            </Link>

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
              <Scale className="w-3.5 h-3.5 text-solar-500" />
              Official Terms of Service & Software License Agreement
            </span>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Effective Date: October 1, 2024
              </span>
              <span>•</span>
              <span className="font-semibold text-slate-700">
                Last Updated: November 25, 2026
              </span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight mb-3">
            Terms of Service
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
            These Terms of Service (&quot;Terms&quot;, &quot;Agreement&quot;) constitute a legally binding agreement between you (&quot;User&quot;, &quot;you&quot;, or &quot;your&quot;) and <strong className="text-navy-900">VIDEEP SOLAR SYSTEMS</strong> (&quot;Videep Solar&quot;, &quot;Company&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) governing your access to and use of the Videep Solar Enterprise CRM, Inventory Management & Billing Software across all platforms, including our web portal (
            <a href="https://videep-solar.web.app" className="text-navy-900 underline font-medium">videep-solar.web.app</a>), Windows desktop software, and Android mobile application (Package Identifier:{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs text-navy-900 font-mono">com.videepsolar.app</code>).
          </p>

          {/* Quick Anchor Badges */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
            <a href="#acceptance" className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-md border border-slate-200 transition-colors">
              Acceptance
            </a>
            <a href="#user-roles" className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-md border border-slate-200 transition-colors">
              User Roles
            </a>
            <a href="#quotations-orders" className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-md border border-slate-200 transition-colors">
              Quotations & Orders
            </a>
            <a href="#gst-billing" className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-md border border-slate-200 transition-colors">
              GST Billing
            </a>
            <a href="#acceptable-use" className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-md border border-amber-200 transition-colors font-medium">
              Acceptable Use
            </a>
            <a href="#limitation-liability" className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-md border border-slate-200 transition-colors">
              Liability
            </a>
            <a href="#governing-law" className="px-2.5 py-1 bg-navy-50 hover:bg-navy-100 text-navy-900 rounded-md border border-navy-200 transition-colors font-medium">
              Governing Law
            </a>
          </div>
        </div>

        {/* Table of Contents Accordion Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs mb-8">
          <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
            <FileText className="w-4 h-4 text-solar-500" />
            Table of Contents
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="text-slate-600 hover:text-navy-900 hover:underline py-1 transition-colors flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
                <span>{s.title}</span>
              </a>
            ))}
          </div>
        </div>

        {/* 23 Structured Content Sections */}
        <div className="space-y-8">
          {/* Section 1: Introduction and Acceptance of Terms */}
          <section id="acceptance" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                1
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Introduction and Acceptance of Terms
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                By downloading, installing, accessing, logging into, or using any component of the <strong className="text-navy-900">Videep Solar CRM, Inventory & Billing Platform</strong> (including web, desktop, and mobile editions), you acknowledge that you have read, understood, and agreed to be legally bound by these Terms of Service.
              </p>
              <p>
                If you are accessing or using this software on behalf of an organization, enterprise, or business partner, you represent and warrant that you possess full legal authority to bind that entity to this Agreement. If you do not have such authority, or if you do not agree to every provision of these Terms, you must immediately cease all access and uninstall any installed software components.
              </p>
            </div>
          </section>

          {/* Section 2: About Videep Solar CRM */}
          <section id="about-crm" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                2
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                About Videep Solar CRM
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                Videep Solar CRM is an integrated, specialized enterprise resource management platform engineered exclusively for the solar rooftop and commercial solar photovoltaic (PV) industry. The software powers end-to-end solar business workflows:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li>Customer lead qualification, telecalling disposition tracking, and sales pipeline management.</li>
                <li>On-site engineering feasibility surveys, GPS rooftop geotagging, shading analysis, and inspection media uploads.</li>
                <li>Dynamic Configure-Price-Quote (CPQ) generation using our standardized 41-item Master Bill of Materials (BOM).</li>
                <li>Sales order conversion, milestone stage tracking, and material requisitions.</li>
                <li>Depot inventory control, inward Goods Receipt Notes (GRN), and physical stock allocation.</li>
                <li>Dispatch logistics, transport manifests, and e-way bill generation.</li>
                <li>Statutory 70/30 composite solar Goods and Services Tax (GST) invoicing and customer payment receipting.</li>
              </ul>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                <strong>Important Advisory Disclaimer:</strong> The Videep Solar platform is an internal business management and operational automation tool. It does <strong>not</strong> constitute certified legal, chartered accountancy, or statutory taxation advice. Users remain solely responsible for validating tax rates, customer GSTIN accuracy, and statutory compliance with their respective tax advisors.
              </div>
            </div>
          </section>

          {/* Section 3: Eligibility and User Accounts */}
          <section id="eligibility" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                3
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Eligibility and User Accounts
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                The Videep Solar platform is an enterprise-tier business tool intended exclusively for authorized corporate personnel, certified solar technicians, installation engineers, and designated business representatives aged 18 years or older.
              </p>
              <p>
                <strong>Centralized Provisioning Model:</strong> User accounts cannot be created through open, public self-registration. All user accounts, login credentials, and permission scopes are provisioned, assigned, and managed directly by corporate administrators. You may only access the platform using credentials officially assigned to you by Videep Solar.
              </p>
            </div>
          </section>

          {/* Section 4: User Roles and Role-Based Permissions */}
          <section id="user-roles" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                4
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                User Roles and Role-Based Permissions
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-4 pl-0 sm:pl-12">
              <p>
                Access to application modules, financial records, customer personal data, and administrative actions is strictly governed by Role-Based Access Control (RBAC). Each user is assigned a specific operational role:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="font-bold text-navy-900 text-xs block mb-1">Super Admin / Root Administrator</span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Unrestricted access to all modules across all company locations, user provisioning, role matrix modification, margin overrides, lead deletion, database imports/exports, and global audit log inspection.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="font-bold text-navy-900 text-xs block mb-1">Admin / Finance Manager</span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    User administration, financial auditing, commercial proposal approvals, quotation sign-off, billing supervision, and corporate configuration.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="font-bold text-navy-900 text-xs block mb-1">Manager / Operations Head</span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Supervision of lead pipelines, team assignments, commercial quotation reviews, sales order approvals, executive analytics, and warehouse logistics oversight.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="font-bold text-navy-900 text-xs block mb-1">Sales Executive</span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Lead entry, telecalling follow-up logging, customer profile management, 41-item BOM quotation drafting, sales order creation, and stock availability lookup.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 sm:col-span-2">
                  <span className="font-bold text-navy-900 text-xs block mb-1">Technician / Field Survey Engineer</span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Mobile application access for rooftop feasibility surveys, GPS coordinates capture, upload of 4 mandatory inspection photos (structure, shadow, EB meter, inverter pit) and 120s site walk-around video, tilt angle validation, and technical transfer handoffs.
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500 italic">
                Users are strictly prohibited from attempting to access modules, records, or functions outside their designated role permissions or attempting privilege escalation.
              </p>
            </div>
          </section>

          {/* Section 5: Account Security and Password Responsibility */}
          <section id="account-security" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                5
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Account Security and Password Responsibility
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                You are individually responsible for maintaining the strict confidentiality of your authentication credentials (registered phone number, email address, and password). You agree not to share, disclose, or transfer your login credentials to any other individual or third party.
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 text-xs">
                <li>All actions, quotation edits, stock transfers, and financial transactions performed under your account are legally attributable to you.</li>
                <li>Newly provisioned accounts must complete a mandatory initial password change before accessing enterprise records.</li>
                <li>You must immediately notify Videep Solar corporate management if you detect or suspect any unauthorized access, session compromise, or security breach.</li>
              </ul>
            </div>
          </section>

          {/* Section 6: CRM and Lead Management */}
          <section id="crm-leads" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                6
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                CRM and Lead Management
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                The CRM module provides structured workflows for capturing solar inquiries, recording telecalling interactions, setting follow-up schedules, and tracking customer progression across sales stages.
              </p>
              <p>
                Users must ensure that lead sources, customer contact details, and follow-up disposition notes are recorded honestly and accurately. It is strictly prohibited to import, upload, or process unsolicited, fraudulent, scraped, or unlawfully obtained contact lists into the CRM database.
              </p>
            </div>
          </section>

          {/* Section 7: Customer Information and Data Accuracy */}
          <section id="customer-data" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                7
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Customer Information and Data Accuracy
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                Personnel entering customer data (including full names, delivery addresses, electricity board EB service numbers, connected load, electricity bills, and rooftop feasibility photos) must have authorized, legitimate business grounds to collect and process such information.
              </p>
              <p>
                Field technicians and sales personnel must obtain proper authorization from property owners prior to conducting rooftop surveys, recording GPS coordinates, or capturing on-site inspection photographs and video footage. Users are responsible for the physical accuracy of site measurements and recorded electrical data.
              </p>
            </div>
          </section>

          {/* Section 8: Quotations and Sales Orders */}
          <section id="quotations-orders" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                8
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Quotations and Sales Orders
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                The platform includes an automated Configure-Price-Quote (CPQ) calculation engine that generates 5-page commercial solar proposals based on our 41-item Master Bill of Materials (BOM), solar module wattage, inverter capacity, structure type, and statutory composite solar GST split (13.8%).
              </p>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 text-xs">
                <p>• <strong>Estimative Nature of Quotations:</strong> Automated quotations and subsidy calculations (such as PM Surya Ghar Muft Bijli Yojana) represent preliminary engineering estimates. Final approval depends on physical roof validation and electricity board (EB) grid connectivity approvals.</p>
                <p>• <strong>Managerial Sign-Off:</strong> Quotations drafted by sales representatives or technicians require administrative approval before official PDF proposals are released to clients.</p>
                <p>• <strong>Sales Order Finality:</strong> Converted Sales Orders represent binding commercial project commitments authorizing physical warehouse allocation and procurement.</p>
              </div>
            </div>
          </section>

          {/* Section 9: Inventory and Stock Management */}
          <section id="inventory-stock" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                9
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Inventory and Stock Management
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                The inventory module tracks warehouse stock ledgers, Goods Receipt Notes (GRN), inter-depot stock transfers, hardware reservations, and component serial numbers (solar modules, inverters, structures).
              </p>
              <p>
                Users authorized to update inventory must ensure physical counts match ledger entries accurately. It is strictly prohibited to manipulate stock balances, log fictitious inward shipments, or release reserved hardware without corresponding approved Sales Orders.
              </p>
            </div>
          </section>

          {/* Section 10: Dispatch Management */}
          <section id="dispatch-management" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                10
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Dispatch Management
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                Dispatch workflows oversee material picking, gate passes, vehicle registration, transporter identification, and e-way bill generation for solar project deliveries.
              </p>
              <p>
                Personnel issuing dispatch manifests must verify that items leaving company warehouses precisely match the approved BOM line items, quantities, and serial numbers. No material may be released without an authenticated digital dispatch manifest.
              </p>
            </div>
          </section>

          {/* Section 11: GST Billing and Invoice Generation */}
          <section id="gst-billing" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                11
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                GST Billing and Invoice Generation
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                The billing module computes composite solar GST in strict compliance with the statutory 70/30 goods-and-services split (70% goods @ 12% GST and 30% services @ 18% GST, yielding the effective 13.8% composite solar rate).
              </p>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 text-xs">
                <p>• <strong>User Responsibility for Accuracy:</strong> The user generating an invoice is solely responsible for verifying customer legal entity names, GSTIN validation, state POS codes, and applied tax percentages.</p>
                <p>• <strong>Immutability of Tax Invoices:</strong> Once finalized and numbered, tax invoices cannot be arbitrarily edited or deleted from the database. Any corrections or cancellations must be processed via formal Credit Notes or Debit Notes in accordance with the Central Goods and Services Tax (CGST) Act, 2017.</p>
              </div>
            </div>
          </section>

          {/* Section 12: Reports and Analytics */}
          <section id="reports-analytics" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                12
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Reports and Analytics
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                Reports, pipeline funnels, revenue projections, aging balances, and operational KPI charts generated by the software are provided strictly for internal business management and supervisory decision-making.
              </p>
              <p>
                While calculations utilize verified database transaction records, analytical dashboards do not replace formal audited corporate financial statements. Users must exercise independent professional judgment when making strategic procurement or financial commitments.
              </p>
            </div>
          </section>

          {/* Section 13: Acceptable Use Policy */}
          <section id="acceptable-use" className="bg-white rounded-2xl border border-amber-200/80 p-6 sm:p-8 shadow-xs relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-400" />
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold text-sm">
                13
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Acceptable Use Policy
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>You agree to use the software solely for lawful corporate solar business operations. You agree that you shall NOT:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  • Decompile, reverse engineer, disassemble, or derive source code from any software binary or bundle.
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  • Circumvent, bypass, or disable role-based security rules or access control boundaries.
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  • Use automated scraping, robots, spiders, or scripts to extract customer records or pricing databases.
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  • Introduce viruses, malware, trojans, or malicious code into Firebase storage or database collections.
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  • Intercept, spoof, or manipulate network traffic between clients and Google Cloud infrastructure.
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  • Export, copy, or distribute proprietary solar quotations, customer lists, or margin tables to unauthorized competitors.
                </div>
              </div>
            </div>
          </section>

          {/* Section 14: Data Ownership and Intellectual Property */}
          <section id="intellectual-property" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                14
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Data Ownership and Intellectual Property
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                <strong>Software IP:</strong> All proprietary rights, title, copyright, trademarks, user interfaces, branding, formulas, algorithms, 3D graphics, and source code of the Videep Solar platform are the exclusive intellectual property of <strong className="text-navy-900">VIDEEP SOLAR SYSTEMS</strong>.
              </p>
              <p>
                <strong>Customer & Business Data:</strong> All operational data, customer profiles, rooftop site survey photographs, quotation proposals, inventory ledgers, and billing records entered into the platform remain the confidential business property of Videep Solar Systems and its authenticated clients.
              </p>
            </div>
          </section>

          {/* Section 15: Data Storage and Third-Party Services (Google Firebase) */}
          <section id="third-party-storage" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                15
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Data Storage and Third-Party Services (Google Firebase)
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                The software leverages enterprise-grade cloud services provided by Google Cloud Platform / Google Firebase:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700 text-xs">
                <li><strong>Firebase Authentication:</strong> Encrypted user credentials and secure session token generation.</li>
                <li><strong>Cloud Firestore:</strong> Multi-tenant document database with server-side Security Rules enforcing tenant isolation.</li>
                <li><strong>Cloud Storage for Firebase:</strong> Encrypted object storage (<code className="font-mono text-slate-700">videep-solar.firebasestorage.app</code>) for rooftop survey photos, inspection videos, and quotation PDFs.</li>
                <li><strong>Firebase Hosting:</strong> High-availability SSL/TLS 1.3 static web distribution.</li>
              </ul>
              <p>
                While we select enterprise infrastructure adhering to high industry security standards, cloud uptime and infrastructure availability are subject to Google Cloud service level agreements.
              </p>
            </div>
          </section>

          {/* Section 16: Service Availability and Maintenance */}
          <section id="service-availability" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                16
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Service Availability and Maintenance
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                We endeavor to maintain continuous platform availability. However, the software is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis. Videep Solar does not warrant uninterrupted, error-free, or 100% bug-free operation.
              </p>
              <p>
                We reserve the right to perform scheduled system maintenance, deploy security patches, update software modules, or temporarily suspend access for urgent infrastructure maintenance without advance notice. Mobile applications feature offline caching (AsyncStorage) allowing technicians to record site surveys in areas with intermittent connectivity.
              </p>
            </div>
          </section>

          {/* Section 17: Limitation of Liability */}
          <section id="limitation-liability" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                17
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Limitation of Liability
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                To the maximum extent permitted by applicable Indian law, in no event shall <strong className="text-navy-900">VIDEEP SOLAR SYSTEMS</strong>, its management, partners, directors, employees, or authorized agents be liable for:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700 text-xs">
                <li>Any indirect, punitive, incidental, special, consequential, or exemplary damages.</li>
                <li>Loss of profits, loss of business revenue, loss of commercial reputation, loss of data, or operational downtime.</li>
                <li>Discrepancies resulting from inaccurate customer EB details, erroneous survey data provided by field staff, or unexpected electricity board tariff alterations.</li>
                <li>Rejections, delays, or reductions in government solar subsidies (such as PM Surya Ghar) imposed by external statutory agencies or electrical inspectorates.</li>
              </ul>
            </div>
          </section>

          {/* Section 18: Account Suspension and Termination */}
          <section id="suspension-termination" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                18
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Account Suspension and Termination
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                Videep Solar reserves the full right, in its sole discretion and without liability, to suspend, deactivate, or permanently terminate user credentials if:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 text-xs">
                <li>A user violates any provision of these Terms or the Acceptable Use Policy.</li>
                <li>A user engages in data tampering, unauthorized stock adjustment, or commercial misrepresentation.</li>
                <li>An employee or contractor leaves the organization or undergoes role reassignment.</li>
                <li>Suspension is requested by company management or required by statutory law enforcement.</li>
              </ul>
            </div>
          </section>

          {/* Section 19: Data Retention and Account Deletion */}
          <section id="retention-deletion" className="bg-white rounded-2xl border border-rose-200 p-6 sm:p-8 shadow-xs relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-rose-500" />
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold text-sm">
                19
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Data Retention and Account Deletion
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                In strict compliance with Google Play Developer Policies and Indian data protection guidelines, users and technicians may formally request account decommissioning and personal data deletion through our dedicated public portal:
              </p>
              <div className="p-3.5 bg-rose-50 rounded-xl border border-rose-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-rose-900">Dedicated Account Deletion Portal:</span>
                <Link
                  to="/delete-account"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold text-xs shadow-2xs transition-all"
                >
                  <span>Open Deletion Request Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
              <p className="text-xs text-slate-500">
                <strong>Statutory Retention Exception:</strong> While authentication profiles and non-statutory records are permanently purged within 30 days of verified request, finalized GST tax invoices, e-way bills, and payment records are retained for a mandatory 6 to 8 years pursuant to Section 36 of the Central Goods and Services Tax (CGST) Act, 2017. Solar module 25-year warranty records are archived to honor hardware guarantees.
              </p>
            </div>
          </section>

          {/* Section 20: Privacy Policy */}
          <section id="privacy-policy" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                20
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Privacy Policy
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                Your access to the platform is also governed by our comprehensive <strong className="text-navy-900">Privacy Policy</strong>, which explains how we collect, store, and safeguard personal data, employee records, rooftop survey photos, GPS coordinates, and mobile app permissions (Camera, Location, Audio, Notifications).
              </p>
              <p>
                Please review our official Privacy Policy at:{' '}
                <Link to="/privacy-policy" className="text-navy-900 underline font-semibold">
                  https://videep-solar.web.app/privacy-policy
                </Link>.
              </p>
            </div>
          </section>

          {/* Section 21: Changes to These Terms */}
          <section id="changes-to-terms" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                21
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Changes to These Terms
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed pl-0 sm:pl-12">
              <p>
                We reserve the right to revise or modify these Terms of Service periodically to reflect operational enhancements, new software features, or regulatory compliance updates. When changes occur, the updated Agreement will be posted on this page with a revised &quot;Last Updated&quot; date. Continued access or use of the software after updates constitutes affirmative acceptance of the revised Terms.
              </p>
            </div>
          </section>

          {/* Section 22: Governing Law and Jurisdiction (India) */}
          <section id="governing-law" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                22
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Governing Law and Jurisdiction (India)
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                These Terms of Service and any dispute, controversy, or claim arising out of or in connection with the software platform shall be governed by, construed, and enforced in accordance with the laws of the <strong className="text-navy-900">Republic of India</strong>, including the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023, without regard to conflict of law principles.
              </p>
              <p>
                You irrevocably agree that the competent courts situated in <strong className="text-navy-900">Coimbatore, Tamil Nadu, India</strong> shall possess exclusive jurisdiction to adjudicate any legal proceedings arising hereunder.
              </p>
            </div>
          </section>

          {/* Section 23: Contact Information */}
          <section id="contact-info" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center font-bold text-sm">
                23
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
                Contact Information
              </h2>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3 pl-0 sm:pl-12">
              <p>
                For legal inquiries, terms clarifications, or enterprise licensing questions regarding these Terms of Service, please contact our corporate office:
              </p>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <span className="font-bold text-navy-900 block text-sm">VIDEEP SOLAR SYSTEMS</span>
                <p className="text-slate-600"><strong>Head Office:</strong> Saravanampatti, Coimbatore, Tamil Nadu, India</p>
                <p className="text-slate-600">
                  <strong>Corporate Email:</strong>{' '}
                  <a href="mailto:BALRAVI.OPERATIONS@VIDEEPSOLAR.COM" className="text-navy-900 underline font-semibold">
                    BALRAVI.OPERATIONS@VIDEEPSOLAR.COM
                  </a>
                </p>
                <p className="text-slate-600">
                  <strong>Official Website:</strong>{' '}
                  <a href="https://videepsolar.com" target="_blank" rel="noopener noreferrer" className="text-navy-900 underline">
                    videepsolar.com
                  </a>
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Page Bottom Navigation Footer */}
        <div className="mt-12 pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 print:hidden">
          <p>
            © {new Date().getFullYear()} VIDEEP SOLAR SYSTEMS. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/privacy-policy" className="hover:text-navy-900 hover:underline">
              Privacy Policy
            </Link>
            <span>•</span>
            <Link to="/delete-account" className="hover:text-navy-900 hover:underline">
              Account Deletion
            </Link>
            <span>•</span>
            <a href="#acceptance" className="hover:text-navy-900 hover:underline">
              Top of Page
            </a>
          </div>
        </div>
      </main>
    </div>
  );
};
