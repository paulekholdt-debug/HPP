import { secondsLeft } from "./countdown";

const app = document.querySelector<HTMLDivElement>("#app")!;

const title = document.createElement("h1");
title.textContent = "Vi begynner akkurat nå";

const timer = document.createElement("div");
timer.className = "timer";

app.append(title, timer);

const start = performance.now();
let shown = -1;

function tick(): void {
  const left = secondsLeft(start, performance.now());
  if (left !== shown) {
    shown = left;
    timer.textContent = String(left);
    // Restart the little "pop" on every new number.
    timer.classList.remove("pop");
    void timer.offsetWidth;
    timer.classList.add("pop");
  }
  if (left === 0) explode();
  else requestAnimationFrame(tick);
}

function explode(): void {
  const blast = document.createElement("div");
  blast.className = "blast";
  blast.textContent = "💥";
  document.body.append(blast);

  // Sparks flying out in every direction.
  const colors = ["#facc15", "#f97316", "#ef4444", "#fde68a", "#ffffff"];
  for (let i = 0; i < 80; i++) {
    const spark = document.createElement("span");
    spark.className = "spark";
    const angle = Math.random() * Math.PI * 2;
    const distance = 150 + Math.random() * 450;
    spark.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    spark.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
    spark.style.background = colors[i % colors.length];
    spark.style.animationDelay = `${Math.random() * 120}ms`;
    document.body.append(spark);
    spark.addEventListener("animationend", () => spark.remove());
  }

  document.body.classList.add("shake", "flash");
}

requestAnimationFrame(tick);
