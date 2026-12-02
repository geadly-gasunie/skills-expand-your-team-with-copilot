const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

class Element {
  constructor() {
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this.classList = { add() {}, remove() {} };
  }

  set innerHTML(value) {
    this.html = value;
    this.children = [];
  }

  appendChild(child) {
    this.children.push(child);
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  addEventListener(name, listener) {
    this.listeners[name] = listener;
  }

  querySelectorAll() {
    return [];
  }
}

const name = "Arts & Crafts + Friends";
const details = {
  description: "Create & learn with friends!",
  schedule: "Monday, 3:00 PM",
  max_participants: 1,
  participants: ["private@mergington.edu"],
};

async function loadApp({ search = "", clipboard } = {}) {
  const elements = new Map();
  const prompts = [];
  const errors = [];
  let ready;
  const document = {
    body: new Element(),
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, new Element());
      return elements.get(id);
    },
    querySelector: (selector) => selector.endsWith(".active") ? null : new Element(),
    querySelectorAll: () => [],
    createElement: () => new Element(),
    addEventListener(event, listener) {
      if (event === "DOMContentLoaded") ready = listener;
    },
  };
  const window = {
    location: {
      origin: "https://school.example",
      pathname: "/static/index.html",
      search,
    },
    addEventListener() {},
    prompt: (...args) => prompts.push(args),
  };
  const context = vm.createContext({
    document,
    window,
    navigator: { clipboard },
    localStorage: { getItem: () => null },
    URL,
    URLSearchParams,
    fetch: async () => ({
      json: async () => ({
        [name]: details,
        Soccer: { ...details, description: "Play soccer." },
      }),
    }),
    console: { error: (...args) => errors.push(args) },
    setTimeout() {},
  });
  vm.runInContext(readFileSync(`${__dirname}/../static/app.js`, "utf8"), context);
  ready();
  await new Promise(setImmediate);
  const cards = elements.get("activities-list").children;
  const controls = cards[0].children[0];
  return { elements, cards, controls, prompts, errors };
}

test("public, full activities have encoded, private-data-free social links", async () => {
  const { controls } = await loadApp();
  assert.equal(controls.attributes["aria-label"], `Share ${name}`);
  const links = controls.children.slice(1, 4);
  assert.deepEqual(links.map((link) => link.textContent), ["Facebook", "X", "WhatsApp"]);
  const expectedUrl = `https://school.example/static/index.html?${new URLSearchParams({ activity: name })}`;
  const facebook = new URL(links[0].href);
  const x = new URL(links[1].href);
  const whatsapp = new URL(links[2].href);
  assert.equal(facebook.origin, "https://www.facebook.com");
  assert.equal(facebook.searchParams.get("u"), expectedUrl);
  assert.equal(x.pathname, "/intent/tweet");
  assert.equal(x.searchParams.get("url"), expectedUrl);
  assert.equal(x.searchParams.get("text"), `${name} at Mergington High School: ${details.description} (${details.schedule})`);
  assert.equal(whatsapp.origin, "https://wa.me");
  assert.equal(whatsapp.searchParams.get("text"), `${x.searchParams.get("text")} ${expectedUrl}`);
  for (const link of links) {
    assert.equal(link.target, "_blank");
    assert.equal(link.rel, "noopener noreferrer");
    assert.ok(!link.href.includes("private"));
  }
});

test("shared links prefill search and display the activity", async () => {
  const { elements, cards } = await loadApp({
    search: `?${new URLSearchParams({ activity: name })}`,
  });
  assert.equal(elements.get("activity-search").value, name);
  assert.equal(cards.length, 1);
  assert.ok(cards[0].html.includes(`<h4>${name}</h4>`));
  elements.get("activity-search").listeners.input({ target: { value: "" } });
  assert.equal(elements.get("activities-list").children.length, 2);
});

test("copy link reports success only after clipboard write", async () => {
  let copied;
  const { controls, prompts } = await loadApp({
    clipboard: { writeText: async (value) => { copied = value; } },
  });
  await controls.children[4].listeners.click();
  assert.equal(new URL(copied).searchParams.get("activity"), name);
  assert.equal(controls.children[5].textContent, "Link copied!");
  assert.equal(prompts.length, 0);
});

test("unsupported clipboard provides a manual copy dialog", async () => {
  const { controls, prompts } = await loadApp();
  await controls.children[4].listeners.click();
  assert.equal(prompts.length, 1);
  assert.equal(new URL(prompts[0][1]).searchParams.get("activity"), name);
  assert.notEqual(controls.children[5].textContent, "Link copied!");
});

test("denied clipboard reports failure and provides manual copying", async () => {
  const { controls, prompts, errors } = await loadApp({
    clipboard: { writeText: async () => { throw new Error("Permission denied"); } },
  });
  await controls.children[4].listeners.click();
  assert.equal(errors.length, 1);
  assert.equal(prompts.length, 1);
  assert.match(controls.children[5].textContent, /Could not copy/);
});
