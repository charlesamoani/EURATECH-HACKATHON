"use client";
/** Every primitive in every state. For design review; not linked from the product. */
import { useState } from "react";
import { Info } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button, ButtonLink, Callout, Chip, CombBoxes, Field, Notice, PreflightRow, ProgressRing, Sheet, SheetDialog, Stamp, Stepper, Tag, WordCard, type PreflightStatus } from "@/components/ui";

function Block({ title, children, dark }: { title: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <section className={dark ? "rounded-md bg-ink p-6" : "rounded-md border border-rule bg-sheet p-6"} aria-labelledby={title}>
      <h2 id={title} className={dark ? "text-[28px] text-white" : "text-[28px]"}>
        {title}
      </h2>
      <div className="mt-5 flex flex-wrap items-start gap-4">{children}</div>
    </section>
  );
}

export default function DevUi() {
  const [chip, setChip] = useState("GH");
  const [land, setLand] = useState(0);
  const [open, setOpen] = useState(false);
  const [run, setRun] = useState(0);
  const rows: [string, PreflightStatus, string, string?][] = [
    ["Passport", "ok", "Looks consistent"],
    ["Proof of address", "warn", "Needs a second look", "Name differs from the visa."],
    ["Bank statement", "unreadable", "Can't read this", "The photo is blurred."],
    ["Residence permit", "bad", "Needs fixing", "The date has passed."],
    ["Birth certificate", "pending", "Waiting"],
  ];
  return (
    <main className="mx-auto max-w-[var(--page-max)] space-y-8 px-[var(--gutter)] py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Logo />
        <p className="text-ink-mute">Design system primitives · docs/design-system.md</p>
      </header>
      <h1 className="text-[44px] md:text-[76px]">Primitives</h1>

      <Block title="Button">
        <Button>Start in 2 minutes</Button>
        <Button variant="secondary">See a sample plan</Button>
        <Button variant="quiet" size="md">Quiet action</Button>
        <Button variant="danger">Get help</Button>
        <Button disabled>Disabled</Button>
        <ButtonLink href="/" variant="secondary" size="md">
          A link that looks like a button
        </ButtonLink>
      </Block>
      <Block title="Button on the ink band" dark>
        <Button variant="onDark">On dark</Button>
        <Button variant="outlineDark">Outline on dark</Button>
      </Block>

      <Block title="Chip">
        {[
          ["GH", "Ghana"],
          ["SN", "Sénégal"],
          ["CI", "Côte d'Ivoire"],
          ["CM", "Cameroun"],
        ].map(([c, n]) => (
          <Chip key={c} pressed={chip === c} onClick={() => setChip(c)}>
            {n}
          </Chip>
        ))}
        <Chip disabled>Disabled</Chip>
      </Block>

      <Block title="Field">
        <Field label="Where are you from?" placeholder="Ghana" className="w-full max-w-sm" />
        <Field label="Arrival date" hint="As written on your entry stamp." type="date" className="w-full max-w-sm" />
        <Field label="Family name" defaultValue="Mensah1" error="Use letters only." className="w-full max-w-sm" />
      </Block>

      <Block title="Comb boxes">
        <CombBoxes text="Ghana" cells={12} />
        <CombBoxes text="Côte d'Ivoire" />
      </Block>

      <Block title="Sheet">
        <Sheet className="w-full max-w-md p-6">
          <h3 className="text-[28px]">Your path</h3>
          <p className="mt-2">A white sheet with two paper layers behind it.</p>
        </Sheet>
        <Sheet stacked={false} className="w-full max-w-xs p-6">
          Flat sheet, no stack.
        </Sheet>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Open the sheet dialog
        </Button>
        <SheetDialog open={open} onClose={() => setOpen(false)} title="Get help" tone="bad">
          <p>A modal sheet. It rises from the bottom on small screens.</p>
        </SheetDialog>
      </Block>

      <Block title="Stamp">
        <div className="grid h-40 w-64 place-items-center rounded-md border border-rule bg-sheet">
          <Stamp landKey={land} size="lg">
            AMELI
          </Stamp>
        </div>
        <Stamp size="md">CAF</Stamp>
        <Stamp size="sm">RIB</Stamp>
        <Button variant="secondary" onClick={() => setLand((n) => n + 1)}>
          Land again
        </Button>
      </Block>

      <Block title="Tag">
        <Tag tone="ok">Looks consistent</Tag>
        <Tag tone="warn">Needs a second look</Tag>
        <Tag tone="bad">Stop, get help</Tag>
        <Tag tone="info">Next</Tag>
        <Tag tone="neutral">Can&apos;t read this</Tag>
      </Block>

      <div className="grid gap-4 md:grid-cols-2">
        <Notice title="Your plan stays on this device.">Export it or erase it at any time.</Notice>
        <Notice tone="ok" title="Sent to the list we use.">3 items to review.</Notice>
        <Notice tone="warn" title="Needs a second look">The name differs from the visa.</Notice>
        <Notice tone="bad" title="This letter looks like a decision." action={<Button variant="danger" size="md">Get help</Button>}>
          We stop here. A person should read it with you.
        </Notice>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Callout title="Why this is here for you" icon={<Info size={18} className="text-encre" aria-hidden />}>
          You rent your home, so home insurance is on your path.
        </Callout>
        <Callout title="What is different in your country" tone="warn">
          The closest office has a different role.
        </Callout>
        <Callout title="Check the official page" tone="ink">
          service-public.gouv.fr · checked on the date shown
        </Callout>
      </div>

      <Block title="Stepper">
        <Stepper className="w-full max-w-sm" items={["Find a sworn translator", "Send a clear copy", "Keep the stamped translation"]} current={0} />
        <Stepper className="w-full max-w-sm" items={["Find a sworn translator", "Send a clear copy", "Keep the stamped translation"]} current={1} doneUpTo={0} />
        <Stepper className="w-full max-w-sm" items={["Find a sworn translator", "Send a clear copy", "Keep the stamped translation"]} doneUpTo={2} />
      </Block>

      <Block title="Progress ring">
        <ProgressRing value={0} total={12} label="0 of 12 steps done" />
        <ProgressRing value={7} total={12} size={88} label="7 of 12 steps done" />
        <ProgressRing value={12} total={12} label="12 of 12 steps done" />
        <div className="rounded-md bg-ink p-4">
          <ProgressRing value={5} total={12} onDark label="5 of 12 steps done" />
        </div>
      </Block>

      <div className="grid gap-6 lg:grid-cols-2">
        <WordCard
          term="Ameli"
          plain="French health insurance. It pays back part of doctor costs."
          pair={{ country: "Ghana", local: "NHIS", status: "sourced", same: ["National public health insurance"], differences: ["Students join online"] }}
          example={{ fr: "Créez votre compte ameli pour suivre vos remboursements.", en: "Create your ameli account to follow your refunds." }}
          labels={{ inCountry: "In your country", same: "Same", different: "Different", example: "From a real letter", status: "Sourced", closest: "Closest equivalent, not identical" }}
        />
        <WordCard
          term="CAF"
          plain="The office that pays family and housing help."
          pair={{ country: "Ghana", none: "No equivalent known for Ghana yet." }}
          labels={{ inCountry: "In your country", same: "Same", different: "Different", example: "From a real letter", closest: "Closest equivalent, not identical" }}
        />
      </div>

      <section className="rounded-md border border-rule bg-sheet" aria-labelledby="pf">
        <div className="flex items-center justify-between p-5">
          <h2 id="pf" className="text-[28px]">
            Pre-Flight row
          </h2>
          <Button variant="secondary" size="md" onClick={() => setRun((n) => n + 1)}>
            Run again
          </Button>
        </div>
        <ul key={run} className="border-t border-rule">
          {rows.map(([title, status, label, note], i) => (
            <PreflightRow key={title} index={i} title={title} status={status} label={label} note={note} pendingLabel="Waiting" />
          ))}
        </ul>
      </section>
    </main>
  );
}
