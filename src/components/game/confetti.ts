/** A short tricolour confetti burst. Pure DOM, removed after it falls. Respects reduced motion via CSS. */
export function burstConfetti(count = 70) {
  if (typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const colours = ["var(--encre)", "#ffffff", "var(--rouge)", "var(--or)"];
  const frag = document.createDocumentFragment();
  const nodes: HTMLElement[] = [];
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "confetti";
    el.style.left = `${Math.random() * 100}vw`;
    el.style.background = colours[i % colours.length];
    el.style.boxShadow = "0 0 0 1px rgba(11,16,69,.08)";
    el.style.setProperty("--dx", `${(Math.random() - 0.5) * 240}px`);
    el.style.setProperty("--rot", `${(Math.random() - 0.5) * 1080}deg`);
    el.style.setProperty("--dur", `${1.4 + Math.random() * 1.2}s`);
    el.style.animationDelay = `${Math.random() * 0.25}s`;
    frag.appendChild(el);
    nodes.push(el);
  }
  document.body.appendChild(frag);
  setTimeout(() => nodes.forEach((n) => n.remove()), 3200);
}
