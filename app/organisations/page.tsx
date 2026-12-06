import Link from "next/link";
import { LegalLayout } from "@/components/LegalLayout";
import { EnquiryForm } from "@/components/EnquiryForm";
import { listings } from "@/lib/services/data";
import { pipelineCounts } from "@/lib/services/listings";

export const metadata = { title: "For organisations" };

export default function Organisations() {
  const c = pipelineCounts(listings);
  return (
    <LegalLayout
      title="For organisations"
      note="Cachet is a prototype. Nothing on this page is an offer with a price, and Cachet does not give legal advice to people or to organisations."
    >
      <p>
        Cachet helps people who move to France with their paperwork: a plan of steps in their words, French admin words explained, a check of their documents against the list we use, and a map of
        the offices near them. This page is for organisations that work with newcomers.
      </p>

      <h2>Who we would like to hear from</h2>
      <ul>
        <li>Universities and schools that welcome international students.</li>
        <li>Employers that hire people from abroad.</li>
        <li>Associations that help foreigners with their rights.</li>
        <li>Public bodies and local services.</li>
        <li>Companies with a service newcomers need: banking, insurance, housing, translation, language courses.</li>
      </ul>

      <h2>How Cachet plans to earn money</h2>
      <p>Cachet is free for the people who use it. The plan is for organisations to pay, in three ways:</p>
      <ul>
        <li>
          <strong>Pilots</strong> for organisations that welcome newcomers: Cachet set up for their people, with their own contacts and the steps that apply to them, paid by the organisation.
        </li>
        <li>
          <strong>Listings</strong> in the Services page for companies, labelled &ldquo;Cachet partner&rdquo; with what Cachet receives: a fee for being listed, or a fee per new customer.
        </li>
        <li>
          <strong>Monthly totals</strong> for partners: how many people agreed to have their visit to the partner&apos;s website counted. A number per month, never a name, an answer or a document.
        </li>
      </ul>
      <p>Prices are agreed case by case. None are published yet.</p>

      <h2>What a partner can never buy</h2>
      <ul>
        <li>A change to a step, a deadline, or the result of a document check. These come from official sources and fixed rules.</li>
        <li>A place above public services. In the Services page, public services always come first, then associations, then companies.</li>
        <li>Anyone&apos;s personal data, documents or plan. Cachet does not hold them: they stay on each person&apos;s device.</li>
        <li>A listing without the label that says what Cachet receives from it.</li>
      </ul>

      <h2>How a partnership moves</h2>
      <p>
        Prospect, then in discussion, then pilot, then signed. A partnership that ends becomes inactive. Only pilots and signed partners appear in the app, with their label; organisations that are
        prospects or in discussion are never shown as partners.
      </p>
      <p>
        Today Cachet has {c.pilot === 0 ? "no pilots" : c.pilot === 1 ? "one pilot" : `${c.pilot} pilots`} and{" "}
        {c.active === 0 ? "no signed partners" : c.active === 1 ? "one signed partner" : `${c.active} signed partners`}. You can see what is listed now in{" "}
        <Link className="font-semibold text-encre hover:underline" href="/app/services">
          Services
        </Link>
        .
      </p>

      <h2>Send an enquiry</h2>
      <p>
        Tell us who you are and what you have in mind. Your enquiry is locked in your browser with Cachet&apos;s public key before it is sent: this site&apos;s server stores the locked copy for 12
        months and cannot read it. Only the person who runs Cachet can open it, on their own device.
      </p>
      <EnquiryForm />
    </LegalLayout>
  );
}
