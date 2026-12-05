import { LegalLayout } from "@/components/LegalLayout";
import { brand } from "@/config/brand";

export const metadata = { title: "About" };

export default function About() {
  return (
    <LegalLayout title={`About ${brand.name}`}>
      <p>
        {brand.name} helps newcomers to France with paperwork, starting with non-EU students in Lille: a dated plan, French administrative words explained by the closest thing in your home country, a
        document check before you send, and a letter explainer that stops and points you to a person when a letter looks like a decision.
      </p>
      <h2>The model reads, the code decides</h2>
      <p>An AI model reads documents and letters. Fixed rules decide every mark. The AI never adds a requirement, a fee, a deadline or an equivalent.</p>
      <h2>Sources</h2>
      <p>Every amount, deadline or rule comes from a facts file with its source, the date it was printed and the date a person last compared it. When sources disagree, we show no figure and link to the official page.</p>
      <h2>Words</h2>
      <p>Equivalents are closest matches, not identical. Each pair shows its status: Sourced, Draft or None. We never invent an equivalent.</p>
    </LegalLayout>
  );
}
