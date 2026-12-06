import { LegalLayout } from "@/components/LegalLayout";

export const metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <LegalLayout title="Privacy">
      <p>This page describes what the Cachet prototype does with information today. It is not a statement of legal conformity.</p>

      <h2>On your device</h2>
      <ul>
        <li>Your answers (country, town, dates, situation), your plan and step statuses, what was read from your documents, your check results and your conversations with the assistant are stored in your browser (localStorage) on this device.</li>
        <li>There is no account and no cookie. You can export everything as a file, import it on another device, or erase it with Erase everything on the Me page.</li>
        <li>
          Conversations with Ask Cachet AI are deleted from this device after 90 days without use, and you can delete them one by one or all at once. Tasks you add to your plan from Ask Cachet AI
          stay on this device with the rest of your plan; Ask Cachet AI only suggests them, and your plan changes only when you press the button.
        </li>
        <li>
          If a question looks like it holds a card number, an IBAN, a long ID number or a password, that part is replaced by &quot;[removed]&quot; on your device before the question is saved or sent.
          Cachet never needs them.
        </li>
      </ul>

      <h2>What our server keeps</h2>
      <ul>
        <li>Request counters, to stop abuse: a number per minute, keyed by a scrambled (salted hash) form of your IP address, deleted after two days. No content.</li>
        <li>
          Only if you use Move to another device: a copy of your data that your browser locked with your passphrase before sending it. We store the locked copy for 30 days, then delete it. We never
          receive the passphrase, so we cannot open the copy. You can delete it at any time.
        </li>
        <li>
          Only if you agree when opening a listing that has a commercial link with Cachet: one more visit in that listing&apos;s count for the month. Nothing else: no name, no answers, no IP address,
          no time of day. Today no listing has a commercial link, so nothing is counted.
        </li>
        <li>
          Only if your organisation sends an enquiry from the For organisations page: the enquiry, locked in your browser with Cachet&apos;s public key before it is sent. The server stores the locked
          copy for 12 months and cannot open it.
        </li>
      </ul>
      <p>The database is Neon Postgres. Our server does not log the content of requests.</p>

      <h2>What leaves through our server, and only when you ask</h2>
      <ul>
        <li>
          <strong>Reading a document, a letter or a problem you describe</strong>: after the consent screen, the file or text is sent through our server to Google&apos;s Gemini service so it can be
          read. Sample files are never sent: we use stored readings. While the service runs on a free key, only sample files are accepted.
        </li>
        <li>
          <strong>An AI answer in Ask Cachet AI</strong>: only if you agree, your question and a short situation (journey, home country, whether you have arrived, your permit type, and
          &quot;Lille&quot; or &quot;elsewhere in France&quot;, never your town) go to Gemini, with the snippets the answer must use. If &quot;Use my profile and plan&quot; is on, the ids and
          statuses of your plan&apos;s steps and your last check&apos;s count of items to review go too; if &quot;Remember my earlier conversations&quot; is on, the titles of your last three
          conversations. Never your name or a document. Questions about a refusal, an order to leave or the police, and medical questions, are never sent to a model. Answers from the list we use,
          without AI, stay on your device.
        </li>
        <li>
          <strong>Offices near you</strong>: when you press Search, the town or postcode you typed goes from our server to the national geocoder (IGN), and the department and town code go to the
          public directory of the administration (DILA). If you press Use my location, your browser asks your permission, the position is rounded to about 100 metres on your device and sent to IGN
          the same way. Map pictures are fetched by our server from IGN too. IGN and DILA see our server, not your browser. Nothing of this is stored.
        </li>
      </ul>
      <p>When the AI is switched off (as in the public demo), none of the Gemini requests above are made.</p>

      <h2>No analytics, no third-party scripts</h2>
      <p>
        The site loads no analytics and no script, font or picture from another site: everything comes from this site, and the browser is told to refuse anything else. Links to official sites open
        them without telling them which Cachet page you came from. The hosting provider may keep technical access logs under its own terms.
      </p>

      <h2>Your rights</h2>
      <p>
        Your data on this device is yours to export or erase at any time. For anything our server keeps, or any question about your data, contact <code>&lt;CONTACT EMAIL&gt;</code>. You can also
        contact the CNIL, the French data protection authority.
      </p>

      <h2>Before a real launch</h2>
      <p>A data protection impact assessment and a lawyer&apos;s review are planned. Until then, treat this as a prototype.</p>
    </LegalLayout>
  );
}
