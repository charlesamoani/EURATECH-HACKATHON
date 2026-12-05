import { LegalLayout } from "@/components/LegalLayout";

export const metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <LegalLayout title="Privacy">
      <h2>What is stored, and where</h2>
      <ul>
        <li>Your answers, your plan, what we read from your documents and your check results are stored in your browser (localStorage) on this device only.</li>
        <li>There is no account. Our server does not keep your answers, documents or plan after it answers.</li>
        <li>You can export everything as a file, import it on another device, or erase it from the Me page.</li>
      </ul>
      <h2>What our server keeps</h2>
      <ul>
        <li>Request counters, to stop abuse: a number per minute, keyed by a scrambled (salted hash) form of your IP address, deleted after two days. No content.</li>
        <li>
          Only if you use Move to another device: a copy of your data that your browser locked with your passphrase before sending it. We store the locked copy in Neon (EU, Frankfurt) for 30 days, then
          delete it. We never receive the passphrase, so we cannot open the copy. You can delete it at any time.
        </li>
      </ul>
      <h2>No cookies, no analytics</h2>
      <p>The site sets no cookies, loads no analytics and no third-party scripts. Fonts are served from this site.</p>
      <h2>The AI processor</h2>
      <p>
        When you upload a document or a letter, after the consent screen, the file is sent through our server to Google&apos;s Gemini service so it can be read. Sample files are never sent: we use stored
        readings. While the service runs on a free key, only sample files are accepted.
      </p>
      <h2>Your rights</h2>
      <p>
        You can erase your data at any time with Erase everything on the Me page. For any question about your data, contact <code>&lt;CONTACT EMAIL&gt;</code>. You can also contact the CNIL.
      </p>
      <h2>Before a real launch</h2>
      <p>A data protection impact assessment and a lawyer&apos;s review are planned. This page describes the prototype; it is not a statement of legal conformity.</p>
    </LegalLayout>
  );
}
