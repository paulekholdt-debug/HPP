import { greeting } from "./greeting";

const app = document.querySelector<HTMLDivElement>("#app")!;
const title = document.createElement("h1");
title.textContent = "HPP";
const text = document.createElement("p");
text.textContent = `${greeting(["Henrik", "Peter", "Paul"])} Her begynner det.`;
app.append(title, text);
