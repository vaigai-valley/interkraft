import {
  Award,
  Building2,
  Factory,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { COMPANY_INFO } from "../data/company";

interface AboutCompanyViewProps {
  onOpenStudio: () => void;
}

export function AboutCompanyView({ onOpenStudio }: AboutCompanyViewProps) {
  return (
    <div className="flex flex-col gap-10 pb-6">
      {/* Hero Banner with subtle brand watermark */}
      <section className="relative overflow-hidden rounded-2xl bg-white border border-[#171614]/10 px-6 py-10 sm:px-10 sm:py-12">
        <img
          src={COMPANY_INFO.logoWatermarkUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute right-2 sm:right-8 top-1/2 -translate-y-1/2 w-[300px] sm:w-[440px] opacity-60 object-contain"
        />

        <div className="relative z-10 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#4E5B4C] mb-3">
            <span>Est. {COMPANY_INFO.foundedYear}</span>
            <span>·</span>
            <span>{COMPANY_INFO.region}</span>
            <span>·</span>
            <span>GSTIN: {COMPANY_INFO.gstin}</span>
          </div>

          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold tracking-tight text-[#171614] leading-[1.05]">
            {COMPANY_INFO.legalName}
          </h1>

          <p className="mt-2.5 text-sm sm:text-base font-medium text-[#4E5B4C]">
            {COMPANY_INFO.specialistLine}
          </p>
          <p className="mt-1 font-editorial italic text-xl sm:text-2xl text-[#696660]">
            &ldquo;{COMPANY_INFO.tagline}&rdquo;
          </p>

          <p className="mt-5 text-sm sm:text-[15px] leading-relaxed text-[#4A4843]">
            {COMPANY_INFO.overview}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href={COMPANY_INFO.cellHref}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-lg bg-[#171614] text-white text-xs sm:text-sm font-medium hover:bg-[#2E2D2A] transition"
            >
              <Phone className="w-4 h-4" />
              {COMPANY_INFO.cell}
            </a>
            <a
              href={COMPANY_INFO.phoneHref}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-lg border border-[#171614]/15 bg-[#F7F6F3] text-[#171614] text-xs sm:text-sm font-medium hover:border-[#171614]/40 transition"
            >
              <Phone className="w-4 h-4" />
              {COMPANY_INFO.phone}
            </a>
            <a
              href={COMPANY_INFO.emailHref}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-lg border border-[#171614]/15 bg-white text-[#171614] text-xs sm:text-sm font-medium hover:border-[#171614]/40 transition"
            >
              <Mail className="w-4 h-4" />
              {COMPANY_INFO.email}
            </a>
          </div>
        </div>
      </section>

      {/* About Founder + Key Stats */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-[#171614]/10 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#696660] mb-2">
            <Award className="w-4 h-4 text-[#4E5B4C]" />
            <span>About Founder</span>
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#171614] mb-3">
            {COMPANY_INFO.founder}
          </h2>
          <p className="text-sm sm:text-[15px] leading-relaxed text-[#4A4843]">
            {COMPANY_INFO.aboutFounder}
          </p>
        </div>

        <div className="rounded-2xl bg-[#171614] text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-white/60 mb-1">
              Registered Profile
            </div>
            <div className="font-editorial text-2xl font-semibold">
              {COMPANY_INFO.legalName}
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 pt-4 border-t border-white/15">
            <div>
              <dt className="text-[11px] text-white/60">Founded</dt>
              <dd className="mt-0.5 font-mono text-lg font-medium">
                {COMPANY_INFO.foundedYear}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-white/60">Product Lines</dt>
              <dd className="mt-0.5 font-mono text-lg font-medium">
                {COMPANY_INFO.productRange.length}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[11px] text-white/60">GSTIN</dt>
              <dd className="mt-0.5 font-mono text-sm tracking-wide">
                {COMPANY_INFO.gstin}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Nature of Business, Quality Assurance, Infrastructure, Clientele */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[
          {
            icon: Building2,
            label: "Nature of Business",
            body: COMPANY_INFO.natureOfBusiness,
          },
          {
            icon: ShieldCheck,
            label: "Quality Assurance",
            body: COMPANY_INFO.qualityAssurance,
          },
          {
            icon: Factory,
            label: "Infrastructure",
            body: COMPANY_INFO.infrastructure,
          },
          {
            icon: Users,
            label: "Clientele",
            body: COMPANY_INFO.clientele,
          },
        ].map(({ icon: Icon, label, body }) => (
          <div
            key={label}
            className="rounded-xl bg-white border border-[#171614]/10 p-6"
          >
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#F7F6F3] flex items-center justify-center text-[#4E5B4C]">
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="font-editorial text-2xl font-semibold text-[#171614]">
                {label}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[#4A4843]">{body}</p>
          </div>
        ))}
      </section>

      {/* Core Values */}
      <section>
        <div className="mb-4">
          <div className="text-xs font-mono uppercase tracking-wider text-[#696660]">
            Philosophy
          </div>
          <h2 className="font-editorial text-3xl font-semibold text-[#171614]">
            Craft, Innovation &amp; Trust
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COMPANY_INFO.values.map((item) => (
            <div
              key={item.title}
              className="rounded-xl bg-white border border-[#171614]/10 p-6"
            >
              <h3 className="font-semibold text-[15px] text-[#171614] mb-2">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#4A4843]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Product Range */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#696660]">
              Manufacturing Catalog
            </div>
            <h2 className="font-editorial text-3xl font-semibold text-[#171614]">
              Product Range
            </h2>
          </div>
          <span className="text-xs font-mono text-[#696660]">
            {COMPANY_INFO.productRange.length} core lines
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {COMPANY_INFO.productRange.map((prod) => (
            <div
              key={prod.title}
              className="rounded-xl bg-white border border-[#171614]/10 p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <h3 className="font-semibold text-[#171614] text-[15px]">
                  {prod.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4A4843]">
                  {prod.description}
                </p>
              </div>
              {prod.hsnCode && (
                <div className="pt-2 border-t border-[#171614]/8">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F7F6F3] text-[11px] font-mono text-[#4E5B4C]">
                    HSN {prod.hsnCode}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* HSN Code Directory */}
      <section>
        <div className="mb-4">
          <div className="text-xs font-mono uppercase tracking-wider text-[#696660]">
            Tax &amp; Classification
          </div>
          <h2 className="font-editorial text-3xl font-semibold text-[#171614]">
            HSN Codes
          </h2>
        </div>

        <div className="bg-white rounded-xl border border-[#171614]/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#171614]/10 text-xs text-[#696660]">
                  <th className="py-3.5 px-5 font-medium whitespace-nowrap">
                    HSN Code
                  </th>
                  <th className="py-3.5 px-5 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171614]/8 text-sm">
                {COMPANY_INFO.hsnCodes.map((entry) => (
                  <tr key={entry.code} className="hover:bg-[#F7F6F3]/60">
                    <td className="py-4 px-5 font-mono text-xs sm:text-sm font-medium text-[#4E5B4C] whitespace-nowrap align-top">
                      {entry.code}
                    </td>
                    <td className="py-4 px-5 text-sm leading-relaxed text-[#4A4843]">
                      {entry.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Future Development & Business Opportunities */}
      <section>
        <div className="mb-4">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#696660]">
            <Sparkles className="w-3.5 h-3.5 text-[#4E5B4C]" />
            <span>Vision Ahead</span>
          </div>
          <h2 className="font-editorial text-3xl font-semibold text-[#171614]">
            Future Development &amp; Opportunities
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {COMPANY_INFO.futureOpportunities.map((item) => (
            <div
              key={item.title}
              className="rounded-xl bg-white border border-[#171614]/10 p-5"
            >
              <h3 className="font-semibold text-sm text-[#171614] mb-1.5">
                {item.title}
              </h3>
              <p className="text-xs sm:text-[13px] leading-relaxed text-[#4A4843]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Registered Address & Contact Card */}
      <section className="rounded-2xl bg-white border border-[#171614]/10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#F7F6F3] flex items-center justify-center text-[#4E5B4C] shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#696660] mb-1">
              Registered Office &amp; Contact
            </div>
            <div className="font-editorial text-2xl font-semibold text-[#171614]">
              {COMPANY_INFO.legalName}
            </div>
            <address className="not-italic mt-1.5 text-sm leading-relaxed text-[#4A4843]">
              {COMPANY_INFO.addressLines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </address>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm text-[#171614]">
              <a href={COMPANY_INFO.cellHref} className="hover:underline">
                Cell: {COMPANY_INFO.cell}
              </a>
              <a href={COMPANY_INFO.phoneHref} className="hover:underline">
                Ph: {COMPANY_INFO.phone}
              </a>
              <a href={COMPANY_INFO.emailHref} className="text-[#4E5B4C] hover:underline">
                {COMPANY_INFO.email}
              </a>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenStudio}
          className="min-h-[44px] px-5 rounded-lg bg-[#171614] text-white text-sm font-medium hover:bg-[#2E2D2A] transition whitespace-nowrap shrink-0"
        >
          Open Design Studio
        </button>
      </section>
    </div>
  );
}
