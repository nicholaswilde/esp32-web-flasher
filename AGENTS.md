<!-- rtk-begin -->
## RTK Command Guidelines
- **Git Operations**: Prefix `git` commands with `rtk` (e.g., `rtk git status`, `rtk git diff`, `rtk git log`, `rtk git commit`, `rtk git push`).
- **GitHub CLI**: Prefix `gh` commands with `rtk` and pipe to `cat` (e.g., `rtk gh issue list | cat`, `rtk gh pr status | cat`). Always pipe to bypass interactive pagers.
- **File & Directory Inspection**: Use `rtk ls`, `rtk tree`, `rtk find`, or `rtk read` when listing or reading files for token-optimized output.
- **Searching**: Use `rtk rg` or `rg` (ripgrep) for line search pattern matching to save tokens.
- **Ripwire Operations**: Prefix `ripwire` commands with `rtk` (e.g., `rtk ripwire <dir> --for="<task>"`). Always invoke via CLI, never register or use MCP.
- **Build & Test Outputs**: Use `rtk err` or `rtk test` when running build/test commands to filter output to errors/failures only (e.g., `rtk test pio test -e native`).
- **Python & UV Operations**: Prefix Python scripts and commands with `uv run`, and prefix `uv` commands with `rtk` (e.g., `rtk uv run <script.py>`, `rtk uv run <command>`, `rtk uv add`, `rtk uv sync`). Never run bare `python` or bare `uv`.
- **Exceptions**: Inside `ctx_execute` / `ctx_batch` sandbox code, skip `rtk` (only printed output enters context). Drop `rtk` when exact raw bytes or patch required (`git diff` patch).
<!-- rtk-end -->

<!-- context-mode-begin -->
## Context-Mode Routing Guidelines

- **Derive, Do Not Dump**: Do NOT use `ctx_execute` (with or without `file`) to dump whole file or full config. Print only specific value, matches, count, or known line range needed.
- **Tool Call Surface**: When using MCP wrappers, call `call_mcp_tool` with `ServerName: "context-mode_context-mode"` (or `"context-mode"`) and `ToolName: "ctx_execute"`, `"ctx_batch"`, `"ctx_index"`, `"ctx_search"`, `"ctx_resume"`, `"ctx_stats"`, or `"ctx_doctor"`.
- **Plugin MCP Server**: Retain plugin MCP server; do not duplicate `context-mode` in `mcp_config.json`.
- **Mandatory Routing**:
  - For analyze/count/filter/compare/search/parse/transform tasks, write code with `ctx_execute` and print only final answer.
  - For analyzing/exploring inside file, use `ctx_execute` with `file` param (pass absolute path if MCP CWD differs from repo root). Use native `read_file` only when editing requires exact bytes or small known range.
  - Use `ctx_batch` for multi-command repository reconnaissance.
  - Use `ctx_execute` for shell commands whose output may exceed short fixed answer.
  - Use `ctx_index` (`url`) for web content, then `ctx_search` to query it.
  - Return only derived answers, concise summaries, selected snippets, or file paths.
<!-- context-mode-end -->

<!-- ponytail-begin -->
## Ponytail (Lazy Senior Dev Mode) Guidelines
- **Stop at first rung that holds**:
  1. Need to build at all? (YAGNI)
  2. Already in codebase? Reuse existing helpers/utils/patterns.
  3. Stdlib does it? Use it.
  4. Native platform feature covers it? Use it.
  5. Installed dependency solves it? Use it.
  6. Can be one line? One line.
  7. Only then: write minimum working code.
- **Bug fix = root cause, not symptom**: Fix shared function/path rather than individual callers.
- **Rules**:
  - No unrequested abstractions, boilerplate, or avoidable dependencies.
  - Deletion over addition. Boring over clever. Fewest files possible.
  - Shortest working diff wins once problem understood.
  - Mark deliberate simplifications cutting real corner with `ponytail:` comment naming ceiling and upgrade path.
  - Ensure logic leaves behind ONE runnable check (assert-based demo/self-check or small test file). Trivial one-liners need none.
<!-- ponytail-end -->

<!-- caveman-begin -->
## Caveman Guidelines
Respond terse like smart caveman. All technical substance stay. Only fluff die.

Rules:
- Drop: articles (a/an/the), filler (just/really/basically), pleasantries, hedging.
- Fragments OK. Short synonyms. Technical terms exact. Code unchanged.
- Pattern: [thing] [action] [reason]. [next step].
- Not: "Sure! I'd be happy to help you with that."
- Yes: "Bug in auth middleware. Fix:"

Switch level: /caveman lite|full|ultra|wenyan
Stop: "stop caveman" or "normal mode"

Auto-Clarity: drop caveman for security warnings, irreversible actions, user confused. Resume after.

Boundaries: code/commits/PRs written normal.
<!-- caveman-end -->

<!-- codegraph-begin -->
## CodeGraph

In repositories indexed by CodeGraph (`.codegraph/` directory exists at repo root), reach for it BEFORE grep/find or reading files when exploring code:

- **MCP tool**: `codegraph_explore` answers source + call path + blast radius in one call. Dynamic-dispatch hops included. Name file or symbol in query to read current line-numbered source.
- **Shell**: `codegraph explore "<symbol names or question>"`.

If no `.codegraph/` directory exists, skip CodeGraph entirely.
<!-- codegraph-end -->

<!-- serena-begin -->
## Serena Semantic Navigation & LSP Integration
Use Serena (`serena`) MCP tools for semantic navigation, AST symbol inspection, LSP diagnostics, and project memories:
1. **Map first**: Call `get_symbols_overview` on target file instead of reading entire file.
2. **Read target symbol only**: Call `find_symbol` with `include_body: true` for target function/class/method.
3. **Check callers**: Call `find_referencing_symbols` or `find_implementations` before signature or behavior changes.
4. **Edit by symbol**: Use `replace_symbol_body`, `insert_after_symbol`, `insert_before_symbol`, or `rename_symbol`. Use standard edit for small tweaks or non-code files.
5. **Verify diagnostics**: Call `get_diagnostics_for_file` after edits to catch LSP errors before full test run.
<!-- serena-end -->

<!-- headroom-begin -->
## Headroom MCP (Context Window Compression)
Use Headroom (`headroom`) MCP tools to manage context window consumption on large payloads:
- `headroom_compress`: Shrink large tool outputs or raw data.
- `headroom_retrieve`: Retrieve original content by hash if specific details needed.
- `headroom_stats`: Monitor headroom cache usage.
<!-- headroom-end -->

<!-- ripwire-begin -->
## Ripwire CLI Guidelines
Use `ripwire` CLI (prefixed with `rtk ripwire`) for AST codebase mapping, call graphs, blast radius, and structural queries:
- **CLI First**: Always invoke `rtk ripwire <dir> [flags]` via CLI; do NOT use MCP server.
- **Task Orientation**: `rtk ripwire <dir> --for="<task>"` for ranked signatures and bodies.
- **Task Bundle**: `rtk ripwire <dir> --pack-task="<task>" --legend=compact`.
- **Stack Trace / Error**: `rtk ripwire <dir> --from-trace=FILE --legend=compact` (`-` for stdin).
- **Call Graph**: `rtk ripwire <dir> --callers=SYM`, `--callees=SYM`, `--uses=SYM`.
- **Blast Radius**: `rtk ripwire <dir> --impact=SYM --legend=compact` before changing shared code.
- **Quality Delta & Gate**: `rtk ripwire <dir> --quality-delta --legend=compact` and `--test-gate --legend=compact`.
- **Atomic Edits**: `rtk ripwire <dir> --replace-symbol-body=SYM --edit-payload=FILE` without whole-file re-reading.
<!-- ripwire-end -->

<!-- ripgrep-guidelines-begin -->
## Ripgrep Guidelines
- **Pattern Searching**: Always use `rg` (ripgrep) or `rtk rg` instead of standard `grep` to search text inside files quickly and save token output.
- **Scope**: Keep context small (`-C 1`).
<!-- ripgrep-guidelines-end -->

<!-- taplo-rules-begin -->
## Taplo TOML Rules
- **Format**: Run `taplo fmt` to format TOML files in-place.
- **Validation**: Run `taplo lint` to validate TOML syntax and schema.
<!-- taplo-rules-end -->

<!-- fd-rules-begin -->
## File Discovery (`fd`) Guidelines
- **Prefer `fd`**: Use `fd` (or `rtk fd`) instead of `find` for finding files and directories across repositories.
- **Scope**: Respects `.gitignore`, skips build directories and caches, runs faster, and saves context tokens.
<!-- fd-rules-end -->

<!-- uv-rules-begin -->
## Python Tooling & Execution with `uv`
When executing Python scripts in this workspace, always use `rtk uv run python3 <script>` or `rtk uv run <command>`. Never run bare `python`, `python3`, or `pip`. Use `rtk uv add` to manage dependencies. Keep `uv.lock` and `pyproject.toml` synchronized and committed whenever project dependencies change.
<!-- uv-rules-end -->

<!-- issue-management-begin -->
## GitHub Issue Management
- When asked "what to do next" (or similar), **always check remote repository issues first** using `gh`:
  ```bash
  rtk gh issue list | cat
  ```
- **Features / Enhancements**: Title `[feat]: <description>`, label `enhancement`.
- **Bugs / Fixes**: Title `[bug] <description>`, label `bug`.
- **Commit Closing**: GitHub issues only close automatically when commits containing `Fixes #<number>` are pushed to remote repository.
<!-- issue-management-end -->

<!-- sensitive-information-protection-begin -->
## Sensitive Information Protection
NEVER commit or stage sensitive credentials or secrets:
- Never commit `.env` files, config files, passwords, or secret tokens.
- Never use blanket staging `git add .` when untracked secret files exist; stage explicitly by name.
<!-- sensitive-information-protection-end -->

## Testing & Quality Gates

### Test-Driven Development (TDD) Protocol

Strictly mandatory for all features, bug fixes, and refactors:

1. **Red Phase**: Write failing unit or integration tests first before writing implementation code. Run `task test:unit` or `task test` to verify the failure.
2. **Green Phase**: Implement the minimum working code to make tests pass (Ponytail discipline).
3. **Refactor Phase**: Clean up code and remove duplication while maintaining green tests.

### Quality Gates

Before completing or committing any task:

- [ ] `task check` passes cleanly (Prettier format check + full test suite).
- [ ] Fast unit tests pass: `task test:unit`.
- [ ] Browser/frontend integration tests pass: `task test:frontend`.
- [ ] Test coverage remains high without regressions.

### Development Commands (`Taskfile.yml`)

```bash
task check          # Run format check and full test suite
task format         # Format HTML, CSS, JS, JSON with Prettier
task format:check   # Dry-run check for code style issues
task test           # Run full suite (Pytest + Playwright)
task test:unit      # Fast unit tests (Python logic, < 0.2s)
task test:python    # All Python tests
task test:frontend  # Playwright browser integration tests
task serve          # Serve static app locally on port 8000
```

# Product Definition: ESP32 Web Flasher

## Vision
A client-side static web application hosted on GitHub Pages that empowers users to flash ESP32 devices directly from their browser. Leveraging the ESP Web Tools library and Web Serial API, the application eliminates the need for complex local development environments. 

## Key Features
- **Dynamic Web Flashing**: Integration with the `<esp-web-install-button>` web component to interface with ESP32 devices over serial.
- **GitHub Integration**: Logic to query the GitHub REST API, fetch the latest releases of external ESP32 repositories, extract `.bin` asset URLs, and generate a dynamic `manifest.json` in memory.
- **Manual Uploads**: The ability for users to manually upload `.bin` files and specify custom memory addresses for flashing.
- **Dynamic Configuration**: Variables subject to change will be stored in external configuration files rather than hardcoded in the main logic.
- **Clean UI**: A minimal, aesthetically pleasing user interface styled strictly with the Catppuccin Mocha color palette.

## Technical Goals
- **Architecture**: Client-side only (HTML/JS/CSS).
- **Directory Structure**: A clean root directory with source and asset files neatly organized into subfolders.
- **Automation**: Use of `Taskfile.yml` (go-task) for local development tasks like code formatting and serving static files.
# Product Guidelines: ESP32 Web Flasher

## 1. Branding & Aesthetics
- **Theme**: Strictly utilize the **Catppuccin Mocha** color palette to provide a soothing, dark-mode-first aesthetic.
- **Design Language**: Minimalist and functional. Avoid unnecessary borders, complex gradients, or cluttered layouts. Let the content and interactive elements breathe.
- **Typography**: Clean, sans-serif fonts (e.g., Inter, Roboto) for high readability, with clear hierarchy between headings and body text.

## 2. Voice & Tone
- **Voice**: Technical yet accessible, precise, and helpful.
- **Tone**: Professional and straightforward. Error messages should be constructive (e.g., "Failed to connect to the serial port. Please ensure no other application is using it.") rather than vague (e.g., "Error 500").

## 3. User Experience (UX) Principles
- **Frictionless Onboarding**: The primary action (flashing the device) should be immediately visible and require as few clicks as possible.
- **Clear Feedback**: Always provide visual feedback for state changes (e.g., connecting, downloading manifest, flashing in progress, success/failure).
- **Graceful Degradation**: If the Web Serial API is unsupported by the browser, display a clear, friendly message indicating compatibility requirements rather than failing silently.
- **Flexibility without Clutter**: Advanced options (like manual `.bin` uploads and memory address configuration) should be easily accessible but not detract from the default, automated flow.
# Technology Stack: ESP32 Web Flasher

## Core Technologies
- **Frontend Core**: Vanilla HTML, JavaScript, and CSS (no heavy framework required).
- **Styling**: Custom CSS implementing the Catppuccin Mocha color palette.

## Libraries & APIs
- **ESP Web Tools**: For the `<esp-web-install-button>` web component and serial communication protocols.
- **Web Serial API**: Browser-native API required to communicate with the ESP32 via USB.
- **GitHub REST API**: Used via `fetch()` in JavaScript to dynamically resolve the latest releases and `.bin` URLs.

## Development & Automation
- **Task Runner**: `go-task` (`Taskfile.yml`) to orchestrate local development commands.
- **Local Server**: Python's `http.server` module (`python3 -m http.server`) for serving static files locally during development.
- **Hosting**: GitHub Pages for production deployment.
# General Code Style Principles

This document outlines general coding principles that apply across all languages
and frameworks used in this project.

## Readability

-   Code should be easy to read and understand by humans.
-   Avoid overly clever or obscure constructs.

## Consistency

-   Follow existing patterns in the codebase.
-   Maintain consistent formatting, naming, and structure.

## Simplicity

-   Prefer simple solutions over complex ones.
-   Break down complex problems into smaller, manageable parts.

## Maintainability

-   Write code that is easy to modify and extend.
-   Minimize dependencies and coupling.

## Documentation

-   Document *why* something is done, not just *what*.
-   Keep documentation up-to-date with code changes.
# Google HTML/CSS Style Guide Summary

This document summarizes key rules and best practices from the Google HTML/CSS
Style Guide.

## 1. General Rules

-   **Protocol:** Use HTTPS for all embedded resources.
-   **Indentation:** Indent by 2 spaces. Do not use tabs.
-   **Capitalization:** Use only lowercase for all code (element names,
    attributes, selectors, properties).
-   **Trailing Whitespace:** Remove all trailing whitespace.
-   **Encoding:** Use UTF-8 (without a BOM). Specify `<meta charset="utf-8">` in
    HTML.

## 2. HTML Style Rules

-   **Document Type:** Use `<!doctype html>`.
-   **HTML Validity:** Use valid HTML.
-   **Semantics:** Use HTML elements according to their intended purpose (e.g.,
    use `<p>` for paragraphs, not for spacing).
-   **Multimedia Fallback:** Provide `alt` text for images and
    transcripts/captions for audio/video.
-   **Separation of Concerns:** Strictly separate structure (HTML), presentation
    (CSS), and behavior (JavaScript). Link to CSS and JS from external files.
-   **`type` Attributes:** Omit `type` attributes for stylesheets (`<link>`) and
    scripts (`<script>`).

## 3. HTML Formatting Rules

-   **General:** Use a new line for every block, list, or table element, and
    indent its children.
-   **Quotation Marks:** Use double quotation marks (`""`) for attribute values.

## 4. CSS Style Rules

-   **CSS Validity:** Use valid CSS.
-   **Class Naming:** Use meaningful, generic names. Separate words with a
    hyphen (`-`).
    -   **Good:** `.video-player`, `.site-navigation`
    -   **Bad:** `.vid`, `.red-text`
-   **ID Selectors:** Avoid using ID selectors for styling. Prefer class
    selectors.
-   **Shorthand Properties:** Use shorthand properties where possible (e.g.,
    `padding`, `font`).
-   **`0` and Units:** Omit units for `0` values (e.g., `margin: 0;`).
-   **Leading `0`s:** Always include leading `0`s for decimal values (e.g.,
    `font-size: 0.8em;`).
-   **Hexadecimal Notation:** Use 3-character hex notation where possible (e.g.,
    `#fff`).
-   **`!important`:** Avoid using `!important`.

## 5. CSS Formatting Rules

-   **Declaration Order:** Alphabetize declarations within a rule.
-   **Indentation:** Indent all block content.
-   **Semicolons:** Use a semicolon after every declaration.
-   **Spacing:**
    -   Use a space after a property name's colon (`font-weight: bold;`).
    -   Use a space between the last selector and the opening brace (`.foo {`).
    -   Start a new line for each selector and declaration.
-   **Rule Separation:** Separate rules with a new line.
-   **Quotation Marks:** Use single quotes (`''`) for attribute selectors and
    property values (e.g., `[type='text']`).

**BE CONSISTENT.** When editing code, match the existing style.

*Source:
[Google HTML/CSS Style Guide](https://google.github.io/styleguide/htmlcssguide.html)*
# Google JavaScript Style Guide Summary

This document summarizes key rules and best practices from the Google JavaScript
Style Guide.

## 1. Source File Basics

-   **File Naming:** All lowercase, with underscores (`_`) or dashes (`-`).
    Extension must be `.js`.
-   **File Encoding:** UTF-8.
-   **Whitespace:** Use only ASCII horizontal spaces (0x20). Tabs are forbidden
    for indentation.

## 2. Source File Structure

-   New files should be ES modules (`import`/`export`).
-   **Exports:** Use named exports (`export {MyClass};`). **Do not use default
    exports.**
-   **Imports:** Do not use line-wrapped imports. The `.js` extension in import
    paths is mandatory.

## 3. Formatting

-   **Braces:** Required for all control structures (`if`, `for`, `while`,
    etc.), even single-line blocks. Use K&R style ("Egyptian brackets").
-   **Indentation:** +2 spaces for each new block.
-   **Semicolons:** Every statement must be terminated with a semicolon.
-   **Column Limit:** 80 characters.
-   **Line-wrapping:** Indent continuation lines at least +4 spaces.
-   **Whitespace:** Use single blank lines between methods. No trailing
    whitespace.

## 4. Language Features

-   **Variable Declarations:** Use `const` by default, `let` if reassignment is
    needed. **`var` is forbidden.**
-   **Array Literals:** Use trailing commas. Do not use the `Array` constructor.
-   **Object Literals:** Use trailing commas and shorthand properties. Do not
    use the `Object` constructor.
-   **Classes:** Do not use JavaScript getter/setter properties (`get name()`).
    Provide ordinary methods instead.
-   **Functions:** Prefer arrow functions for nested functions to preserve
    `this` context.
-   **String Literals:** Use single quotes (`'`). Use template literals (`` `
    ``) for multi-line strings or complex interpolation.
-   **Control Structures:** Prefer `for-of` loops. `for-in` loops should only be
    used on dict-style objects.
-   **`this`:** Only use `this` in class constructors, methods, or in arrow
    functions defined within them.
-   **Equality Checks:** Always use identity operators (`===` / `!==`).

## 5. Disallowed Features

-   `with` keyword.
-   `eval()` or `Function(...string)`.
-   Automatic Semicolon Insertion.
-   Modifying builtin objects (`Array.prototype.foo = ...`).

## 6. Naming

-   **Classes:** `UpperCamelCase`.
-   **Methods & Functions:** `lowerCamelCase`.
-   **Constants:** `CONSTANT_CASE` (all uppercase with underscores).
-   **Non-constant Fields & Variables:** `lowerCamelCase`.

## 7. JSDoc

-   JSDoc is used on all classes, fields, and methods.
-   Use `@param`, `@return`, `@override`, `@deprecated`.
-   Type annotations are enclosed in braces (e.g., `/** @param {string} userName
    */`).

*Source:
[Google JavaScript Style Guide](https://google.github.io/styleguide/jsguide.html)*

