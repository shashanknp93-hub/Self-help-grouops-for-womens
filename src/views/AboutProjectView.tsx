import React from 'react';
import {
  GraduationCap,
  Building2,
  AlertCircle,
  Lightbulb,
  Users,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  Database,
  ArrowRight,
  BookOpen,
  HeartHandshake,
  TrendingUp,
} from 'lucide-react';

export const AboutProjectView: React.FC = () => {
  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 text-white rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
            <GraduationCap className="w-4 h-4" />
            <span>College Community Engagement & Capstone Project</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Digital Record-Keeping System for Self-Help Groups
          </h1>
          <p className="text-emerald-100/90 text-sm sm:text-base leading-relaxed max-w-3xl">
            A community-centered, grassroots digital platform (e-SHG Samriddhi) created
            to transition rural women&apos;s Self-Help Groups from physical paper registers
            into transparent, error-free, and audit-ready digital accounting.
          </p>
          <p className="text-xs text-emerald-300 font-medium">
            Case Study & Live Demonstration: <strong className="text-white">Pragathi Mahila Self-Help Group</strong>, Sundaranagar, Bengaluru Rural, Karnataka.
          </p>

          <div className="pt-2 flex flex-wrap gap-4 text-xs text-emerald-300">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Full Local-First React Architecture</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Mobile-Friendly for Rural Animators</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Official Print-Ready Audit Statements</span>
            </div>
          </div>
        </div>
      </div>

      {/* Problem Statement vs Proposed Solution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Problem */}
        <div className="bg-white rounded-2xl p-6 sm:p-7 border border-rose-100 shadow-xs relative">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <span className="text-[11px] font-bold text-rose-500 uppercase tracking-wider block mb-1">
            The Rural Grassroots Problem
          </span>
          <h3 className="text-lg font-bold text-slate-800 mb-3">
            Fragile & Manual Paper Registers
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed space-y-2">
            Millions of Self-Help Groups (SHGs) under the National Rural Livelihoods Mission (NRLM)
            rely entirely on hand-written physical notebooks, khatavahis, and loose receipts.
          </p>
          <ul className="mt-4 space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
              <span><strong>Physical Damage:</strong> Paper registers are prone to insect damage, water spillage, or loss during monsoon meetings.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
              <span><strong>Calculation Errors:</strong> Manual arithmetic errors in cumulative interest, principal balances, and late fee deductions.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
              <span><strong>Lack of Instant Access:</strong> Searching 3 years of passbook entries takes hours of manual leaf-turning.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
              <span><strong>Bank Linkage Delays:</strong> Commercial banks demand audit-ready passbook statements before releasing micro-credit lines.</span>
            </li>
          </ul>
        </div>

        {/* Proposed Solution */}
        <div className="bg-white rounded-2xl p-6 sm:p-7 border border-emerald-100 shadow-xs relative">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <Lightbulb className="w-6 h-6" />
          </div>
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block mb-1">
            Our Digital Solution
          </span>
          <h3 className="text-lg font-bold text-slate-800 mb-3">
            Centralized e-SHG Samriddhi Platform
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            An intuitive, lightweight web portal tailored specifically for rural village federations,
            enabling seamless single-click record-keeping even on entry-level smartphones.
          </p>
          <ul className="mt-4 space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
              <span><strong>Automated Reconciliation:</strong> Recording a savings deposit or loan installment automatically updates member balances, general ledger, and dashboard metrics.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
              <span><strong>Instant Printable Receipts:</strong> Generates official physical slips and audit reports with President and Treasurer verification signatures.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
              <span><strong>Attendance & Minutes Matrix:</strong> Digital roll-call for monthly sabhas with instant compliance percentages.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
              <span><strong>Zero Barrier Entry:</strong> Works out-of-the-box in modern web browsers without complex server installation.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Target Users & Beneficiaries */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Target Stakeholders
          </span>
          <h3 className="text-lg font-bold text-slate-800">
            Who Benefits From This System?
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm mb-3">
              01
            </div>
            <h4 className="font-bold text-slate-800 text-sm">SHG Members</h4>
            <p className="text-xs text-slate-500 mt-1">
              Rural women micro-entrepreneurs who gain immediate visibility into their accumulated savings and loan repayment status.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm mb-3">
              02
            </div>
            <h4 className="font-bold text-slate-800 text-sm">SHG Office Bearers</h4>
            <p className="text-xs text-slate-500 mt-1">
              Group Presidents, Secretaries, and Treasurers who maintain monthly collections without computational headaches.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm mb-3">
              03
            </div>
            <h4 className="font-bold text-slate-800 text-sm">Bank Sakhis & CRTs</h4>
            <p className="text-xs text-slate-500 mt-1">
              Community Resource Persons and Bank Facilitators who audit records and file credit linkage loan proposals with SBI/PNB.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-sm mb-3">
              04
            </div>
            <h4 className="font-bold text-slate-800 text-sm">NRLM Coordinators</h4>
            <p className="text-xs text-slate-500 mt-1">
              Block and District Livelihood Mission officers who monitor federation health, loan recovery ratios, and social capital.
            </p>
          </div>
        </div>
      </div>

      {/* Expected Quantitative & Qualitative Benefits */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Expected Outcomes
          </span>
          <h3 className="text-lg font-bold text-slate-800">
            Demonstrated Benefits & Community Impact
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">90% Paperwork Reduction</h4>
              <p className="text-xs text-slate-500 mt-1">
                Eliminates physical khatavahi registers, passbook re-printing, and manual receipt stamping.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">100% Arithmetic Accuracy</h4>
              <p className="text-xs text-slate-500 mt-1">
                Zero calculation mistakes in interest computation, penalty apportionment, and outstanding loan amortization.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Instant Audit Readiness</h4>
              <p className="text-xs text-slate-500 mt-1">
                One-click generation of consolidated balance sheets and member summaries for annual general audits.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-teal-50 text-teal-600 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Transparent Peer Governance</h4>
              <p className="text-xs text-slate-500 mt-1">
                Complete transparency among all members prevents favoritism and strengthens interpersonal trust in the group.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Poverty Alleviation & Credit</h4>
              <p className="text-xs text-slate-500 mt-1">
                Faster loan approvals ensure women can purchase livestock, seeds, or tailoring machinery right on time.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Digital Financial Literacy</h4>
              <p className="text-xs text-slate-500 mt-1">
                Acts as a stepping stone for rural women to adopt UPI payments, digital banking, and mobile governance.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Architecture & College Project Credentials */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-emerald-400" />
          <h3 className="font-bold text-base text-white">
            System Architecture & Engineering Highlights
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-300">
          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700">
            <span className="font-bold text-emerald-400 block mb-1 text-sm">Front-End & UI</span>
            <p>
              Built using <strong>React 19, TypeScript, and Tailwind CSS v4</strong>. Fully responsive across
              mobile, tablet, and widescreen desktop monitors.
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700">
            <span className="font-bold text-emerald-400 block mb-1 text-sm">Storage & Persistence</span>
            <p>
              Local-first React Context architecture with automatic browser <strong>localStorage persistence</strong>.
              Structured with clear interfaces ready for REST/GraphQL cloud backends.
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700">
            <span className="font-bold text-emerald-400 block mb-1 text-sm">Printing & Exporting</span>
            <p>
              Built-in <strong>@media print</strong> CSS rules for standard A4 paper vouchers, CSV data export,
              and JSON full-database backup capabilities.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
          <span>Developed as a Capstone Community Technology Project</span>
          <span className="text-emerald-400 font-semibold">e-SHG Samriddhi v1.0.0</span>
        </div>
      </div>
    </div>
  );
};
