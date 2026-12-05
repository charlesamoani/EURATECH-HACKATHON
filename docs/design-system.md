## 2. Concept

Cachet means "stamp". French admin runs on forms and stamps, so the whole product looks like a form that is being filled in and stamped, not like a generic app.

- The memorable thing is the stamp landing on the sheet. Everything else stays quiet.
- Light, structured, high contrast. It must feel like a calm public service made by people who care, never like an official site.
- Legal guardrail: no Marianne, no "République Française" block, no tricolour header band, no DSFR components or branding. Borrow the grammar (rectangular fields, heavy bottom borders, bordered cards, callouts, steppers, breadcrumbs), not the identity.
- Permanent footer line: "Cachet is an independent project. It is not an official service. Check the official page before you act."

## 3. Colour tokens

- paper | #EEF0F7 | page background
- sheet | #FFFFFF | forms, cards
- sheet-back | #F8F9FD | stacked paper behind the sheet
- grid-line | #DCE0EF | faint form grid on the hero
- rule | #AEB5D6 | borders, dividers
- field-line | #7A82B5 | input and comb-box borders
- ink (Marine) | #0C1445 | text, dark bands, the Nuit card
- ink-soft | #2A3158 | body text on paper
- ink-mute | #3B4270 | notes, hints (4.5:1 or better on paper)
- encre | #2B2FCC | every primary action, links, the stamp
- encre-deep | #14187A | primary button bottom border, hover
- surligneur | #FF5FA8 | highlighter mark only, never a button, one mark per screen
- ok | #1B7A4B | looks consistent
- warn | #8A5300 | needs a second look
- bad | #B42318 | stop, get help
- panel-dark | #151D5E | cards on the ink band
- panel-line | #2C3585 | borders on the ink band
- on-dark-soft | #C9CFF2 | body text on dark

Rules: status is never shown by colour alone (icon plus words). Pink never carries text smaller than 18 px without ink text on top of it. Contrast 4.5:1 minimum, 7:1 for body where possible.

## 4. Type, space, shape

- Headlines: Bricolage Grotesque 800. Landing H1 76 px / 0.98 / -0.035em (desktop), 44 px on 375 px. H2 52 px / 1.02 / -0.03em. H3 28 px / -0.02em.
- Everything else: Atkinson Hyperlegible Next 400, 600, 700. Body 17 px minimum, line-height 1.6, line length under 70 characters. Notes 15 to 16 px.
- Sentence case. No all-caps labels, no tracked-out eyebrows, no numbered markers unless the content is a real sequence.
- Spacing grid 8 px. Page max width 1200 px, gutters 32 px (20 px on mobile). Section padding 96 px (56 px on mobile).
- Radius: 4 px on buttons, fields and chips (rectangular, administrative), 6 px on cards. Nothing fully rounded except the logo seal.
- Primary button: encre background, white 18 px bold text, 56 px tall, 4 px bottom border in encre-deep. Secondary: 2 px ink outline. Quiet: text only with underline on hover.
- Focus ring: 3 px surligneur with 3 px offset on every interactive element. Touch targets 44 px minimum.
- Sheet shadow: 0 22px 40px -22px rgba(12,20,69,.45). Two paper layers behind the sheet, rotated 1 and 2.6 degrees.

## 5. Landing page (build exactly this)

Layout, top to bottom:

1. Header: seal logo (dashed ring, solid disc, white check) plus "Cachet". Right: "How it works", "What we do not do", outlined "Your plan" button, language switch.
2. Hero on paper with the faint 40 px form grid.
   - Left: H1 "Your French paperwork, in your words." Sub: "A dated plan, plain words linked to your home country, and a document check before you send. For anyone starting a life in France: students, workers, families." Primary "Start in 2 minutes", secondary "See a sample plan". Under them: "No account. Your plan stays on this device. Export it or erase it at any time."
   - Right: the sheet. Title "Your path". Field "Where are you from?" with chips (Ghana, Sénégal, Côte d'Ivoire, Cameroun). Under it, the country name in comb boxes (30 by 40 px cells, one letter each). Then "Your first steps" as four checkbox rows with a note under each.
   - Picking a country rebuilds the sheet and the headline. Ghana: English, includes the sworn-translation step, stamp pair "AMELI ≈ NHIS in Ghana" with the pink highlighter and "Closest equivalent, not identical". Senegal, Côte d'Ivoire, Cameroon: French copy, the translation step is struck through with "Retirée : vos documents sont déjà en français. À vérifier : la légalisation.", and the pair shows "Équivalent dans votre pays : en cours de vérification". Show a pair only when the registry has a sourced one.
   - The stamp (AMELI, double border in encre, rotated -8 degrees, multiply blend) sits at the bottom right of the sheet and lands on every country change.
3. Ink band (#0C1445): H2 "A plan for where you come from. A check before you send." Three panels on panel-dark: plan (one step struck out), words (the récépissé card), Pre-Flight (three rows: readable, "Name differs from the visa. Needs a second look", looks recent). Each has a mini UI on a white card, a 28 px headline and 17 px description.
4. "What we do not do": four ruled rows (not an official service; no legal advice and decision letters stop the flow; no account, ads or tracking scripts; figures only when sourced).
5. Footer: the independent-project line and "Demo data, fictional people" when DEMO_MODE is on.

## 6. App screens

- Today: one question, "What do I do now?". One Nuit card (next step, deadline from the registry, Start). Progress ring in the card corner. Coming up (max 3 rows). Collapsed "All steps".
- Step screen: breadcrumb (Path > Step 8 of 17), title, status tag, the three actions as a numbered stepper (this is a real sequence), one primary button, details in accordions, callouts with a left rule for "Why this is here for you", "What is different in your country" and "Check the official page" with source and checked date. Illustration max 96 px. The title and first action must be visible without scrolling at 375 px.
- Words: search field with a big Enter result. Card: French term large in Bricolage, plain meaning in the UI language, "In your country" pair with same and different, one example from a real letter, read-aloud button. Ladder: curated pair, then glossary, then AI labelled "Explained automatically, not checked". Failure shows a Notice with the glossary fallback, never a blank panel.
- Pre-Flight: file rows resolve from grey to their status one after another, 80 ms apart. Statuses: "Looks consistent", "Needs a second look", "Can't read this". Show the document with boxes around the fields that were read. Add a visible "What this check never covers" section. Never say verified, approved or ready to send.
- Letter: a decision letter stops with a red Notice and a "Get help" sheet (emergency numbers, free help). No advice.
- Me: language, instruction style (Guided, Standard, Expert), export and erase, privacy statement.

## 7. Motion (spend it in one place)

1. Stamp landing: 0.62 s, scale from 2 to 1 with a small overshoot, cubic-bezier(.2,.8,.3,1), sheet jolts 5 px at the moment of impact. Triggers on load and on each country change.
2. Plan assembly at the end of onboarding: step cards slide in as a stack, under 500 ms.
3. Completion: the stamp lands on the step and the ring fills.
4. Pre-Flight row sequence (80 ms apart).
Everything else is plain feedback only: press states and accordion open. No bouncing, mascots, confetti, parallax or infinite loops. Under prefers-reduced-motion every animation is off and states change instantly.

## 8. Quality floor

- Mobile first at 375 px, checked at 768 and 1280.
- Real buttons, links and labelled inputs. Keyboard path through the whole app. aria-pressed on chips, aria-live for status changes, aria-hidden on decorative SVG.
- 200 percent text zoom must not break any layout.
- All copy exists in EN and FR. Dates are written as people read them ("14 janvier 2027").
- Icons: one inline stroke set (lucide-react is already installed). No emoji.
- Images only from /public/art as WebP under 150 KB with alt text. If there are none, use the CSS shapes above.
- Banned words stay out of every string (compliant, secure, anonymous, verified, approved, certified, ready to send, guarantee, 100%, EU-only, zero-knowledge and the French equivalents).
