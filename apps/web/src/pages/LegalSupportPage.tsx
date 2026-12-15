import { FileText, Mail, ShieldCheck } from 'lucide-react';

export function LegalSupportPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-16 sm:px-6">
      <div>
        <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
          Privacy, Terms & Support
        </h1>
        <p className="mt-2 text-slate-400">
          Clear, honest policies—without exaggerated claims.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-[#0b1220] p-6">
        <div className="flex items-center gap-2 text-emerald-400">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="text-xl font-bold text-white">Privacy Policy Summary</h2>
        </div>
        <ul className="mt-4 list-inside list-disc space-y-2 text-sm text-slate-300">
          <li>
            <strong>What we collect:</strong> Your email address for OTP login, active subscription
            records, payment transaction IDs, and WireGuard device public keys.
          </li>
          <li>
            <strong>What we do not store:</strong> We do not store your browsing history, destination
            websites, or DNS query contents.
          </li>
          <li>
            <strong>Jurisdiction & Compliance:</strong> Before production launch in India or other
            regions, server configurations and retention policies are reviewed against applicable
            local regulations.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-[#0b1220] p-6">
        <div className="flex items-center gap-2 text-cyan-400">
          <FileText className="h-5 w-5" />
          <h2 className="text-xl font-bold text-white">Terms & Refund Policy</h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Subscriptions renew according to the billing cycle you select (Monthly or Yearly) unless
          cancelled. Paid plans include a 7-day refund window if you experience technical issues that
          our support team cannot resolve.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-[#0b1220] p-6">
        <div className="flex items-center gap-2 text-emerald-400">
          <Mail className="h-5 w-5" />
          <h2 className="text-xl font-bold text-white">Contact & Support</h2>
        </div>
        <p className="mt-3 text-sm text-slate-300">
          Need help setting up WireGuard or managing billing? Reach us at{' '}
          <span className="font-mono text-emerald-300">support@dobbyvpn.example</span>.
        </p>
      </section>
    </div>
  );
}
