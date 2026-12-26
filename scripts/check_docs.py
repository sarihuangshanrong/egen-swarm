# /// script
# requires-python = ">=3.10"
# dependencies = [
#   "gherkin-official==43.1.2",
#   "markdown-it-py==4.2.0",
# ]
# ///
"""Check the product documents without a running Egen Swarm instance."""

import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

from gherkin.parser import Parser
from gherkin.pickles.compiler import Compiler
from markdown_it import MarkdownIt

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
ID = re.compile(r"ES-\d{2,}")


def markdown_errors():
    parser = MarkdownIt().enable("table")
    pages = [*ROOT.glob("*.md"), *DOCS.rglob("*.md"), *(ROOT / ".github").rglob("*.md")]
    for page in sorted(pages):
        tokens = parser.parse(page.read_text(encoding="utf-8"))
        if page == DOCS / "architecture" / "traces.md":
            yield from trace_errors(tokens)
        for token in tokens:
            if token.type == "fence" and token.info.strip() == "json":
                try:
                    json.loads(token.content)
                except json.JSONDecodeError as error:
                    line = token.map[0] + error.lineno + 1
                    yield f"{page.relative_to(ROOT)}:{line} invalid JSON: {error.msg}"
            for child in token.children or ():
                if child.type not in {"image", "link_open"}:
                    continue
                url = urlsplit(child.attrGet("src" if child.type == "image" else "href"))
                if url.scheme or url.netloc or not url.path:
                    continue
                target = (page.parent / unquote(url.path)).resolve()
                if not target.is_relative_to(ROOT) or not target.exists():
                    yield f"{page.relative_to(ROOT)} references a missing path or a path outside the project: {url.path}"


def trace_errors(tokens):
    """Check declared dependencies in the review tables, without simulating agents."""
    previous = {}
    columns = ["ID", "Actor", "Inputs", "Authority", "View", "Observed outcome"]
    in_trace = False
    cells = None
    for token in tokens:
        if token.type == "table_open":
            in_trace = False
        elif token.type == "tr_open":
            cells = []
        elif token.type == "inline" and cells is not None:
            cells.append(token.content.strip())
        elif token.type == "tr_close":
            row, cells = cells, None
            if row == columns:
                in_trace = True
                continue
            if not in_trace:
                continue
            step, actor, inputs, authority, view, result = row
            if not re.fullmatch(r"[AB]\d{2}", step) or step in previous:
                yield f"Invalid or duplicate review step: {step}"
                continue
            if not all((actor, inputs, authority, result)) or view not in {"room", "private", "control"}:
                yield f"Incomplete review step or unknown view: {step}"
            for ref in inputs.split(",") if inputs != "-" else ():
                ref = ref.strip()
                if ref not in previous or ref[0] != step[0]:
                    yield f"{step} requires an earlier step in the same trace: {ref}"
                    continue
                source, scope = previous[ref]
                if scope == "private" and actor != source:
                    yield f"{step} reads another member's private step: {ref}"
                if scope == "control" and actor != "Journal":
                    yield f"{step} reads restricted control data outside the journal: {ref}"
            previous[step] = (actor, view)
    if {step[0] for step in previous} != {"A", "B"}:
        yield "Expected both A and B review tables in traces.md."
    print(f"Found {len(previous)} review steps.")


def check_scenarios():
    errors = []
    spec = (DOCS / "product" / "requirements.md").read_text(encoding="utf-8")
    rows = re.findall(r"^\|\s*(ES-\d+)\s*\|", spec, re.MULTILINE)
    required = set(rows)
    if not rows or len(required) != len(rows):
        errors.append("Expected a nonempty set of unique requirement IDs.")
    covered = set()
    total = 0
    for path in sorted((DOCS / "scenarios").glob("*.feature")):
        feature = Parser().parse(path.read_text(encoding="utf-8"))
        feature["uri"] = str(path.relative_to(ROOT))
        examples = Compiler().compile(feature)
        if not examples:
            errors.append(f"{feature['uri']} has no examples.")
        for example in examples:
            total += 1
            tags = {tag["name"].removeprefix("@") for tag in example["tags"]}
            ids = {tag for tag in tags if ID.fullmatch(tag)}
            if not ids:
                errors.append(f"Missing requirement tag on {example['name']}")
            if ids - required:
                errors.append(f"Unknown requirement on {example['name']}: {sorted(ids - required)}")
            covered.update(ids)
    if required - covered:
        errors.append(f"Missing scenarios for {sorted(required - covered)}")
    print(f"Found {len(required)} requirements and {total} scenario examples.")
    return errors


if __name__ == "__main__":
    problems = [*markdown_errors(), *check_scenarios()]
    if problems:
        sys.exit("\n".join(problems))
    print("Local paths, JSON, trace references, Gherkin syntax, and requirement references passed.")
