import { LegalLayout } from "@/components/LegalLayout";

export const metadata = { title: "Legal notice" };

export default function Mentions() {
  return (
    <LegalLayout title="Legal notice">
      <h2>Publisher</h2>
      <p>
        <code>&lt;PUBLISHER NAME&gt;</code>, <code>&lt;LEGAL FORM&gt;</code>, <code>&lt;PUBLISHER ADDRESS&gt;</code>. Publication director: <code>&lt;DIRECTOR NAME&gt;</code>. Contact: <code>&lt;CONTACT EMAIL&gt;</code>.
      </p>
      <h2>Host</h2>
      <p>
        <code>&lt;HOST NAME&gt;</code>, <code>&lt;HOST ADDRESS&gt;</code>, <code>&lt;HOST PHONE&gt;</code>.
      </p>
      <h2>Status</h2>
      <p>This is a prototype built during Vibe Coding Arena II (Lille). It gives documentary information and checklists. It is not legal advice and does not replace a lawyer, an association or an official office.</p>
    </LegalLayout>
  );
}
