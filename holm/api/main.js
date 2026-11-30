// holm/shared/welcome.mjs
var WELCOME_NOTE_ID = "00000000-0000-4000-8000-000000000002";
var WELCOME_TEXT = `# Welcome to TakeNote!

TakeNote is a free, open-source notes app for the web, created by Tania Rascia and contributors. Sign in with Holm to save your notes and categories to your account. Your saved notes are available across browsers and can be downloaded or exported.

View the original source on [GitHub](https://github.com/taniarascia/takenote).

## Features

- **Plain text notes** - take notes in an IDE-like environment that makes no assumptions
- **Markdown preview** - view rendered HTML
- **Linked notes** - use \`{{uuid}}\` syntax to link to notes within other notes
- **Syntax highlighting** - light and dark mode available (based on the beautiful [New Moon theme](https://taniarascia.github.io/new-moon/))
- **Keyboard shortcuts** - use the keyboard for all common tasks - creating notes and categories, toggling settings, and other options
- **Drag and drop** - drag a note or multiple notes to categories, favorites, or trash
- **Multi-cursor editing** - supports multiple cursors and other [Codemirror](https://codemirror.net/) options
- **Search notes** - easily search all notes, or notes within a category
- **Prettify notes** - use Prettier on the fly for your Markdown
- **No WYSIWYG** - made for developers, by developers
- **Private storage** - notes and categories are saved to your account on Holm and are available for download and export
- **No added analytics scripts** - analytics-script injection is disabled for this build
- **Holm sign-in** - use the node's login without setting up a separate GitHub OAuth app or granting private-repository access
`;
var PREVIOUS_FEATURE_WELCOME_TEXT = `# Welcome to Notes!

Notes is a free, open-source notes app for the web, based on TakeNote by Tania Rascia and contributors. Sign in with Holm to save your notes and categories to your account. Your saved notes are available across browsers and can be downloaded or exported.

View the original source on [GitHub](https://github.com/taniarascia/takenote).

## Features

- **Plain text notes** - take notes in an IDE-like environment that makes no assumptions
- **Markdown preview** - view rendered HTML
- **Linked notes** - use \`{{uuid}}\` syntax to link to notes within other notes
- **Syntax highlighting** - light and dark mode available (based on the beautiful [New Moon theme](https://taniarascia.github.io/new-moon/))
- **Keyboard shortcuts** - use the keyboard for all common tasks - creating notes and categories, toggling settings, and other options
- **Drag and drop** - drag a note or multiple notes to categories, favorites, or trash
- **Multi-cursor editing** - supports multiple cursors and other [Codemirror](https://codemirror.net/) options
- **Search notes** - easily search all notes, or notes within a category
- **Prettify notes** - use Prettier on the fly for your Markdown
- **No WYSIWYG** - made for developers, by developers
- **Private storage** - notes and categories are saved to your account on Holm and are available for download and export
- **No added analytics scripts** - analytics-script injection is disabled for this build
- **Holm sign-in** - use the node's login without setting up a separate GitHub OAuth app or granting private-repository access
`;
var PREVIOUS_WELCOME_TEXT = `# Welcome to Notes

Your notes are saved privately to your account on this Holm node. Wait for the saved timestamp before closing the tab.

This is an independent deployment of [TakeNote](https://github.com/taniarascia/takenote), created by Tania Rascia and contributors.

Use Settings \u2192 Data management to export Markdown or a JSON backup. Preferences stay in this browser.`;
var LEGACY_WELCOME_TEXT = `# Welcome to Merin Notes

Your notes are saved privately to your account on this Holm node. Wait for Saved before closing the tab.

This is an independent deployment of [TakeNote](https://github.com/taniarascia/takenote), created by Tania Rascia and contributors.

Use Settings \u2192 Data management to export Markdown or a JSON backup. Preferences stay in this browser. The node operator can access stored data; this is not end-to-end encrypted.

Limit: 512 KiB per workspace. Editing the same workspace in two tabs can produce a conflict: export unsaved work before reloading.`;
function refreshGeneratedWelcome(note) {
  return note.id === WELCOME_NOTE_ID && (note.text === LEGACY_WELCOME_TEXT || note.text === PREVIOUS_WELCOME_TEXT || note.text === PREVIOUS_FEATURE_WELCOME_TEXT) ? { ...note, text: WELCOME_TEXT } : note;
}

// holm/shared/workspace.mjs
var MAX_WORKSPACE_BYTES = 512 * 1024;
var MAX_NOTES = 1e3;
var MAX_CATEGORIES = 200;
var ValidationError = class extends Error {
};
var fail = (message) => {
  throw new ValidationError(message);
};
var object = (value) => value && typeof value === "object" && !Array.isArray(value);
var only = (value, keys) => Object.keys(value).every((key2) => keys.includes(key2));
var identifier = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(value);
var timestamp = (value) => typeof value === "string" && value.length <= 50 && Number.isFinite(Date.parse(value));
var encodedSize = (value) => new TextEncoder().encode(JSON.stringify(value)).length;
var etag = (revision) => '"workspace-' + revision + '"';
function validateWorkspace(value) {
  if (!object(value) || !only(value, ["notes", "categories"]) || !Array.isArray(value.notes) || !Array.isArray(value.categories))
    fail("Expected notes and categories arrays.");
  if (value.notes.length > MAX_NOTES || value.categories.length > MAX_CATEGORIES)
    fail("Limit: 1,000 notes and 200 categories.");
  if (encodedSize(value) > MAX_WORKSPACE_BYTES)
    fail("Workspace exceeds the 512 KiB limit. Export and reduce its size.");
  const categoryIds = /* @__PURE__ */ new Set();
  const categories = value.categories.map((category) => {
    if (!object(category) || !only(category, ["id", "name", "draggedOver"]) || !identifier(category.id) || typeof category.name !== "string" || !category.name.trim() || category.name.length > 200 || category.draggedOver !== void 0 && typeof category.draggedOver !== "boolean")
      fail("Invalid category.");
    if (categoryIds.has(category.id)) fail("Duplicate category ID.");
    categoryIds.add(category.id);
    return { id: category.id, name: category.name, draggedOver: false };
  });
  const noteIds = /* @__PURE__ */ new Set();
  const notes = value.notes.map((note) => {
    if (!object(note) || !only(note, [
      "id",
      "text",
      "created",
      "lastUpdated",
      "category",
      "scratchpad",
      "trash",
      "favorite"
    ]) || !identifier(note.id) || typeof note.text !== "string" || new TextEncoder().encode(note.text).length > 128 * 1024 || !timestamp(note.created) || !timestamp(note.lastUpdated))
      fail("Invalid note (maximum text size: 128 KiB).");
    if (noteIds.has(note.id)) fail("Duplicate note ID.");
    noteIds.add(note.id);
    if (note.category !== void 0 && (typeof note.category !== "string" || note.category && !categoryIds.has(note.category)))
      fail("A note refers to a missing category.");
    for (const flag of ["scratchpad", "trash", "favorite"]) {
      if (note[flag] !== void 0 && typeof note[flag] !== "boolean") fail("Invalid note flag.");
    }
    return {
      id: note.id,
      text: note.text,
      created: note.created,
      lastUpdated: note.lastUpdated,
      category: note.category || "",
      scratchpad: !!note.scratchpad,
      trash: !!note.trash,
      favorite: !!note.favorite
    };
  });
  const normalized = { notes, categories };
  if (encodedSize(normalized) > MAX_WORKSPACE_BYTES) fail("Workspace exceeds the 512 KiB limit.");
  return normalized;
}
function initialWorkspace() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const base = { created: now, lastUpdated: now, category: "", favorite: false, trash: false };
  return {
    revision: 0,
    notes: [
      {
        ...base,
        id: "00000000-0000-4000-8000-000000000001",
        scratchpad: true,
        text: "# Scratchpad\n\nThe easiest note to find."
      },
      {
        ...base,
        id: WELCOME_NOTE_ID,
        scratchpad: false,
        text: WELCOME_TEXT
      }
    ],
    categories: []
  };
}

// holm/server/main.mjs
var json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers
  }
});
var error = (status, code, message) => json({ code, message }, status);
var collection = "workspace";
var key = { key: "default" };
var savedTimestamp = (row) => {
  if (typeof row.savedAt === "string" && Number.isFinite(Date.parse(row.savedAt)))
    return row.savedAt;
  const date = new Date(row._updatedAt);
  return typeof row._updatedAt === "number" && Number.isFinite(date.getTime()) ? date.toISOString() : null;
};
var publicWorkspace = (row) => {
  if (!row) return { ...initialWorkspace(), savedAt: null };
  let notes = row.notes.map(refreshGeneratedWelcome);
  if (notes.some((note, index) => note !== row.notes[index]) && encodedSize({ notes, categories: row.categories }) > MAX_WORKSPACE_BYTES)
    notes = row.notes;
  return { notes, categories: row.categories, revision: row.revision, savedAt: savedTimestamp(row) };
};
var main_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/") && url.pathname !== "/api")
      return env.holm.web.fetch(request);
    const routes = {
      "/api/me": ["GET"],
      "/api/sync": ["GET", "POST"],
      "/api/sync/notes": ["GET"],
      "/api/sync/categories": ["GET"]
    };
    const methods = routes[url.pathname];
    if (!methods) return error(404, "NOT_FOUND", "Unknown API route.");
    if (!methods.includes(request.method))
      return json({ message: "Method not allowed." }, 405, { Allow: methods.join(", ") });
    const auth = env.holm.auth;
    const member = auth.getMember();
    const loginURL = auth.getLoginURL("/app");
    if (!member) return json({ code: "UNAUTHENTICATED", message: "Please sign in.", loginURL }, 401);
    if (url.pathname === "/api/me")
      return json({
        member: { id: member.id, name: member.name || "Member", picture: member.picture || "" },
        loginURL,
        logoutURL: auth.getLogoutURL(),
        accountURL: auth.getAccountURL("/app"),
        limits: { workspaceBytes: MAX_WORKSPACE_BYTES }
      });
    const ds = env.holm.app.member.ds;
    if (request.method === "GET") {
      const workspace2 = publicWorkspace(ds.findOne(collection, key));
      const body = url.pathname === "/api/sync/notes" ? workspace2.notes : url.pathname === "/api/sync/categories" ? workspace2.categories : { ...workspace2, memberId: member.id };
      return json(body, 200, { ETag: etag(workspace2.revision) });
    }
    if (request.headers.get("origin") !== url.origin || request.headers.get("sec-fetch-site") === "cross-site")
      return error(403, "ORIGIN_REJECTED", "Only same-origin saves are allowed.");
    if (request.headers.get("x-workspace-member") !== member.id)
      return error(
        409,
        "ACCOUNT_CHANGED",
        "Your account changed. Export unsaved work, then reload."
      );
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || ""))
      return error(415, "JSON_REQUIRED", "Send application/json.");
    const match = /^"workspace-(0|[1-9][0-9]*)"$/.exec(request.headers.get("if-match") || "");
    if (!match || !Number.isSafeInteger(Number(match[1])))
      return error(428, "REVISION_REQUIRED", "Load the workspace before saving.");
    const declaredLength = Number(request.headers.get("content-length"));
    if (declaredLength > MAX_WORKSPACE_BYTES)
      return error(
        413,
        "WORKSPACE_TOO_LARGE",
        "Workspace exceeds 512 KiB. Export and reduce its size."
      );
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_WORKSPACE_BYTES)
      return error(
        413,
        "WORKSPACE_TOO_LARGE",
        "Workspace exceeds 512 KiB. Export and reduce its size."
      );
    let input;
    try {
      input = JSON.parse(raw);
    } catch {
      return error(400, "INVALID_JSON", "Invalid JSON.");
    }
    let workspace;
    try {
      workspace = validateWorkspace(input);
    } catch (failure) {
      if (failure instanceof ValidationError)
        return error(422, "INVALID_WORKSPACE", failure.message);
      throw failure;
    }
    const result = ds.transaction((tx) => {
      const current = tx.findOne(collection, key);
      const revision = current ? current.revision : 0;
      if (revision !== Number(match[1])) return { conflict: true };
      const record = {
        key: "default",
        schemaVersion: 1,
        revision: revision + 1,
        savedAt: (/* @__PURE__ */ new Date()).toISOString(),
        ...workspace
      };
      if (current) tx.update(collection, { id: current.id }, { $set: record });
      else tx.insert(collection, record);
      return { revision: record.revision, savedAt: record.savedAt };
    });
    if (result.conflict)
      return error(
        409,
        "REVISION_CONFLICT",
        "Another tab or device saved newer changes. Export your unsaved work, then reload."
      );
    return json({ message: "Saved", revision: result.revision, savedAt: result.savedAt }, 200, {
      ETag: etag(result.revision)
    });
  }
};
export {
  main_default as default
};
