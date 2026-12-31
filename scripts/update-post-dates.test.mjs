import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, test } from "node:test"
import matter from "gray-matter"

const ROOT = join(import.meta.dirname, "..")
const POST = "src/data/blog/post.md"
const OTHER_POST = "src/data/blog/old name.md"
// Long enough for git to see an edited post as a rename.
const LONG_BODY = "A line of the post.\n".repeat(20)
const PUBLISHED = "2026-12-01T12:00:00.000Z"
const OLD_EDIT = "2026-12-02T12:00:00.000Z"

// Git hooks export GIT_DIR and friends, which would point these at the real repo.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")))

let repo

const run = (command, ...args) => execFileSync(command, args, { cwd: repo, env, encoding: "utf-8" })

function write(body, fields = {}) {
    const lines = Object.entries({ title: "Post", pubDatetime: PUBLISHED, ...fields }).map(([k, v]) => `${k}: ${v}`)
    writeFileSync(join(repo, POST), `---\n${lines.join("\n")}\n---\n\n${body}\n`)
    run("git", "add", POST)
}

/** Renames the post, as when its filename moves to the publish date. */
function rename(from) {
    run("git", "mv", from, POST)
}

function commit() {
    run("git", "-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-qm", "post", "--no-verify")
}

/** Runs the hook and returns the post's modDatetime as staged, or undefined. */
function modDatetimeAfterHook() {
    run(process.execPath, "scripts/update-post-dates.js", "--pre-commit")
    const staged = run("git", "show", `:${POST}`)
    assert.equal(staged, readFileSync(join(repo, POST), "utf-8"), "the staged post should match the file")
    return matter(staged).data.modDatetime
}

const iso = value => new Date(value).toISOString()

beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), "post-dates-"))
    mkdirSync(join(repo, "src/data/blog"), { recursive: true })
    cpSync(join(ROOT, "scripts/update-post-dates.js"), join(repo, "scripts/update-post-dates.js"))
    cpSync(join(ROOT, "package.json"), join(repo, "package.json"))
    symlinkSync(join(ROOT, "node_modules"), join(repo, "node_modules"))
    run("git", "init", "-q")
})

afterEach(() => rmSync(repo, { recursive: true, force: true }))

test("a new post gets no updated date", () => {
    write("## Heading\n\nFirst version", { draft: false })
    assert.equal(modDatetimeAfterHook(), undefined)
})

test("editing a draft gets no updated date", () => {
    write("First version", { draft: true })
    commit()
    write("Second version", { draft: true })
    assert.equal(modDatetimeAfterHook(), undefined)
})

test("publishing a draft with body edits gets no updated date", () => {
    write("First version", { draft: true })
    commit()
    write("Final version", { draft: false })
    assert.equal(modDatetimeAfterHook(), undefined)
})

test("publishing drops an updated date left over from drafting", () => {
    write("Same body", { draft: true, modDatetime: OLD_EDIT })
    commit()
    write("Same body", { draft: false, modDatetime: OLD_EDIT })
    assert.equal(modDatetimeAfterHook(), undefined)
})

test("editing a published post sets the updated date", () => {
    write("First version", { draft: false, modDatetime: OLD_EDIT })
    commit()
    write("Second version", { draft: false, modDatetime: OLD_EDIT })
    assert.ok(new Date(modDatetimeAfterHook()) > new Date(OLD_EDIT))
})

test("a post with no draft field counts as published", () => {
    write("First version")
    commit()
    write("Second version")
    assert.ok(new Date(modDatetimeAfterHook()) > new Date(PUBLISHED))
})

test("frontmatter-only edits to a published post keep its updated date", () => {
    write("Same body", { draft: false, modDatetime: OLD_EDIT })
    commit()
    write("Same body", { draft: false, modDatetime: OLD_EDIT, featured: true })
    assert.equal(iso(modDatetimeAfterHook()), OLD_EDIT)
})

test("renaming and editing a published post sets the updated date", () => {
    write(`${LONG_BODY}\nFirst version`, { draft: false })
    run("git", "mv", POST, OTHER_POST)
    commit()
    rename(OTHER_POST)
    write(`${LONG_BODY}\nSecond version`, { draft: false })
    assert.ok(new Date(modDatetimeAfterHook()) > new Date(PUBLISHED))
})

test("renaming a published post without editing it gets no updated date", () => {
    write(LONG_BODY, { draft: false })
    run("git", "mv", POST, OTHER_POST)
    commit()
    rename(OTHER_POST)
    assert.equal(modDatetimeAfterHook(), undefined)
})

test("renaming a draft while publishing it drops the leftover updated date", () => {
    write(LONG_BODY, { draft: true, modDatetime: OLD_EDIT })
    run("git", "mv", POST, OTHER_POST)
    commit()
    rename(OTHER_POST)
    write(LONG_BODY, { draft: false, modDatetime: OLD_EDIT })
    assert.equal(modDatetimeAfterHook(), undefined)
})
